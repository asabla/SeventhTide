import assert from "node:assert/strict";
import test from "node:test";
import {
  start,
  play,
  moves,
  previewRoutes,
  rigIds,
  installedRig,
  raftRecovery,
  type Voyage,
} from "@seventh-tide/rules";
import { seatMoves } from "@seventh-tide/rules/crew";

function event(version = 29): Voyage {
  const s = start(11, version);
  const salvage = s.salvage[0];
  assert.ok(salvage);
  const state = [salvage.id, "course-wreck", "swim-1"].reduce(play, s);
  state.phase = "event";
  state.acted = [0, 1, 2];
  state.crew.forEach((p) => {
    p.cold = 0;
    p.food = 1;
  });
  state.guard = 0;
  state.hull = 4;
  return state;
}
function recovery(version = 29) {
  const s = event(version);
  s.tide = s.events.findIndex((e) => e[0] === "The drifting locker") + 1;
  assert.ok(s.tide > 0);
  const next = play(s, "haul-locker");
  assert.equal(next.phase, "recover");
  return next;
}

await test("one paid raft modification replaces the locker swap without changing the hand or turn budget", () => {
  const s = recovery();
  for (const id of rigIds) {
    assert.ok(seatMoves(s, 1, 3).some((m) => m.id === "rig-" + id));
    assert.ok(!seatMoves(s, 0, 3).some((m) => m.id === "rig-" + id));
    const next = play(s, "rig-" + id);
    assert.equal(next.rig, id);
    assert.equal(next.tide, s.tide + 1);
    assert.equal(next.phase, "board");
    assert.deepEqual(next.deck, s.deck);
    assert.equal(next.crew[1]?.food, (s.crew[1]?.food ?? 0) - 1);
    assert.throws(() => play(next, "rig-" + id));
    assert.ok(!moves({ ...s, rig: id }).some((m) => m.id.startsWith("rig-")));
  }
  const none = recovery(28);
  assert.ok(!moves(none).some((m) => m.id.startsWith("rig-")));
  assert.equal(installedRig({ ...none, rig: "ribs" }), undefined);
  const p = s.crew[1];
  assert.ok(p);
  p.food = 0;
  assert.ok(!moves(s).some((m) => m.id.startsWith("rig-")));
});

await test("ribs reduce ordinary damage by one but never resurrect an overpowered raft", () => {
  const s = event();
  s.events[0] = ["Test", "", "", 4, 0];
  s.rig = "ribs";
  s.hull = 2;
  const forecast = previewRoutes(s).find((r) => r.id === "hull");
  assert.equal(forecast?.forecast.hull, 0);
  assert.equal(forecast?.forecast.rigUsed, "ribs");
  assert.equal(forecast?.breakdown.rigHull, 1);
  assert.equal(play(s, "hull").phase, "lost");
  s.hull = 4;
  const after = play(s, "hull");
  assert.equal(after.hull, 1);
  assert.equal(after.tideResult?.rigUsed, "ribs");
  assert.equal(
    after.tideResult?.route.kind === "hull" && after.tideResult.route.lost,
    3,
  );
});
await test("screen prevents only late storm exposure and keeps ordinary spare-brace warmth", () => {
  const s = event();
  s.tide = 5;
  s.events[4] = ["Test", "", "", 1, 0];
  s.rig = "screen";
  assert.equal(raftRecovery(s), 0);
  assert.equal(
    previewRoutes(s).find((r) => r.id === "dive")?.breakdown.raft.source,
    "screen",
  );
  const protectedRoute = play(s, "dive");
  assert.equal(protectedRoute.tideResult?.rigUsed, "screen");
  assert.equal(protectedRoute.tideResult?.raftCold, 0);
  s.guard = 1;
  const warm = play(s, "dive");
  assert.equal(warm.tideResult?.rigUsed, undefined);
  assert.equal(warm.tideResult?.raftCold, -1);
});
await test("cradle adds only to successful supply recovery, not a hull route or crossing", () => {
  const s = event();
  s.events[0] = ["Test", "", "", 1, 0];
  s.rig = "basket";
  const supply = previewRoutes(s).find((r) => r.id === "dive")?.breakdown
    .supply;
  assert.deepEqual(supply, { found: 1, fitting: 1, spent: 0, stolen: 0 });
  const risky = play(s, "dive");
  assert.equal(risky.tideResult?.ration, 2);
  assert.equal(risky.tideResult?.rigUsed, "basket");
  assert.equal(play(s, "hull").tideResult?.ration, 0);
  s.tide = 8;
  assert.equal(play(s, "dive").tideResult?.ration, 0);
});
