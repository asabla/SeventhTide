import assert from "node:assert/strict";
import test from "node:test";
import {
  play,
  start,
  previewRoutes,
  coldLimit,
  type Voyage,
} from "@seventh-tide/rules";
import { projectGame } from "../web/game/model.ts";
import {
  settlementChanges,
  settlementImpacts,
  newTideResult,
  SETTLEMENT_HOLD_MS,
  settlementTiming,
} from "../web/game/motion-plan.ts";
import { watchReceiptReadings, weatherOutlook } from "../web/watch-receipt.ts";
import { settlementReplays } from "./fixtures/settlement.ts";
import { profiles, sail } from "../verification/voyage/sail.ts";

function condition(s: Voyage, guard = s.guard) {
  return {
    hull: s.hull,
    brace: guard,
    crew: s.crew.map(({ cold, food }) => ({ cold, ration: food })),
  };
}
function view(state: Voyage) {
  return projectGame({
    state,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });
}
await test("replay receipts reconcile the opening, actual public plays, committed course and recovery", () => {
  let found = 0;
  for (const f of Object.values(settlementReplays)) {
    let s = start(f.seed, f.rulesVersion);
    let opening = condition(s, 0);
    for (const id of f.history) {
      if (s.phase === "board") opening = condition(s, 0);
      const next = play(s, id);
      if (s.phase === "event") {
        found++;
        const receipt = next.watchReceipt;
        const route = previewRoutes(s).find((r) => r.id === id);
        assert.ok(receipt && route && next.tideResult);
        assert.equal(receipt.tide, s.tide);
        assert.deepEqual(receipt.opening, opening);
        assert.deepEqual(receipt.before, condition(s));
        assert.deepEqual(receipt.after, condition(next, 0));
        assert.deepEqual(receipt.breakdown, route.breakdown);
        const reading = watchReceiptReadings(
          receipt,
          next.tideResult,
          next.crew,
        );
        assert.equal(reading.course, route.name);
        assert.match(reading.title, new RegExp(next.tideResult.event));
        assert.equal(reading.rows.length, 3);
      }
      if (s.phase === "recover" && id.startsWith("rig-")) {
        assert.ok(next.watchReceipt);
        assert.equal(next.watchReceipt.recoverySpent, 1);
        assert.deepEqual(next.watchReceipt.after, condition(next, 0));
      }
      s = next;
    }
  }
  assert.ok(found > 20);
});

await test("all loss masks and rescue retain the real result rather than a forecast", () => {
  const cases = [
    ["ending-hull", [true, false]],
    ["ending-cold", [false, true]],
    ["ending-hullAndCold", [true, true]],
    ["ending-rescue", [false, false]],
  ] as const;
  for (const [key, flags] of cases) {
    const f = settlementReplays[key];
    const s = f.history.reduce(play, start(f.seed, f.rulesVersion));
    assert.ok(s.watchReceipt);
    assert.deepEqual(
      [s.hull === 0, s.crew.some(({ cold }) => cold >= coldLimit)],
      flags,
    );
    assert.equal(s.phase, flags.some(Boolean) ? "lost" : "won");
    assert.deepEqual(s.watchReceipt.after, condition(s, 0));
  }
});

await test("archived voyages keep their own exposure and still have exact derived receipts", () => {
  for (const version of [1, 5, 22, 23, 30, 31] as const) {
    const history = sail(0, profiles[0], "cautious", { version }).history;
    let state = start(0, version);
    for (const id of history) {
      const next = play(state, id);
      if (state.phase === "event") {
        assert.ok(next.watchReceipt && next.tideResult);
        assert.deepEqual(next.watchReceipt.after, condition(next, 0));
        assert.equal(
          next.watchReceipt.breakdown.water.exposure,
          next.tideResult.exposure[next.tideResult.swimmer],
        );
      }
      state = next;
    }
  }
  assert.equal(weatherOutlook({ rulesVersion: 22, tide: 3 }), null);
  assert.equal(weatherOutlook({ rulesVersion: 23, tide: 3 }), null);
  assert.match(
    weatherOutlook({ rulesVersion: 23, tide: 4 })?.detail ?? "",
    /swimmer \+3/,
  );
  assert.doesNotMatch(
    weatherOutlook({ rulesVersion: 23, tide: 4 })?.detail ?? "",
    /hull pressure/,
  );
  assert.match(
    weatherOutlook({ rulesVersion: 31, tide: 3 })?.detail ?? "",
    /swimmer \+3.*raft \+1.*1 hull pressure/,
  );
  assert.match(
    weatherOutlook({ rulesVersion: 31, tide: 7 })?.detail ?? "",
    /swimmer \+4/,
  );
  assert.match(
    weatherOutlook({ rulesVersion: 23, tide: 7 })?.detail ?? "",
    /swimmer \+3/,
  );
});

await test("a poll which skips the event can still display confirmed settlement once, never repeated on rejoin", () => {
  const f = settlementReplays["journey-board-4"];
  let s = start(f.seed, f.rulesVersion);
  let pending: Voyage | undefined;
  let checked = 0;
  for (const id of f.history) {
    if (s.phase === "cards") pending = s;
    const next = play(s, id);
    if (s.phase === "event" && pending) {
      const before = view(pending),
        after = view(next),
        exact = view(s);
      assert.ok(newTideResult(before, after));
      assert.deepEqual(
        settlementChanges(before, after),
        settlementChanges(exact, after),
      );
      assert.deepEqual(
        settlementImpacts(before, after),
        settlementImpacts(exact, after),
      );
      assert.equal(newTideResult(undefined, after), undefined);
      assert.equal(newTideResult(after, after), undefined);
      assert.deepEqual(settlementImpacts(after, after), []);
      const impacts = settlementImpacts(before, after);
      assert.ok(SETTLEMENT_HOLD_MS > settlementTiming(impacts.length).impact);
      checked++;
      pending = undefined;
    }
    s = next;
  }
  assert.ok(checked >= 2);
});

await test("the Mimic's theft and recovered supply have distinct effects even when the net ration is zero", () => {
  const history =
    "spar course-refuge swim-0 line-0 patch-2 line-1 hull swim-1 hatch-1 hook-0 patch-2 keep-gear swim-1 float-1 lash-2 lantern-0 dive swim-0 net-2 patch-0 feed-1-0 hull swim-2 mitts-2 belt-0 seam-1".split(
      " ",
    );
  const state = history.reduce(play, start(1, 31));
  const next = play(state, "dive");
  assert.ok(next.watchReceipt && next.tideResult);
  const supply = next.watchReceipt.breakdown.supply;
  assert.equal(supply.found, 1);
  assert.equal(supply.stolen, 1);
  const before = view(state),
    after = view(next);
  assert.ok(
    !settlementChanges(before, after).some(
      ({ resource }) => resource === "ration",
    ),
  );
  assert.deepEqual(
    settlementImpacts(before, after)
      .filter(({ resource }) => resource === "ration")
      .map(({ amount }) => amount),
    [1, -1],
  );
  assert.match(
    watchReceiptReadings(next.watchReceipt, next.tideResult, next.crew)
      .details.map(({ text }) => text)
      .join(" "),
    /Ration \+1 found.*−1 stolen/,
  );
});
