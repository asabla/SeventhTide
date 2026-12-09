import assert from "node:assert/strict";
import {
  currentEvent,
  moves,
  encounterIdentityVersion,
  encounterBenefit,
  play,
  start,
  previewRoutes,
  type Voyage,
} from "../../packages/rules/voyage.ts";
import { record, tag, type BendCall } from "./reference.ts";

export function checkIdentities(call: BendCall) {
  let checks = 0;
  const events = [
    ["The sheltered shoal", "LocalShoal", "Shoal", 1],
    ["The wreck field", "LocalWreck", "Ordinary", 3],
    ["The abandoned station", "LocalStation", "Ordinary", 2],
    ["The iron graveyard", "LocalOther", "Ordinary", 3],
  ] as const;
  for (const version of [
    encounterIdentityVersion - 1,
    encounterIdentityVersion,
  ])
    for (const [title, local, chart, pressure] of events)
      for (const tide of [2, 5])
        for (const guard of [0, 1, 3, 4, 5])
          for (const hull of [1, 5])
            for (const [swimCold, raftColdA, raftColdB] of [
              [0, 0, 0],
              [1, 4, 4],
              [3, 1, 2],
              [4, 1, 4],
            ] as const)
              for (const lantern of [
                "none",
                "water",
                "raft",
                "diverted",
              ] as const)
                for (const marked of [false, true]) {
                  const s: Voyage = {
                    ...start(0, version),
                    phase: "event",
                    tide,
                    swimmer: 0,
                    guard,
                    hull,
                    channelMarked: marked,
                    creatureFollowing: false,
                    acted: [0, 1, 2],
                    plays:
                      lantern === "none"
                        ? []
                        : [
                            {
                              actor: lantern === "water" ? 0 : 1,
                              id: "lantern",
                              name: "Storm lantern",
                              card: "lantern",
                              changes: [],
                              markedChannel: false,
                              ...(lantern === "diverted"
                                ? { luredCreature: true }
                                : {}),
                            },
                          ],
                  };
                  s.events[tide - 1] = [title, "", "", pressure, 1];
                  s.crew.forEach(
                    (p, i) =>
                      (p.cold =
                        i === 0 ? swimCold : i === 1 ? raftColdA : raftColdB),
                  );
                  const [, , , incoming, extra] = currentEvent(s);
                  for (const route of ["hull", "dive"] as const) {
                    const kind = tag(route === "hull" ? "Hull" : "Dive");
                    const hazard = tag(local);
                    const benefit = encounterBenefit(
                      version,
                      title,
                      route,
                      guard,
                      incoming,
                      lantern === "raft",
                      marked,
                    );
                    const base = call(
                      "effects",
                      kind,
                      guard,
                      version,
                      incoming,
                      extra,
                    );
                    let effect = call(
                      "survival_effect",
                      base,
                      kind,
                      version,
                      tide,
                      false,
                    );
                    effect = call("chart_effect", tag(chart), kind, effect);
                    effect = call(
                      "local_effect",
                      version,
                      hazard,
                      kind,
                      effect,
                    );
                    record(effect);
                    effect.rations = call(
                      "local_supply",
                      version,
                      hazard,
                      kind,
                      guard,
                      incoming,
                      effect.rations,
                    );
                    const spent = call(
                      "local_brace_spent",
                      version,
                      hazard,
                      kind,
                      guard,
                    );
                    assert.equal(spent, benefit.shallows ? guard : 0);
                    const weather = call(
                      "chart_weather",
                      tag(chart),
                      kind,
                      call(
                        "raft_weather",
                        version,
                        tide,
                        kind,
                        guard - spent,
                        incoming,
                      ),
                    );
                    const resolution = call(
                      "resolve_weather",
                      effect,
                      hull,
                      swimCold,
                      raftColdA,
                      raftColdB,
                      false,
                      weather,
                    );
                    const after = play(s, route);
                    const forecast = previewRoutes(s).find(
                      (r) => r.id === route,
                    );
                    assert.ok(after.tideResult && forecast);
                    const signal = call(
                      "station_signal",
                      version,
                      hazard,
                      kind,
                      lantern === "raft",
                      marked,
                      after.phase !== "lost",
                    );
                    assert.equal(
                      Boolean(after.tideResult.channelMarked),
                      signal,
                    );
                    assert.equal(
                      Boolean(forecast.forecast.channelMarked),
                      signal,
                    );
                    assert.equal(
                      Boolean(after.channelMarked),
                      Boolean(signal) || marked,
                    );
                    assert.equal(after.tideResult.braceUsed ?? 0, spent);
                    assert.deepEqual(
                      resolution,
                      {
                        $: "Resolution",
                        hull: after.hull,
                        swim_cold: after.crew[0]?.cold,
                        first_cold: after.crew[1]?.cold,
                        second_cold: after.crew[2]?.cold,
                        rations: after.tideResult.ration,
                        outcome: tag(
                          after.phase === "lost"
                            ? "VoyageLost"
                            : "VoyageAdrift",
                        ),
                      },
                      JSON.stringify({
                        title,
                        version,
                        tide,
                        guard,
                        hull,
                        swimCold,
                        raftColdA,
                        raftColdB,
                        lantern,
                        marked,
                        route,
                      }),
                    );
                    checks++;
                  }
                }
  for (const version of [
    encounterIdentityVersion - 1,
    encounterIdentityVersion,
  ])
    for (const marked of [false, true])
      for (const ready of [false, true])
        for (const water of [false, true]) {
          const startState = start(0, version);
          const choice = startState.salvage[0];
          assert.ok(choice);
          const state = [choice.id, "course-refuge", "swim-0"].reduce(
            play,
            startState,
          );
          state.tide = 2;
          state.events[1] = ["The abandoned station", "", "", 2, 1];
          state.channelMarked = marked;
          state.plays = ready
            ? [
                {
                  actor: 2,
                  id: "signal-2",
                  name: "Raise the pier signal",
                  changes: [],
                  markedChannel: false,
                },
              ]
            : [];
          const actor = water ? 0 : 1;
          const order = moves(state).find((m) => m.id === "signal-" + actor);
          assert.equal(
            Boolean(order),
            call(
              "manual_station_signal",
              version,
              tag("LocalStation"),
              water,
              marked,
              ready,
            ),
          );
          if (order) {
            const after = play(state, order.id);
            assert.equal(
              after.crew[actor]?.cold,
              (state.crew[actor]?.cold ?? 0) + 1,
            );
            assert.deepEqual(after.deck, state.deck);
            assert.ok(!moves(after).some((m) => m.id.startsWith("signal-")));
          }
          checks++;
        }
  console.log(`${checks} local encounter boundaries agree with Bend.`);
}
