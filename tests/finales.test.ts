import assert from "node:assert/strict";
import test from "node:test";
import {
  start,
  play,
  moves,
  currentEvent,
  previewRoutes,
  finales,
  finaleIn,
  encounterRequirements,
  baseExposure,
  type CourseId,
  type Voyage,
} from "@seventh-tide/rules";
import { approachCourseReading, finaleReading } from "../web/finale-reading.ts";
import { watchReceiptReadings } from "../web/watch-receipt.ts";
import { projectGame } from "../web/game/model.ts";
import { voyageCues } from "../web/game/audio-plan.ts";

const chart = (course: CourseId, version = 30) => {
  const opening = start(11, version);
  const salvage = opening.salvage[0];
  assert.ok(salvage);
  return [salvage.id, course].reduce(play, opening);
};
function event(
  course: CourseId,
  tide: number,
  guard: number,
  prepared = false,
) {
  const s = chart(course);
  s.tide = tide;
  s.phase = "event";
  s.swimmer = 0;
  s.acted = [0, 1, 2];
  s.guard = guard;
  s.hull = 4;
  s.crew.forEach((p) => {
    p.cold = 0;
    p.food = 1;
  });
  if (prepared) s.finalePrepared = true;
  return s;
}
const view = (state: Voyage) =>
  projectGame({
    state,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });

await test("each bearing changes both final events while preserving archived watches", () => {
  for (const id of Object.keys(finales)) {
    assert.ok(
      id === "course-wreck" || id === "course-refuge" || id === "course-open",
    );
    const s = chart(id);
    assert.equal(s.events[6]?.[0], finales[id].approach[0]);
    assert.equal(s.events[7]?.[0], finales[id].crossing[0]);
    const old = chart(id, 29);
    assert.equal(finaleIn(old), undefined);
    assert.equal(old.events[6]?.[0], "The outer breakers");
    assert.equal(old.events[7]?.[0], "The answering light");
  }
});
await test("approach preparations require the correct route, brace, and survival", () => {
  for (const [course, route, guard, prepared] of [
    ["course-wreck", "hull", 2, true],
    ["course-wreck", "hull", 1, false],
    ["course-refuge", "dive", 1, true],
    ["course-refuge", "dive", 0, false],
    ["course-open", "dive", 0, true],
    ["course-open", "hull", 3, false],
  ] as const) {
    const s = event(course, 7, guard);
    const forecast = previewRoutes(s).find((m) => m.id === route);
    assert.equal(Boolean(forecast?.forecast.finalePrepared), prepared);
    const after = play(s, route);
    assert.equal(Boolean(after.finalePrepared), prepared);
    assert.equal(after.tide, 8);
    assert.equal(after.phase, "board");
    assert.equal(after.tideResult?.ration, 0);
    if (prepared)
      assert.ok(
        voyageCues(view(s), view(after)).some((c) => c.cue === "signal"),
      );
  }
  const doomed = event("course-wreck", 7, 3);
  assert.ok(doomed.crew[0]);
  doomed.crew[0].cold = 4;
  assert.equal(play(doomed, "hull").finalePrepared, undefined);
});
await test("prepared crossings charge separate resources and project the exact settlement", () => {
  for (const [course, guard, ration] of [
    ["course-wreck", 0, 0],
    ["course-refuge", 0, 1],
    ["course-open", 2, 0],
  ] as const) {
    const s = event(course, 8, guard, true);
    assert.ok(s.crew[0]);
    s.crew[0].food = ration;
    const c = finales[course].cost;
    const option = previewRoutes(s).find((m) => m.id === "finale");
    assert.ok(option);
    const after = play(s, "finale");
    assert.equal(after.hull, 4 - c.hull);
    assert.equal(after.crew[0]?.food, ration - c.ration);
    assert.equal(after.crew[0]?.cold, 3 - c.relief);
    assert.equal(after.tideResult?.braceUsed, c.brace || undefined);
    assert.equal(option.breakdown.pressure, c.hull);
    assert.equal(option.breakdown.braceSpent, c.brace);
    assert.equal(option.breakdown.supply.spent, c.ration);
    assert.equal(option.breakdown.water.relief, c.relief);
    assert.equal(after.tideResult?.raftCold, 1);
    assert.equal(after.phase, "won");
    assert.deepEqual(
      option.forecast.cold,
      after.crew.map((p) => p.cold),
    );
    assert.equal(option.forecast.hull, after.hull);
    assert.ok(currentEvent(s)[1].includes(finales[course].ready));
    const unprepared = structuredClone(s);
    delete unprepared.finalePrepared;
    assert.ok(!moves(unprepared).some((m) => m.id === "finale"));
  }
  for (const course of ["course-refuge", "course-open"] as const) {
    const s = event(course, 8, 0, true);
    assert.ok(s.crew[0]);
    s.crew[0].food = 0;
    assert.ok(!moves(s).some((m) => m.id === "finale"));
    assert.ok(moves(s).some((m) => m.id === "hull"));
  }
});

await test("the two milestones distinguish a legal preparation from a surviving approach", () => {
  for (const course of [
    "course-wreck",
    "course-refuge",
    "course-open",
  ] as const) {
    const s = event(course, 7, 3);
    const f = finaleReading(s, encounterRequirements(s));
    assert.ok(f);
    assert.equal(f.status, "CAN PREPARE");
    assert.equal(f.preparation, finales[course].method);
    assert.equal(f.condition, finales[course].condition);
    assert.equal(f.crossing, finales[course].route);
    assert.equal(f.crossingExposure, 3);
    assert.match(f.transition, /Brace resets/);
    for (const route of previewRoutes(s)) {
      const next = play(s, route.id);
      assert.equal(next.phase, "board");
      assert.equal(next.tide, 8);
      const prepared = Boolean(next.finalePrepared);
      assert.equal(
        approachCourseReading(s, route),
        prepared ? "Prepares crossing" : "Survives · no preparation",
      );
      const reading = finaleReading(next, encounterRequirements(next));
      assert.ok(reading);
      assert.equal(reading.status, prepared ? "PREPARED" : "NOT PREPARED");
      assert.equal(reading.missed, !prepared);
      assert.equal(reading.crossingExposure, baseExposure(next));
      assert.ok(next.watchReceipt && next.tideResult);
      assert.equal(
        watchReceiptReadings(next.watchReceipt, next.tideResult, next.crew)
          .preparation,
        prepared ? finales[course].ready : "No preparation secured",
      );
      assert.equal(reading.payment, f.payment);
      assert.equal(reading.relief, f.relief);
      assert.equal(
        reading.condition,
        prepared ? "Carried to this watch" : "Ordinary courses remain",
      );
    }
    const current = { ...s, rulesVersion: 31 };
    assert.equal(
      finaleReading(current, encounterRequirements(current))?.crossingExposure,
      4,
    );
    assert.equal(finaleReading({ ...s, rulesVersion: 29 }, []), undefined);
    assert.equal(finaleReading({ ...s, tide: 6 }, []), undefined);
  }
});

await test("a prepared route is not promised before the threshold or settlement", () => {
  for (const course of ["course-wreck", "course-refuge"] as const) {
    const s = event(course, 7, 0);
    assert.equal(
      finaleReading(s, encounterRequirements(s))?.status,
      "REQUIREMENT MISSED",
    );
    const playing = { ...s, phase: "cards" as const, acted: [] };
    assert.equal(
      finaleReading(playing, encounterRequirements(playing))?.status,
      "PREPARE",
    );
    const boarding = { ...s, phase: "board" as const, swimmer: null };
    assert.equal(
      finaleReading(boarding, encounterRequirements(boarding))?.status,
      "PREPARE",
    );
    const doomed = event(course, 7, 4);
    for (const sailor of doomed.crew) sailor.cold = 7;
    for (const route of previewRoutes(doomed)) {
      assert.equal(
        approachCourseReading(doomed, route),
        "Voyage lost · no preparation",
      );
    }
  }
});
