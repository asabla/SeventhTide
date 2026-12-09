import assert from "node:assert/strict";
import test from "node:test";
import {
  rulesVersion,
  coldLimit,
  courses,
  challenges,
  challengeOutcome,
  challengeSeed,
  moves,
  play,
  previewRoutes,
  start,
  type Voyage,
} from "@seventh-tide/rules";
import {
  currentTerminalReplays,
  currentCharterReplays,
} from "./fixtures/outcomes-v34.ts";
import { historicalReplays } from "./fixtures/historical-replays.ts";
import { replayFingerprint } from "../verification/voyage/replay-fingerprint.ts";

await test("archived move histories retain the recorded gameplay trace in every supported rules version", () => {
  for (let version = 1; version <= rulesVersion; version++) {
    const cases = historicalReplays.filter((f) => f.version === version);
    assert.ok(cases.length >= 3, "Missing recorded rules version " + version);
    for (const f of cases)
      assert.equal(
        replayFingerprint(f.seed, f.version, f.history),
        f.digest,
        `Rules ${f.version}, seed ${f.seed}, captured at ${f.source}`,
      );
  }
});

type RecordedOutcome =
  (typeof currentTerminalReplays)[keyof typeof currentTerminalReplays];

function verifyOutcome(
  fixture:
    | RecordedOutcome
    | (typeof currentCharterReplays)[keyof typeof currentCharterReplays],
) {
  let s = start(fixture.seed, fixture.rulesVersion);
  let allFatal = false;
  for (const id of fixture.history) {
    assert.ok(moves(s).some((move) => move.id === id));
    if (s.phase === "event") {
      const routes = previewRoutes(s);
      assert.deepEqual(
        routes.map((route) => route.id),
        moves(s).map((move) => move.id),
      );
      allFatal = routes.every((route) => route.forecast.outcome === "lost");
      for (const { id: routeId, forecast } of routes) {
        const settled = play(s, routeId);
        assert.equal(forecast.outcome, settled.phase);
        assert.equal(forecast.hull, settled.hull);
        assert.deepEqual(
          forecast.cold,
          settled.crew.map((p) => p.cold),
        );
        assert.equal(forecast.ration, settled.tideResult?.ration);
      }
    }
    s = play(s, id);
  }
  assert.deepEqual(
    {
      phase: s.phase,
      hull: s.hull,
      cold: s.crew.map((p) => p.cold),
      food: s.crew.map((p) => p.food),
      route: s.tideResult?.route.kind,
    },
    fixture.expected,
  );
  assert.deepEqual(moves(s), []);
  return { state: s, allFatal };
}

function terminalMask(s: Voyage) {
  return `mask-hull-${s.hull === 0 ? "zero" : "positive"}-${s.crew.map((p) => Number(p.cold >= coldLimit)).join("")}`;
}

await test("rules 34 reaches all sixteen terminal masks, both rescue variants on each bearing and a no-survival position", () => {
  assert.equal(
    rulesVersion,
    currentTerminalReplays["mask-hull-positive-000"].rulesVersion,
    "Add a legal terminal replay matrix for the new current rules; retain the previous archive.",
  );
  const masks = new Set<string>();
  const wins = new Set<string>();
  let inevitable = false;
  for (const [key, f] of Object.entries(currentTerminalReplays)) {
    const { state, allFatal } = verifyOutcome(f);
    if (key.startsWith("mask-")) {
      assert.equal(terminalMask(state), key);
      masks.add(key);
    } else if (key.startsWith("win-")) {
      assert.equal(state.phase, "won");
      const type =
        state.tideResult?.route.kind === "finale" ? "prepared" : "ordinary";
      assert.equal(key, `win-${state.course}-${type}`);
      wins.add(key);
    } else if (key === "no-survival") {
      assert.equal(state.phase, "lost");
      assert.ok(allFatal);
      inevitable = true;
    }
  }
  for (const hull of ["zero", "positive"])
    for (let mask = 0; mask < 8; mask++)
      assert.ok(
        masks.has(`mask-hull-${hull}-${mask.toString(2).padStart(3, "0")}`),
      );
  for (const course of courses)
    for (const kind of ["ordinary", "prepared"])
      assert.ok(wins.has(`win-${course.id}-${kind}`));
  assert.ok(inevitable);
});

await test("rules 34 reaches every actual charter verdict, including ordinary rescue without the objective", () => {
  const covered = new Set<string>();
  for (const [key, f] of Object.entries(currentCharterReplays)) {
    const { state } = verifyOutcome(f);
    assert.equal(f.seed, challengeSeed(f.challengeId, f.rulesVersion));
    const contract = challenges.find((c) => c.id === f.challengeId);
    assert.ok(contract);
    const verdict = challengeOutcome(f.challengeId, state);
    const kind =
      state.phase === "lost"
        ? "lost"
        : verdict === "met"
          ? "met"
          : state.course !== contract.course
            ? "wrong"
            : "missed";
    assert.equal(key, `${f.challengeId}-${kind}`);
    covered.add(key);
  }
  for (const contract of challenges)
    for (const kind of ["lost", "met", "wrong", "missed"])
      assert.ok(covered.has(`${contract.id}-${kind}`));
});
