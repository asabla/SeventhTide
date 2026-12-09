import assert from "node:assert/strict";
import test from "node:test";
import {
  play,
  start,
  previewRoutes,
  moves,
  scoutCrossingCost,
  scoutRulesVersion,
  type Voyage,
} from "@seventh-tide/rules";
import { settlementReplays } from "./fixtures/settlement.ts";
const courses = ["wreck", "refuge", "open"] as const;
function crossing(course: (typeof courses)[number], version: number): Voyage {
  const replay = settlementReplays[`win-course-${course}-prepared`];
  const s = replay.history
    .slice(0, -1)
    .reduce(play, start(replay.seed, version));
  assert.equal(s.phase, "event");
  assert.equal(s.tide, 8);
  return s;
}
function withoutPursuit(s: Voyage) {
  s.creatureFollowing = false;
  delete s.creatureClosing;
  s.plays = [];
  return s;
}
await test("reef scout trades all brace for no extra swimmer cold, preserving earlier costs and special courses", () => {
  for (const course of courses) {
    const old = crossing(course, 31);
    const current = crossing(course, scoutRulesVersion);
    assert.deepEqual({ ...current, rulesVersion: 31 }, old);
    const oldRoutes = previewRoutes(old);
    const newRoutes = previewRoutes(current);
    for (const r of oldRoutes)
      if (r.id !== "dive" && r.id !== "hull")
        assert.deepEqual(
          newRoutes.find((x) => x.id === r.id),
          r,
        );
    const oldScout = oldRoutes.find((r) => r.id === "dive");
    const newScout = newRoutes.find((r) => r.id === "dive");
    assert.ok(oldScout && newScout);
    assert.equal(oldScout.breakdown.braceSpent, 0);
    assert.ok(oldScout.breakdown.water.route > 0);
    assert.equal(newScout.breakdown.water.route, 0);
    assert.equal(newScout.breakdown.water.base, 4);
    assert.equal(newScout.breakdown.braceSpent, current.guard);
    assert.equal(newScout.breakdown.braceSpare, 0);
    assert.equal(newScout.forecast.ration, 0);
    const settled = play(current, "dive");
    assert.equal(settled.tideResult?.route.kind, "dive");
    assert.equal(settled.tideResult?.braceUsed ?? 0, current.guard);
    assert.equal(settled.watchReceipt?.breakdown.braceSpent, current.guard);
    assert.equal(settled.watchReceipt?.breakdown.water.route, 0);
    assert.equal(settled.phase, newScout.forecast.outcome);
    assert.deepEqual(
      settled.crew.map((s) => s.cold),
      newScout.forecast.cold,
    );
    assert.deepEqual(scoutCrossingCost({ ...current, tide: 7 }), undefined);
    assert.deepEqual(scoutCrossingCost(old), undefined);
  }
});
await test("hull and reef routes each rescue where the other fails; lee screen stops exposure without warming", () => {
  for (const course of courses) {
    const s = withoutPursuit(crossing(course, scoutRulesVersion));
    const swimmer = s.swimmer;
    assert.ok(swimmer !== null);
    delete s.rig;
    s.hull = 1;
    s.guard = 0;
    s.crew.forEach((p, i) => (p.cold = i === swimmer ? 0 : 1));
    assert.equal(play(s, "hull").phase, "lost");
    assert.equal(play(s, "dive").phase, "won");
    s.hull = 5;
    s.guard = 7;
    s.crew.forEach((p, i) => (p.cold = i === swimmer ? 0 : 4));
    assert.equal(play(s, "hull").phase, "won");
    assert.equal(play(s, "dive").phase, "lost");
    assert.ok(
      moves(s).some(
        (r) => r.id === "dive" && r.detail.includes("Spend all 7 brace"),
      ),
    );
    s.rig = "screen";
    const sheltered = play(s, "dive");
    assert.equal(sheltered.phase, "won");
    assert.equal(sheltered.tideResult?.raftCold, 0);
    assert.equal(sheltered.tideResult?.rigUsed, "screen");
    assert.ok(sheltered.crew.every((p) => p.cold === 4));
    // The scout still loses if the swimmer cannot survive the base cold.
    const sailor = s.crew[swimmer];
    assert.ok(sailor);
    sailor.cold = 1;
    assert.equal(play(s, "dive").phase, "lost");
  }
});
