import assert from "node:assert/strict";
import { settlementReplays } from "../../tests/fixtures/settlement.ts";
import {
  play,
  start,
  currentEvent,
  previewRoutes,
  scoutRulesVersion,
  scoutCrossingCost,
  type Voyage,
} from "../../packages/rules/voyage.ts";
import { tag, record, type BendCall } from "./reference.ts";

export function checkScout(call: BendCall) {
  let checks = 0;
  for (const version of [scoutRulesVersion - 1, scoutRulesVersion])
    for (const course of ["wreck", "refuge", "open"] as const) {
      const replay = settlementReplays[`win-course-${course}-prepared`];
      const base = replay.history
        .slice(0, -1)
        .reduce(play, start(replay.seed, version));
      const swimmer = base.swimmer;
      assert.ok(swimmer !== null);
      const [first, second] = [0, 1, 2].filter((i) => i !== swimmer);
      assert.ok(first !== undefined && second !== undefined);
      for (const guard of [0, 1, 2, 4, 7])
        for (const hull of [1, 5])
          for (const swim of [0, 1, 3, 4])
            for (const [coldA, coldB] of [
              [0, 0],
              [1, 4],
              [4, 4],
              [4, 2],
            ] as const)
              for (const screen of [false, true])
                for (const sheltered of [false, true]) {
                  const state: Voyage = {
                    ...base,
                    guard,
                    hull,
                    creatureFollowing: false,
                    plays: sheltered
                      ? [
                          {
                            actor: first,
                            id: "lull",
                            name: "Call the lull",
                            changes: [],
                            markedChannel: false,
                            swimmerSheltered: true,
                          },
                        ]
                      : [],
                    crew: base.crew.map((p, i) => ({
                      ...p,
                      cold: i === swimmer ? swim : i === first ? coldA : coldB,
                    })) as Voyage["crew"],
                  };
                  delete state.creatureClosing;
                  if (screen) state.rig = "screen";
                  else delete state.rig;
                  const [, , , incoming, ordinary] = currentEvent(state);
                  const extra = call("scout_extra", version, 8, ordinary);
                  const spent = call("scout_spent", version, 8, guard);
                  const spare = call("scout_spare", version, 8, guard);
                  const cost = scoutCrossingCost(state);
                  assert.equal(extra, cost?.extraCold ?? ordinary);
                  assert.equal(spent, cost?.brace ?? 0);
                  assert.equal(spare, guard - (cost?.brace ?? 0));
                  for (const id of ["dive", "hull"] as const) {
                    let effect = call(
                      "effects",
                      tag(id === "dive" ? "Dive" : "Hull"),
                      guard,
                      version,
                      incoming,
                      id === "dive" ? extra : ordinary,
                    );
                    effect = call(
                      "survival_effect",
                      effect,
                      tag(id === "dive" ? "Dive" : "Hull"),
                      version,
                      8,
                      true,
                    );
                    if (sheltered) effect = call("shelter", effect);
                    const weather = call(
                      "scout_screen",
                      id === "dive"
                        ? call("scout_weather", version, 8, guard)
                        : call("landing_weather", version, 8, guard, incoming),
                      screen,
                    );
                    const resolution = call(
                      "resolve_weather",
                      effect,
                      hull,
                      swim,
                      coldA,
                      coldB,
                      true,
                      weather,
                    );
                    const after = play(state, id);
                    const route = previewRoutes(state).find((r) => r.id === id);
                    assert.ok(route && after.tideResult);
                    assert.equal(
                      after.tideResult.braceUsed ?? 0,
                      id === "dive" ? spent : 0,
                    );
                    assert.equal(
                      route.breakdown.braceSpent,
                      id === "dive" ? spent : 0,
                    );
                    record(weather);
                    assert.equal(
                      after.tideResult.raftCold,
                      weather.$ === "Exposed"
                        ? 1
                        : weather.$ === "Sheltered"
                          ? -1
                          : 0,
                    );
                    assert.deepEqual(
                      resolution,
                      {
                        $: "Resolution",
                        hull: after.hull,
                        swim_cold: after.crew[swimmer]?.cold,
                        first_cold: after.crew[first]?.cold,
                        second_cold: after.crew[second]?.cold,
                        rations: after.tideResult.ration,
                        outcome: tag(
                          after.phase === "won"
                            ? "VoyageRescued"
                            : "VoyageLost",
                        ),
                      },
                      JSON.stringify({
                        id,
                        version,
                        course,
                        guard,
                        hull,
                        swim,
                        coldA,
                        coldB,
                        screen,
                        sheltered,
                      }),
                    );
                    assert.equal(route.forecast.outcome, after.phase);
                    assert.deepEqual(
                      route.forecast.cold,
                      after.crew.map((p) => p.cold),
                    );
                    checks++;
                  }
                }
    }
  console.log(`${checks} final ordinary crossing boundaries agree with Bend.`);
}
