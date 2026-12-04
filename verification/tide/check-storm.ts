import assert from "node:assert/strict";
import {
  baseExposure,
  raftRecovery,
  stormRulesVersion,
  start,
  currentEvent,
  stormImpact,
  type Voyage,
} from "../../packages/rules/voyage.ts";
import { record, tag, type BendCall } from "./reference.ts";
export function checkStorm(call: BendCall) {
  let count = 0;
  for (const version of [stormRulesVersion - 1, stormRulesVersion]) {
    for (let tide = 1; tide <= 8; tide++) {
      for (const guard of [0, 1, 2, 4]) {
        for (const blocked of [0, 1, 2, 4]) {
          const state = { ...start(0, version), tide, guard };
          const weather = call(
            "raft_weather",
            version,
            tide,
            tag("Hull"),
            guard,
            blocked,
          );
          record(weather);
          const cold =
            weather.$ === "Sheltered" ? 1 : weather.$ === "Exposed" ? -1 : 0;
          assert.equal(raftRecovery(state, blocked), cold);
          assert.equal(
            raftRecovery({ ...state, rig: "screen" }, blocked),
            Math.max(0, cold),
          );
          const effect = call(
            "survival_effect",
            { $: "Effects", damage: 0, extra_cold: 0, exposure: 2, rations: 0 },
            tag("Hull"),
            version,
            tide,
            tide === 8,
          );
          record(effect);
          assert.equal(effect.exposure, baseExposure(state));
          count++;
        }
      }
    }
  }
  for (const version of [30, 31]) {
    for (let tide = 1; tide <= 8; tide++) {
      for (const title of [
        "The wreck field",
        "The sheltered shoal",
        "The drifting locker",
        "The undertow",
        "Something under the raft",
      ]) {
        const state = start(0, version);
        const events = [...state.events];
        events[tide - 1] = [title, "Forecast", "Description", 2, 1];
        const position: Voyage = {
          ...state,
          phase: "event",
          swimmer: 1,
          events,
          tide,
        };
        const sheltered = title === "The sheltered shoal";
        const special =
          title === "The drifting locker" ||
          title === "The undertow" ||
          title === "Something under the raft";
        assert.equal(
          stormImpact(position),
          call("storm_impact", version, tide, sheltered, special),
          title,
        );
        if (!special)
          assert.equal(currentEvent(position)[3], 2 + stormImpact(position));
        count++;
      }
    }
  }
  console.log(`${count} storm boundary checks agree with Bend.`);
}
