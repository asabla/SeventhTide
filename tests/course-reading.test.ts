import assert from "node:assert/strict";
import test from "node:test";
import { play, start, previewRoutes, type Voyage } from "@seventh-tide/rules";
import { courseReadings } from "../web/course-reading.ts";
import { creatureCourse, fourCourses } from "./fixtures/course-reading.ts";
import { watchReplays } from "./fixtures/watch-forecast.ts";

function checkCourses(state: Voyage) {
  assert.equal(state.phase, "event");
  const original = structuredClone(state);
  const routes = previewRoutes(state);
  for (const { id, forecast, breakdown: b } of routes) {
    const { water, raft, supply } = b;
    const after = play(state, id);
    assert.equal(
      Math.max(0, state.hull - b.pressure + b.blocked + b.rigHull) -
        b.creatureHull,
      forecast.hull,
    );
    assert.equal(b.blocked + b.braceSpent + b.braceSpare, state.guard);
    assert.equal(
      water.exposure,
      Math.max(
        0,
        water.base + water.creature - water.echo - water.shelter - water.relief,
      ),
    );
    const cold = state.crew.map((s, i) =>
      Math.max(
        0,
        s.cold +
          (i === state.swimmer ? water.exposure + water.route : raft.cold),
      ),
    );
    assert.deepEqual(cold, forecast.cold);
    assert.equal(supply.found + supply.fitting, forecast.ration);
    assert.equal(
      after.crew[state.swimmer ?? -1]?.food,
      (state.crew[state.swimmer ?? -1]?.food ?? 0) +
        supply.found +
        supply.fitting -
        supply.spent -
        supply.stolen,
    );
    assert.deepEqual(
      after.crew.map((s) => s.cold),
      cold,
    );
    assert.equal(after.hull, forecast.hull);
    assert.equal(after.phase, forecast.outcome);
    assert.equal(after.tideResult?.raftCold, raft.cold);
    assert.equal(courseReadings(b).length, 5);
    assert.equal(courseReadings(b, true).length, 5);
  }
  assert.deepEqual(state, original);
  return routes;
}

await test("components reconcile each legal course with the settled resources", () => {
  for (const { seed, history } of [
    creatureCourse,
    fourCourses,
    { seed: 0, history: watchReplays["cold-card-event"] },
  ]) {
    let state = start(seed, 31);
    for (const id of history) {
      state = play(state, id);
      if (state.phase === "event") checkCourses(state);
    }
  }
});

await test("four-course crossing and creature penalties have distinct components", () => {
  const routes = checkCourses(
    fourCourses.history.reduce(play, start(fourCourses.seed, 31)),
  );
  assert.equal(routes.length, 4);
  const cable = routes.find(({ id }) => id === "finale");
  assert.ok(cable);
  assert.ok(cable.breakdown.pressure > 0);
  assert.ok(cable.breakdown.water.relief > 0);
  const threat = checkCourses(
    creatureCourse.history.reduce(play, start(creatureCourse.seed, 31)),
  );
  assert.ok(threat.some(({ breakdown }) => breakdown.creatureHull === 1));
  const first = threat[0];
  assert.ok(first);
  assert.ok(
    courseReadings(first.breakdown).some((r) => r.text.includes("creature")),
  );
});
