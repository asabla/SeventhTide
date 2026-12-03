import assert from "node:assert/strict";
import {
  finales,
  preparesFinale,
  finaleAvailable,
} from "../../packages/rules/voyage.ts";
import { record, tag, type BendCall } from "./reference.ts";
export function checkFinales(call: BendCall) {
  let checked = 0;
  for (const [course, model] of [
    ["course-wreck", "Iron"],
    ["course-refuge", "Signal"],
    ["course-open", "Current"],
  ] as const) {
    const cost = call("finale_cost", tag(model));
    record(cost);
    assert.deepEqual(finales[course].cost, {
      hull: cost.hull,
      ration: cost.ration,
      brace: cost.brace,
      relief: cost.relief,
    });
    checked++;
    for (const brace of [0, 1, 2, 3, 4]) {
      for (const route of ["hull", "dive"]) {
        assert.equal(
          preparesFinale(course, route, brace),
          call("finale_prepares", tag(model), route === "hull", brace),
        );
        checked++;
      }
      for (const prepared of [false, true])
        for (const ration of [0, 1, 2]) {
          assert.equal(
            finaleAvailable(course, prepared, brace, ration),
            call("finale_available", prepared, tag(model), brace, ration),
          );
          checked++;
        }
    }
  }
  console.log(
    checked +
      " finale cases agree with Bend on preparation, costs and availability.",
  );
}
