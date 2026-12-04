import assert from "node:assert/strict";
import test from "node:test";
import {
  start,
  play,
  moves,
  previewRoutes,
  lastWatch,
  baseExposure,
  type Voyage,
} from "@seventh-tide/rules";
import { profiles, sail } from "../verification/voyage/sail.ts";

const archived =
  "spar swim-0 lantern-0 line-1 line-2 hull swim-1 feed-0-1 patch-1 lull-2 dive swim-2 feed-0-1 kettle-1 iron-2 haul-locker stow-bell swim-0 anchor-0 hook-1 feed-2-2 keep-gear swim-1 hook-0 net-1 line-2 hull swim-2 cask-0 mitts-1 feed-2-0 dive swim-0 rig-0 feed-1-2 hook-2 hull".split(
    " ",
  );

await test("the recorded version 22 voyage preserves its rescue and resources", () => {
  const state = archived.reduce(play, start(0, 22));
  assert.equal(state.phase, "won");
  assert.equal(state.tide, 7);
  assert.equal(state.hull, 5);
  assert.deepEqual(state.crew, [
    { name: "Mara", cold: 3, food: 3 },
    { name: "Ivo", cold: 0, food: 2 },
    { name: "Nell", cold: 1, food: 1 },
  ]);
  assert.equal(state.tideResult?.raftCold, undefined);
});

function event(tide: number, guard: number): Voyage {
  const state = "locker swim-1 lash-0 float-1 lash-2"
    .split(" ")
    .reduce(play, start(456, 23));
  assert.equal(state.phase, "event");
  // Use an ordinary public hazard at a particular watch to isolate shelter.
  const waters = [...state.events];
  waters[tide - 1] = [
    "The wreck field",
    "Wreckage",
    "A hatch blocks the channel",
    2,
    1,
  ];
  return {
    ...state,
    events: waters,
    tide,
    guard,
    hull: 4,
    crew: state.crew.map((s) => ({ ...s, cold: 1, food: 0 })),
  };
}

await test("safe hull routes earn no ration, and only spare brace shelters the raft", () => {
  const noSpare = event(1, 2);
  const routes = previewRoutes(noSpare);
  const hull = routes.find((r) => r.id === "hull");
  const dive = routes.find((r) => r.id === "dive");
  assert.ok(hull && dive);
  assert.deepEqual(hull.forecast, {
    hull: 4,
    cold: [1, 3, 1],
    ration: 0,
    raftCold: 0,
    outcome: "board",
  });
  assert.deepEqual(dive.forecast, {
    hull: 4,
    cold: [0, 4, 0],
    ration: 1,
    raftCold: -1,
    outcome: "board",
  });
  const sheltered = play(event(1, 3), "hull");
  assert.deepEqual(
    sheltered.crew.map((s) => s.cold),
    [0, 3, 0],
  );
  assert.equal(sheltered.tideResult?.raftCold, -1);
  assert.equal(sheltered.crew[1]?.food, 0);
  assert.equal(play(noSpare, "dive").crew[1]?.food, 1);
});

await test("from tide five, uncovered raft sailors gain cold and the swimmer takes three baseline cold", () => {
  const storm = event(5, 2);
  assert.equal(baseExposure(storm), 3);
  assert.deepEqual(
    play(storm, "hull").crew.map((s) => s.cold),
    [2, 4, 2],
  );
  const sheltered = play(event(5, 3), "hull");
  assert.deepEqual(
    sheltered.crew.map((s) => s.cold),
    [0, 4, 0],
  );
  assert.equal(sheltered.tideResult?.raftCold, -1);
});

await test("the seventh tide has a real second watch, with a fresh legal turn for every sailor", () => {
  const run = sail(0, profiles[0], "cautious", { version: 23 });
  assert.equal(run.state.phase, "won");
  assert.equal(run.state.tide, lastWatch(run.state));
  assert.equal(run.state.tide, 8);
  assert.equal(run.history.length, 42);
  let state = start(0, 23);
  let reached = false;
  for (const move of run.history) {
    const before = state;
    state = play(state, move);
    if (before.tide === 7 && before.phase === "event") {
      assert.equal(state.phase, "board");
      assert.equal(state.tide, 8);
      assert.equal(state.tideResult?.event, "The outer breakers");
      assert.equal(moves(state).length, 3);
      reached = true;
    }
  }
  assert.ok(reached);
  assert.deepEqual(state, run.state);
});

await test("version 31 heavy swell consumes brace before raft warmth and preserves earlier voyages", () => {
  const ordinary = event(4, 2);
  const legacy = { ...ordinary, rulesVersion: 30 };
  const storm = { ...ordinary, rulesVersion: 31 };
  assert.equal(baseExposure(legacy), 2);
  assert.equal(baseExposure(storm), 3);
  const previous = play(legacy, "hull");
  assert.equal(previous.hull, 4);
  assert.deepEqual(
    previous.crew.map((s) => s.cold),
    [1, 3, 1],
  );
  const next = play(storm, "hull");
  assert.equal(next.hull, 3);
  assert.deepEqual(
    next.crew.map((s) => s.cold),
    [2, 4, 2],
  );
  const predicted = previewRoutes(storm).find((r) => r.id === "hull");
  assert.equal(predicted?.forecast.hull, next.hull);
  assert.deepEqual(
    predicted?.forecast.cold,
    next.crew.map((s) => s.cold),
  );
  const braced = play({ ...storm, guard: 4 }, "hull");
  assert.equal(braced.hull, 4);
  assert.equal(braced.tideResult?.raftCold, -1);
  const ribs = play({ ...storm, rig: "ribs" }, "hull");
  assert.equal(ribs.hull, 4);
  assert.equal(ribs.tideResult?.raftCold, 1);
  assert.equal(
    play({ ...storm, rig: "screen" }, "hull").tideResult?.raftCold,
    0,
  );
  assert.equal(baseExposure({ ...legacy, tide: 8 }), 3);
  assert.equal(baseExposure({ ...storm, tide: 8 }), 4);
});

await test("the version 30 Ironbound room replay retains the recorded crossing", () => {
  const history =
    "spar course-wreck swim-0 line-1 mitts-0 comb-2 dive swim-1 hook-1 lantern-0 cask-2 keep-gear swim-2 anchor-0 craftivo-1 feed-2-1 dive swim-0 feed-1-0 feed-0-2 feed-2-2 haul-locker stow-net swim-2 bell-1 mitts-0 feed-2-1 hull swim-1 glass-0 belt-1 lull-2 dive swim-0 feed-1-1 line-0 line-2 dive swim-1 hatch-0 iron-1 hook-2 echo-crossing".split(
      " ",
    );
  const state = history.reduce(play, start(1013904226, 30));
  assert.equal(state.phase, "won");
  assert.equal(state.hull, 4);
  assert.deepEqual(state.crew, [
    { name: "Mara", cold: 3, food: 0 },
    { name: "Ivo", cold: 3, food: 0 },
    { name: "Nell", cold: 2, food: 2 },
  ]);
  assert.deepEqual(state.tideResult?.route, { kind: "echo-crossing", lost: 1 });
});
