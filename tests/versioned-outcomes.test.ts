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
import { projectGame, routeDanger } from "../web/game/model.ts";
import { reportTitle } from "../web/game/journal.ts";
import { watchDangerReading } from "../web/watch-reading.ts";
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

const project = (
  state: Voyage,
  challengeId?: (typeof currentCharterReplays)[keyof typeof currentCharterReplays]["challengeId"],
) =>
  projectGame({
    state,
    ...(challengeId ? { challengeId } : {}),
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });

function verifyOutcome(
  fixture:
    | RecordedOutcome
    | (typeof currentCharterReplays)[keyof typeof currentCharterReplays],
) {
  let s = start(fixture.seed, fixture.rulesVersion);
  let allFatal = false;
  const phases = new Set<Voyage["phase"]>();
  for (const id of fixture.history) {
    phases.add(s.phase);
    assert.ok(moves(s).some((move) => move.id === id));
    if (s.phase === "event") {
      const routes = previewRoutes(s);
      assert.deepEqual(
        routes.map((route) => route.id),
        moves(s).map((move) => move.id),
      );
      allFatal = routes.every((route) => route.forecast.outcome === "lost");
      const view = project(s);
      assert.deepEqual(view.routes, routes);
      for (const route of view.routes) {
        assert.equal(
          Boolean(routeDanger(view, route)),
          route.forecast.outcome === "lost",
        );
      }
      assert.ok(view.watch);
      if (allFatal)
        assert.equal(
          watchDangerReading(view.watch, false)?.title,
          "No surviving course",
        );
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
  const view = project(
    s,
    "challengeId" in fixture ? fixture.challengeId : undefined,
  );
  assert.equal(view.mode, fixture.expected.phase);
  assert.equal(view.hull, fixture.expected.hull);
  assert.deepEqual(
    view.crew.map((p) => p.cold),
    fixture.expected.cold,
  );
  assert.deepEqual(
    view.crew.map((p) => p.ration),
    fixture.expected.food,
  );
  assert.deepEqual(view.moves, []);
  assert.deepEqual(view.routes, []);
  assert.ok(view.report);
  assert.equal(view.report.choice, s.tideResult?.choice);
  assert.deepEqual(view.report.cold, fixture.expected.cold);
  assert.equal(view.report.hull, fixture.expected.hull);
  assert.deepEqual(view.report.ration, fixture.expected.food);
  assert.equal(view.receipt?.tide, s.tideResult?.tide);
  assert.ok(view.report.watches?.length);
  const end =
    fixture.expected.phase === "won"
      ? s.hull === 1 || s.crew.some((p) => p.cold === 4)
        ? ["A narrow rescue", "ending-narrow.webp", "rescued"]
        : ["All hands ashore", "ending-rescue.webp", "rescued"]
      : fixture.expected.hull > 0
        ? ["Lost to cold", "ending-fatal-cold.webp", "cold"]
        : fixture.expected.cold.some((c) => c >= 5)
          ? ["Raft lost · fatal cold", "ending-combined.webp", "both"]
          : ["The raft broke", "ending-raft-lost.webp", "hull"];
  assert.deepEqual(
    [reportTitle(view.report), view.art, view.report.outcome],
    end,
  );
  return { state: s, allFatal, phases, report: view.report };
}

function terminalMask(s: Voyage) {
  return `mask-hull-${s.hull === 0 ? "zero" : "positive"}-${s.crew.map((p) => Number(p.cold >= coldLimit)).join("")}`;
}

await test("rules 34 reaches all sixteen terminal masks, all twelve rescue variants and a no-survival position", () => {
  assert.equal(
    rulesVersion,
    currentTerminalReplays["mask-hull-positive-000"].rulesVersion,
    "Add a legal terminal replay matrix for the new current rules; retain the previous archive.",
  );
  const masks = new Set<string>();
  const wins = new Set<string>();
  let inevitable = false;
  const visited = new Set<Voyage["phase"]>();
  let earlyLoss = false;
  for (const [key, f] of Object.entries(currentTerminalReplays)) {
    const { state, allFatal, phases } = verifyOutcome(f);
    for (const phase of phases) visited.add(phase);
    if (state.phase === "lost" && state.tide < 7) earlyLoss = true;
    if (key.startsWith("mask-")) {
      assert.equal(terminalMask(state), key);
      masks.add(key);
    } else if (key.startsWith("win-")) {
      assert.equal(state.phase, "won");
      const type =
        state.tideResult?.route.kind === "finale" ? "prepared" : "ordinary";
      const margin =
        state.hull === 1 || state.crew.some((p) => p.cold === 4)
          ? "narrow"
          : "comfortable";
      assert.equal(key, `win-${state.course}-${type}-${margin}`);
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
      for (const margin of ["narrow", "comfortable"])
        assert.ok(wins.has(`win-${course.id}-${kind}-${margin}`));
  assert.equal(wins.size, 12);
  assert.ok(inevitable);
  assert.ok(earlyLoss);
  assert.deepEqual([...visited].toSorted(), [
    "board",
    "cards",
    "chart",
    "event",
    "recover",
    "salvage",
  ]);
});

await test("rules 34 reaches every actual charter verdict, including ordinary rescue without the objective", () => {
  const covered = new Set<string>();
  for (const [key, f] of Object.entries(currentCharterReplays)) {
    const { state, report } = verifyOutcome(f);
    assert.equal(f.seed, challengeSeed(f.challengeId, f.rulesVersion));
    const contract = challenges.find((c) => c.id === f.challengeId);
    assert.ok(contract);
    const verdict = challengeOutcome(f.challengeId, state);
    assert.equal(report.challengeId, f.challengeId);
    assert.equal(report.challengeStatus, verdict);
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

await test("the seed-zero Tide V critical reading remains recoverable before settlement in rules 31 and 34", () => {
  const fixture = currentTerminalReplays["mask-hull-positive-000"];
  const at = fixture.history.indexOf("cask-2") + 1;
  assert.ok(at > 0);
  for (const version of [31, 34]) {
    const state = fixture.history.slice(0, at).reduce(play, start(0, version));
    assert.equal(state.phase, "event");
    assert.equal(state.tide, 5);
    assert.equal(state.hull, 4);
    assert.equal(state.guard, 2);
    assert.deepEqual(
      state.crew.map((p) => p.cold),
      [5, 0, 3],
    );
    const view = project(state);
    assert.deepEqual(
      view.routes.map(({ id, forecast }) => [
        id,
        forecast.outcome,
        forecast.hull,
        forecast.cold,
        forecast.raftCold,
      ]),
      [
        ["hull", "lost", 3, [6, 3, 4], 1],
        ["dive", "board", 4, [4, 4, 2], -1],
      ],
    );
    const [fatal, safe] = view.routes;
    assert.ok(fatal && safe);
    assert.equal(routeDanger(view, fatal), "Mara lost to cold");
    assert.equal(routeDanger(view, safe), "");
    assert.equal(view.report, undefined);
    assert.ok(view.watch);
    assert.equal(watchDangerReading(view.watch, false), null);
    const lost = project(play(state, "hull"));
    assert.equal(lost.mode, "lost");
    const saved = project(play(state, "dive"));
    assert.equal(saved.mode, "board");
    assert.equal(saved.tide, 6);
    assert.deepEqual(
      saved.crew.map((p) => p.cold),
      [4, 4, 2],
    );
    assert.equal(saved.report, undefined);
    assert.ok(saved.moves.length);
  }
});
