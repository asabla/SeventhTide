import assert from "node:assert/strict";
import { rigBenefit, rigAvailable } from "../../packages/rules/voyage.ts";
import { record, tag, type BendCall } from "./reference.ts";

export function checkRigs(call: BendCall) {
  let checked = 0;
  for (const [id, model] of [
    [undefined, "NoRig"],
    ["ribs", "CopperRibs"],
    ["screen", "LeeScreen"],
    ["basket", "SalvageCradle"],
  ] as const) {
    for (const version of [28, 29])
      for (const stock of [0, 1, 2]) {
        assert.equal(
          rigAvailable(version, id, stock),
          call("rig_available", version, tag(model), stock),
        );
        checked++;
      }
    for (const damage of [0, 1, 2, 4])
      for (const rest of [-1, 0, 1])
        for (const ration of [0, 1, 2]) {
          const expected = call(
            "rig_benefit",
            tag(model),
            damage,
            rest < 0,
            ration,
          );
          record(expected);
          assert.deepEqual(rigBenefit(id, damage, rest, ration), {
            hull: expected.hull,
            shelter: expected.shelter,
            ration: expected.ration,
          });
          checked++;
        }
  }
  console.log(
    checked +
      " rig decisions agree with Bend on eligibility and bounded benefits.",
  );
}
