import assert from "node:assert/strict";
import {
  undertowHistory,
  undertowSeed,
} from "../../tests/fixtures/undertow.ts";
import {
  marked,
  pried,
  unmarked,
} from "../../tests/fixtures/landfall-pursuit.ts";
import {
  towlineHistory,
  towlineSeed,
  towlineV16History,
} from "../../tests/fixtures/towline.ts";
import {
  crewMember,
  defaultRoster,
  rosterRulesVersion,
  type CrewRoster,
  currentEvent,
  maxHull,
  lastWatch,
  survivalRules,
  pursuitRulesVersion,
  moves,
  play,
  previewRoutes,
  survivalRulesVersion,
  navigationRulesVersion,
  courses,
  seaPursuit,
  start,
  undertowTitle,
  type TideResult,
  type Voyage,
} from "../../packages/rules/voyage.ts";
import { record, tag, type BendCall } from "./reference.ts";

const routeTags = {
  hull: "Hull",
  dive: "Dive",
  decoy: "Decoy",
  chain: "Chain",
  channel: "Channel",
  pry: "Pry",
  "haul-locker": "HaulLocker",
  "echo-crossing": "EchoCrossing",
  "keep-gear": "KeepGear",
  "cut-gear": "CutGear",
} as const;
type Route = keyof typeof routeTags;
const routeIds: Route[] = [
  "hull",
  "dive",
  "decoy",
  "chain",
  "channel",
  "pry",
  "haul-locker",
  "echo-crossing",
  "keep-gear",
  "cut-gear",
];

const outcomes = {
  lost: "VoyageLost",
  won: "VoyageRescued",
  board: "VoyageAdrift",
  recover: "VoyageAdrift",
} as const;

function replay(seed: number, version: number, history: string) {
  const state = history.split(" ").reduce(play, start(seed, version));
  assert.equal(state.phase, "event", history);
  return state;
}

function waterAt(state: Voyage) {
  switch (state.events[state.tide - 1]?.[0]) {
    case "The second wake":
      return "SecondWake";
    case "The bell buoy":
      return "BellBuoy";
    case "Something under the raft":
      return "RaftGrip";
    case "The drifting locker":
      return "DriftingLocker";
    case undertowTitle:
      return "Undertow";
    case "The answering light":
      return "Landing";
    default:
      return "OpenWater";
  }
}

function checkRoutes(call: BendCall, state: Voyage, context: string) {
  const swimmer = state.swimmer;
  assert.ok(swimmer !== null, context);
  if (waterAt(state) === "Undertow") {
    const held = state.deck?.hands[swimmer]?.length ?? 0;
    const routes = routeIds.filter(
      (id) => call("undertow_allowed", tag(routeTags[id]), held) === true,
    );
    assert.deepEqual(
      moves(state).map(({ id }) => id),
      routes,
      context,
    );
    return routes;
  }
  const bellPlays = state.plays.filter(({ card }) => card === "bell");
  const swimmerBells = bellPlays.filter(({ actor }) => actor === state.swimmer);
  const ring =
    bellPlays.length > swimmerBells.length
      ? "RaftBell"
      : swimmerBells.length
        ? "SwimmerBell"
        : "Silent";
  const routes =
    waterAt(state) === "Landing" && state.channelMarked !== undefined
      ? call(
          "reef_routes",
          state.rulesVersion ?? 1,
          tag(ring),
          state.channelMarked,
          state.creatureFollowing === true,
        )
      : call(
          "routes",
          tag(waterAt(state)),
          state.rulesVersion ?? 1,
          tag(ring),
          state.tide === lastWatch(state) && state.channelMarked === true,
          state.plays.some(
            ({ card, actor }) =>
              card === "line" &&
              call(
                "sets_tool",
                tag("SoundingLine"),
                actor === state.swimmer,
              ) === true,
          ),
          state.plays.some(
            ({ card, actor }) =>
              card === "hook" &&
              call("sets_tool", tag("Boathook"), actor === state.swimmer) ===
                true,
          ),
        );
  const expected = routeIds.filter(
    (id) => call("allowed", tag(routeTags[id]), routes) === true,
  );
  assert.deepEqual(
    moves(state)
      .map(({ id }) => id)
      .toSorted(),
    expected.toSorted(),
    context,
  );
  return expected;
}

function checkResolution(
  call: BendCall,
  state: Voyage,
  id: Route,
  context: string,
) {
  const swimmer = state.swimmer;
  const water = state.events[state.tide - 1];
  assert.ok(swimmer !== null && water, context);
  const raft = state.crew.flatMap((_, i) => (i === swimmer ? [] : [i]));
  const [first, second] = raft;
  assert.ok(first !== undefined && second !== undefined, context);
  const [, , , incoming, storedCold] = water;
  const grip = waterAt(state) === "RaftGrip";
  const locker = waterAt(state) === "DriftingLocker";
  const diveCold = grip
    ? call("grip_haul_cost", state.guard, state.rulesVersion ?? 1)
    : water[0] === "The towline"
      ? call("towline_cold", state.rulesVersion ?? 1)
      : storedCold;
  assert.equal(currentEvent(state)[4], diveCold, context);
  const kind: TideResult["route"]["kind"] =
    id === "hull" ? (locker ? "leave-locker" : grip ? "cut" : "hull") : id;
  if (state.channelMarked !== undefined && state.tide === lastWatch(state))
    assert.deepEqual([incoming, diveCold], [4, 2], context);
  const modelRoute = tag(
    kind === "leave-locker"
      ? "LeaveLocker"
      : kind === "cut"
        ? "Cut"
        : routeTags[id],
  );
  const baseEffect = call(
    "effects",
    modelRoute,
    state.guard,
    state.rulesVersion ?? 1,
    incoming,
    diveCold,
  );
  const sheltered = state.plays.some(
    ({ swimmerSheltered }) => swimmerSheltered,
  );
  const ring = state.plays.some(
    ({ card, actor }) => card === "bell" && actor !== swimmer,
  )
    ? "RaftBell"
    : state.plays.some(({ card }) => card === "bell")
      ? "SwimmerBell"
      : "Silent";
  const modeledPursuit = call(
    "pursuit_state",
    state.rulesVersion ?? 1,
    state.tide,
    Boolean(state.creatureFollowing),
    Boolean(state.creatureClosing),
    tag(ring),
  );
  record(modeledPursuit);
  const stage = seaPursuit(state);
  assert.deepEqual(
    modeledPursuit,
    tag(
      stage === "following"
        ? "Following"
        : stage === "closing"
          ? "Closing"
          : stage === "drawn-off"
            ? "DrawnOff"
            : "Quiet",
    ),
    context,
  );
  const baseAdjusted = call(
    "survival_effect",
    baseEffect,
    modelRoute,
    state.rulesVersion ?? 1,
    state.tide,
    state.tide === lastWatch(state),
  );
  const navigation =
    water[0] === "The broken hulk"
      ? "Hulk"
      : water[0] === "The sheltered shoal"
        ? "Shoal"
        : water[0] === "The Atlantic squall"
          ? "Squall"
          : "Ordinary";
  const adjusted = call(
    "chart_effect",
    tag(navigation),
    modelRoute,
    baseAdjusted,
  );
  const effect = call(
    "pursue",
    sheltered ? call("shelter", adjusted) : adjusted,
    modeledPursuit,
    state.guard,
    modelRoute,
  );
  record(effect);
  const baseWeather = call(
    "raft_weather",
    state.rulesVersion ?? 1,
    state.tide,
    modelRoute,
    state.guard,
    incoming,
  );
  const weather = call(
    "chart_weather",
    tag(navigation),
    modelRoute,
    baseWeather,
  );
  record(weather);
  const resolution = call(
    "resolve_weather",
    effect,
    state.hull,
    crewMember(state, swimmer).cold,
    crewMember(state, first).cold,
    crewMember(state, second).cold,
    state.tide === lastWatch(state),
    weather,
  );

  const after = play(state, id);
  const result = after.tideResult;
  assert.ok(result && result.route.kind === kind, context);
  assert.equal(Boolean(result.swimmerSheltered), sheltered, context);
  assert.equal(
    result.pursuitCold ?? 0,
    call("pursuit_cold", modeledPursuit, state.guard, modelRoute),
    context,
  );
  if (modeledPursuit.$ !== "Quiet") {
    const next = call("next_pursuit", modeledPursuit, state.guard, modelRoute);
    assert.deepEqual(
      next,
      tag(
        !after.creatureFollowing
          ? "Quiet"
          : after.creatureClosing
            ? "Closing"
            : "Following",
      ),
      context,
    );
  }
  assert.ok(
    after.phase === "lost" ||
      after.phase === "won" ||
      after.phase === "board" ||
      after.phase === "recover",
    context,
  );
  assert.deepEqual(
    resolution,
    {
      $: "Resolution",
      hull: after.hull,
      swim_cold: crewMember(after, swimmer).cold,
      first_cold: crewMember(after, first).cold,
      second_cold: crewMember(after, second).cold,
      rations: result.ration,
      outcome: tag(outcomes[after.phase]),
    },
    context,
  );
  record(resolution);
  const forecast = previewRoutes(state).find(
    (route) => route.id === id,
  )?.forecast;
  assert.ok(forecast, context);
  assert.equal(forecast.hull, resolution.hull, context);
  assert.equal(forecast.cold[swimmer], resolution.swim_cold, context);
  assert.equal(forecast.cold[first], resolution.first_cold, context);
  assert.equal(forecast.cold[second], resolution.second_cold, context);
  assert.equal(forecast.ration, resolution.rations, context);
  if (survivalRules(state)) {
    const cold =
      weather.$ === "Sheltered" ? -1 : weather.$ === "Exposed" ? 1 : 0;
    assert.equal(result.raftCold, cold, context);
    assert.equal(forecast.raftCold, cold, context);
  } else assert.equal(result.raftCold, undefined, context);
  assert.deepEqual(
    tag(outcomes[forecast.outcome]),
    resolution.outcome,
    context,
  );
  assert.equal(forecast.outcome, after.phase, context);
  if (state.channelMarked !== undefined && state.tide === lastWatch(state)) {
    const previous = crewMember(state, swimmer);
    const echo = kind === "echo-crossing";
    const cold = crewMember(after, swimmer).cold;
    const hull =
      echo || state.hull !== after.hull
        ? `Hull ${state.hull} → ${after.hull}${echo && after.hull === 0 ? " (raft breaks)" : ""}.`
        : state.hull
          ? "Hull holds."
          : "Hull at 0.";
    assert.equal(
      moves(state).find((move) => move.id === id)?.detail,
      `${hull}\n${previous.name} ${previous.cold} → ${cold}/5 cold${echo && cold >= 5 ? " (fatal)" : ""}.`,
      context,
    );
  }
  if (grip) {
    assert.equal(
      Boolean(after.creatureFollowing),
      call("follows", state.rulesVersion ?? 1, modelRoute),
      context,
    );
    const previous = crewMember(state, swimmer);
    const cold = crewMember(after, swimmer).cold;
    const fatal = cold >= 5 ? " (fatal)" : "";
    const hull =
      kind === "cut"
        ? `Hull ${state.hull} → ${after.hull}${after.hull === 0 ? " (raft breaks)" : ""}.`
        : "No hull damage.";
    assert.equal(
      moves(state).find((move) => move.id === id)?.detail,
      `${hull}\n${previous.name} ${previous.cold} → ${cold}/5 cold${fatal}.`,
      context,
    );
  }
  if (locker) {
    const previous = crewMember(state, swimmer);
    const cold = crewMember(after, swimmer).cold;
    const fatal = cold >= 5 ? " (fatal)" : "";
    assert.equal(
      moves(state)
        .find((move) => move.id === id)
        ?.detail.split("\n")[0],
      `${previous.name} ${previous.cold} → ${cold}/5 cold${fatal}.`,
      context,
    );
    assert.equal(
      after.phase === "recover",
      kind === "haul-locker" && after.phase !== "lost",
      context,
    );
  }
  if (kind === "cut-gear") {
    assert.equal(after.phase === "recover", after.phase !== "lost", context);
    if (after.phase === "recover") {
      const hand = after.deck?.hands[swimmer] ?? [];
      const cut = moves(after);
      assert.deepEqual(
        cut.map(({ card }) => card),
        [...new Set(hand)],
        context,
      );
      for (const { id: cutId, card } of cut) {
        const settled = play(after, cutId);
        assert.ok(card, context);
        const index = hand.indexOf(card);
        assert.equal(
          settled.deck?.hands[swimmer]?.length,
          call("cut_held", hand.length),
          context,
        );
        assert.deepEqual(
          settled.deck?.hands[swimmer],
          hand.toSpliced(index, 1),
          context,
        );
        assert.deepEqual(settled.deck?.draw, after.deck?.draw, context);
        assert.deepEqual(settled.deck?.discard, after.deck?.discard, context);
        assert.equal(settled.tide, after.tide + 1, context);
        assert.deepEqual(settled.crew, after.crew, context);
      }
    }
  }
  assert.equal(result.swimmer, swimmer, context);
  assert.equal(result.tide, state.tide, context);
  assert.equal(result.exposure[swimmer], effect.exposure, context);
  const extra =
    result.route.kind === "chain" ||
    result.route.kind === "dive" ||
    result.route.kind === "haul-locker" ||
    result.route.kind === "keep-gear"
      ? result.route.cold
      : 0;
  assert.equal(extra, effect.extra_cold, context);
  if (result.route.kind === "hull") {
    assert.equal(result.route.incoming, incoming, context);
    assert.equal(
      result.route.blocked,
      Math.min(incoming, state.guard),
      context,
    );
  }
  if (
    result.route.kind === "hull" ||
    result.route.kind === "cut" ||
    result.route.kind === "echo-crossing"
  )
    assert.equal(result.route.lost, state.hull - after.hull, context);
  for (const sailor of raft) {
    assert.equal(
      result.exposure[sailor],
      crewMember(after, sailor).cold - crewMember(state, sailor).cold,
      context,
    );
  }
  assert.deepEqual(
    after.crew.map(({ food }, i) => food - crewMember(state, i).food),
    state.crew.map((_, i) => (i === swimmer ? result.ration : 0)),
    context,
  );
  assert.equal(
    after.tide,
    after.phase === "board" ? state.tide + 1 : state.tide,
    context,
  );
  assert.equal(
    after.swimmer,
    after.phase === "board" ? null : swimmer,
    context,
  );
}

export function checkEncounters(call: BendCall) {
  checkChannelMarking(call);
  checkSignatures(call);
  const quietWake = replay(
    456,
    pursuitRulesVersion,
    "locker swim-1 lash-0 float-1 lash-2",
  );
  const fixtures = [
    { name: "wake / silence", state: quietWake, water: "SecondWake" },
    {
      name: "drifting locker",
      state: replay(
        0,
        9,
        "spar swim-0 float-0 line-1 lash-2 hull swim-0 feed-0-0 lash-1 line-2 hull swim-1 feed-0-1 anchor-1 patch-2",
      ),
      water: "DriftingLocker",
    },
    {
      name: "wake / raft bell",
      state: replay(
        456,
        pursuitRulesVersion,
        "locker swim-1 bell-0 float-1 lash-2",
      ),
      water: "SecondWake",
    },
    {
      name: "wake / underwater bell",
      state: replay(
        456,
        pursuitRulesVersion,
        "locker swim-0 bell-0 lash-1 lash-2",
      ),
      water: "SecondWake",
    },
    {
      name: "wake / legacy raft bell",
      state: replay(456, 5, "locker swim-1 bell-0 float-1 lash-2"),
      water: "SecondWake",
    },
    {
      name: "buoy / bare raft",
      state: replay(
        256,
        pursuitRulesVersion,
        "locker swim-1 lash-0 float-1 lash-2",
      ),
      water: "BellBuoy",
    },
    {
      name: "buoy / archived bare raft",
      state: replay(256, 16, "locker swim-1 lash-0 float-1 lash-2"),
      water: "BellBuoy",
    },
    {
      name: "buoy / brace",
      state: replay(
        256,
        pursuitRulesVersion,
        "locker swim-1 mitts-0 float-1 lash-2",
      ),
      water: "BellBuoy",
    },
    {
      name: "buoy / legacy brace",
      state: replay(256, 6, "locker swim-1 mitts-0 float-1 lash-2"),
      water: "BellBuoy",
    },
    {
      name: "buoy / previous chain reward",
      state: replay(256, 11, "locker swim-1 mitts-0 float-1 lash-2"),
      water: "BellBuoy",
    },
  ];
  for (const [name, history] of [
    ["line first", "swim-0 line-0 hook-1 lash-2"],
    ["hook first", "swim-0 hook-1 line-0 lash-2"],
    ["no line", "swim-0 float-0 hook-1 lash-2"],
    ["no hook", "swim-0 line-0 lash-1 lash-2"],
    ["wrong roles", "swim-1 line-0 hook-1 lash-2"],
    ["no tools", "swim-0 float-0 lash-1 lash-2"],
  ])
    fixtures.push({
      name: "raft grip / " + name,
      state: replay(96, pursuitRulesVersion, "spar " + history),
      water: "RaftGrip",
    });
  fixtures.push(
    {
      name: "split seam / archived",
      state: replay(96, 7, "spar swim-0 line-0 hook-1 lash-2"),
      water: "OpenWater",
    },
    {
      name: "raft grip / archived haul",
      state: replay(96, 12, "spar swim-0 float-0 lash-1 lash-2"),
      water: "RaftGrip",
    },
  );
  const undertow = replay(undertowSeed, 18, undertowHistory.join(" "));
  for (const held of [0, 1, 2]) {
    const state = structuredClone(undertow);
    assert.ok(state.swimmer !== null);
    const hand = state.deck?.hands[state.swimmer];
    assert.ok(hand);
    hand.length = held;
    fixtures.push({
      name: `undertow / ${held} held cards`,
      state,
      water: "Undertow",
    });
  }
  const sheltered = replay(undertowSeed, 19, "spar swim-0 rig-0 seam-1 lull-2");
  for (const [index, [name]] of sheltered.events.entries()) {
    const state = { ...sheltered, tide: index + 1 };
    fixtures.push({
      name: `${name} / lookout called a lull`,
      state,
      water: waterAt(state),
    });
  }
  const echo = replay(456, 19, "locker swim-1 bell-0 float-1 lull-2");
  fixtures.push({
    name: "wake / raft bell and lookout",
    state: echo,
    water: "SecondWake",
  });
  for (const version of [13, 14, 15, pursuitRulesVersion])
    fixtures.push({
      name: `towline / version ${version}`,
      state: replay(
        towlineSeed,
        version,
        version >= 16 ? towlineV16History : towlineHistory,
      ),
      water: "OpenWater",
    });
  for (const version of [13, 14, 15, pursuitRulesVersion])
    fixtures.push({
      name: `raft grip / one brace / version ${version}`,
      state: replay(1013904226, version, "canvas swim-1 lash-0 line-1 lash-2"),
      water: "RaftGrip",
    });
  for (const { seed, history, plays } of [unmarked, marked]) {
    for (const version of [9, 10]) {
      const state = history.reduce(play, start(seed, version));
      const beforeBell = plays.slice(0, 2).reduce(play, state);
      const bell = play(beforeBell, "bell-1");
      assert.equal(
        bell.guard - beforeBell.guard,
        call("reef_bell_brace", version === 10),
      );
      fixtures.push({
        name: `landing / ${state.channelMarked ? "marked" : "unmarked"} / raft bell / version ${version}`,
        state: plays.reduce(play, state),
        water: "Landing",
      });
    }
  }
  const approach = unmarked.history.reduce(play, start(unmarked.seed, 17));
  fixtures.push(
    {
      name: "landing / creature with underwater bell",
      state: ["swim-1", "hook-0", "bell-1", "lash-2"].reduce(play, approach),
      water: "Landing",
    },
    {
      name: "landing / creature with no bell",
      state: ["swim-0", "feed-0-2", "lash-1", "lash-2"].reduce(play, approach),
      water: "Landing",
    },
    {
      name: "landing / grip pried loose",
      state: ["swim-0", "feed-0-0", "feed-1-0", "lash-2"].reduce(
        play,
        pried.history.reduce(play, start(pried.seed, 17)),
      ),
      water: "Landing",
    },
  );
  // Exercise each other event and both landing cases at the resource boundaries.
  for (let tide = 1; tide <= quietWake.events.length; tide++) {
    const state = { ...quietWake, tide };
    const water = waterAt(state);
    if (tide < lastWatch(state) && water !== "RaftGrip") {
      for (const closing of [false, true]) {
        const pursued: Voyage = {
          ...state,
          creatureFollowing: true,
          ...(closing ? { creatureClosing: true } : {}),
        };
        fixtures.push({
          name:
            water + (closing ? " / creature closing" : " / creature following"),
          state: pursued,
          water,
        });
      }
    }
    if (water === "OpenWater")
      fixtures.push({ name: "open water / tide " + tide, state, water });
    if (water === "Landing") {
      for (const channelMarked of [false, true])
        fixtures.push({
          name: "landing / " + (channelMarked ? "marked" : "unmarked"),
          state: { ...state, channelMarked },
          water,
        });
    }
  }
  const bellState = play(
    play(start(456, survivalRulesVersion), "locker"),
    "swim-1",
  );
  bellState.creatureFollowing = true;
  bellState.creatureClosing = true;
  const drawn = ["bell-0", "float-1", "lash-2"].reduce(play, bellState);
  assert.equal(drawn.guard, 0, "The pursuit bell adds no brace");
  fixtures.push({
    name: "wake / creature drawn off",
    state: drawn,
    water: "SecondWake",
  });

  const survival = replay(
    456,
    survivalRulesVersion,
    "locker swim-1 lash-0 float-1 lash-2",
  );
  assert.equal(call("final_watch", survivalRulesVersion), lastWatch(survival));
  for (let tide = 1; tide <= lastWatch(survival); tide++) {
    const state = { ...survival, tide };
    fixtures.push({
      name: "survival / watch " + tide,
      state,
      water: waterAt(state),
    });
  }
  fixtures.push({
    name: "survival / true chain",
    state: replay(
      256,
      survivalRulesVersion,
      "locker swim-1 mitts-0 float-1 lash-2",
    ),
    water: "BellBuoy",
  });
  fixtures.push({
    name: "survival / unbraced chain",
    state: replay(
      256,
      survivalRulesVersion,
      "locker swim-1 lash-0 float-1 lash-2",
    ),
    water: "BellBuoy",
  });
  const markedFinal = {
    ...survival,
    tide: lastWatch(survival),
    channelMarked: true,
  };
  fixtures.push({
    name: "survival / marked final",
    state: markedFinal,
    water: "Landing",
  });

  for (const course of courses) {
    const initial = start(456, navigationRulesVersion);
    const chart = play(initial, "locker");
    const board = play(chart, course.id);
    const ready = ["swim-1", "lash-0", "float-1", "lash-2"].reduce(play, board);
    for (const [title] of course.encounters) {
      const tide = ready.events.findIndex(([name]) => name === title) + 1;
      assert.ok(tide > 0);
      const state = { ...ready, tide };
      fixtures.push({ name: "chart / " + title, state, water: "OpenWater" });
    }
  }
  let checked = 0;
  for (const { name, state, water } of fixtures) {
    assert.equal(waterAt(state), water, name);
    for (const id of checkRoutes(call, state, name)) {
      checkResolution(call, state, id, name + " / " + id);
      checked++;
    }
    for (const hull of [0, 1, 2, 5]) {
      for (const guard of [0, 1, 2, 4]) {
        const boundary = structuredClone(state);
        Object.assign(boundary, { hull, guard });
        for (let sailor = 0; sailor < boundary.crew.length; sailor++) {
          for (const cold of [0, 1, 2, 3, 4, 5, 6]) {
            const member = crewMember(boundary, sailor);
            const previous = member.cold;
            member.cold = cold;
            const context = `${name}, hull ${hull}, brace ${guard}, seat ${sailor} at ${cold} cold`;
            for (const id of checkRoutes(call, boundary, context)) {
              checkResolution(call, boundary, id, context + " / " + id);
              checked++;
            }
            member.cold = previous;
          }
        }
      }
    }
  }
  console.log(
    `${checked} tide resolutions across ${fixtures.length} cases agree with Bend on route availability, resources, and the next phase.`,
  );
}

function checkSignatures(call: BendCall) {
  const original = [
    ["rig", "TensionLine"],
    ["seam", "CaulkSeam"],
    ["lull", "CallLull"],
  ] as const;
  const alternate = [
    ["double", "DoubleLash"],
    ["plank", "BringPlank"],
    ["pour", "PourCup"],
  ] as const;
  const cases: {
    version: number;
    roster: CrewRoster;
    actions: readonly (readonly [string, string])[];
  }[] = [
    { version: 18, roster: defaultRoster, actions: original },
    { version: 19, roster: defaultRoster, actions: original },
    {
      version: survivalRulesVersion,
      roster: ["nell", "mara", "ivo"],
      actions: [original[2], original[0], original[1]],
    },
    {
      version: survivalRulesVersion,
      roster: ["signe", "ada", "bram"],
      actions: [alternate[2], alternate[0], alternate[1]],
    },
    {
      version: rosterRulesVersion,
      roster: ["ada", "bram", "signe"],
      actions: alternate,
    },
    {
      version: survivalRulesVersion,
      roster: ["yara", "tomas", "ruth"],
      actions: [
        ["oilskin", "StretchOilskin"],
        ["strain", "TakeStrain"],
        ["stores", "BreakStores"],
      ],
    },
    {
      version: survivalRulesVersion,
      roster: ["farah", "ewan", "leif"],
      actions: [
        ["jettison", "CutDrag"],
        ["reset", "ResetLashings"],
        ["stave", "FitStave"],
      ],
    },
  ];
  let checked = 0;
  for (const { version, roster, actions } of cases) {
    const board = play(start(undertowSeed, version, roster), "spar");
    for (const swimmer of [0, 1, 2]) {
      const cards = play(board, "swim-" + swimmer);
      // Include the exact cost boundaries as well as full hull and room to repair.
      const supplies = [0, 1, 2].flatMap((guard) =>
        [0, 1].flatMap((food) =>
          [1, 2, 4, maxHull].map((hull) => ({ guard, food, hull })),
        ),
      );
      for (const { hull, food, guard } of supplies) {
        for (const [actor, [key, action]] of actions.entries()) {
          const id = key + "-" + actor;
          for (const spent of [false, true]) {
            for (const pending of [false, true]) {
              const state = {
                ...cards,
                hull,
                guard,
                crew: cards.crew.map((sailor, seat) => ({
                  ...sailor,
                  cold: seat,
                  food,
                })),
                acted: pending ? [] : [actor],
                ...(version >= 19
                  ? { signaturesUsed: spent ? [actor] : [] }
                  : {}),
              };
              const context = `signature ${id}, version ${version}, swimmer ${swimmer}, hull ${hull}, brace ${guard}, rations ${food}, pending ${pending}, spent ${spent}`;
              const allowed = call(
                "signature_allowed",
                version >= 19,
                pending,
                spent,
                tag(action),
                swimmer === actor,
                hull < maxHull,
              );
              const canPay = call(
                "signature_resources_allowed",
                tag(action),
                hull,
                guard,
                food,
              );
              const choice = moves(state).find((move) => move.id === id);
              assert.equal(Boolean(choice), allowed && canPay, context);
              if (choice) {
                assert.equal(choice.actor, actor, context);
                const next = play(state, id);
                const effect = call("signature_effect", tag(action));
                record(effect);
                assert.equal(effect.$, "SignatureEffect", context);
                const resources = call("signature_resources", tag(action));
                record(resources);
                assert.equal(resources.$, "SignatureResources", context);
                assert.equal(
                  next.guard,
                  call(
                    "signature_resource",
                    guard,
                    effect.brace,
                    resources.brace_cost,
                  ),
                  context,
                );
                assert.equal(
                  next.hull,
                  call(
                    "signature_resource",
                    call("signature_repair", hull, effect.repair),
                    0,
                    resources.hull_cost,
                  ),
                  context,
                );
                assert.equal(
                  Boolean(next.plays.at(-1)?.swimmerSheltered),
                  effect.shelter,
                  context,
                );
                for (const [seat, sailor] of state.crew.entries()) {
                  const cold = call(
                    "signature_cold",
                    sailor.cold,
                    seat === actor ? effect.cold : 0,
                    seat === swimmer,
                    effect.raft_warmth,
                  );
                  const warmth: unknown =
                    seat === actor
                      ? resources.self_warmth
                      : seat === swimmer
                        ? resources.swimmer_warmth
                        : 0;
                  assert.equal(
                    crewMember(next, seat).cold,
                    call("signature_resource", cold, 0, warmth),
                    context,
                  );
                  assert.equal(
                    crewMember(next, seat).food,
                    call(
                      "signature_resource",
                      sailor.food,
                      seat === swimmer ? resources.swimmer_ration : 0,
                      seat === actor ? resources.ration_cost : 0,
                    ),
                    context,
                  );
                }
                assert.deepEqual(next.acted, [actor], context);
                assert.deepEqual(next.signaturesUsed, [actor], context);
                assert.deepEqual(next.deck, state.deck, context);
                assert.equal(
                  moves(next).some((move) => move.id === id),
                  false,
                  context,
                );
              }
              checked++;
            }
          }
        }
      }
    }
  }
  console.log(
    `${checked} signature decisions agree with Bend on availability, costs, and effects.`,
  );
}

function checkChannelMarking(call: BendCall) {
  const history = [
    "spar",
    "swim-0 glass-0 comb-1 line-2 dive",
    "swim-0 feed-0-0 feed-1-0 anchor-2 hull",
    "swim-0 feed-0-0 patch-1 belt-2 hull",
    "swim-0 block-0 feed-1-0 net-2 dive",
    "swim-0 feed-0-0 patch-1 feed-2-0 hull",
  ];
  const approach = history.join(" ").split(" ").reduce(play, start(20, 17));
  assert.equal(approach.phase, "board");
  assert.equal(approach.tide, 6);
  assert.ok(approach.deck?.hands[1]?.includes("line"));
  let checked = 0;
  for (const tide of [5, 6, 7]) {
    for (const channelMarked of [false, true]) {
      for (const seat of [0, 1, 2]) {
        const state = play(
          { ...approach, tide, channelMarked },
          "swim-" + seat,
        );
        for (const move of moves(state)) {
          const context = `tide ${tide}, swimmer ${seat}, marked ${channelMarked}, ${move.id}`;
          const mark = call(
            "marks_channel",
            tide,
            move.card === "line",
            move.actor === seat,
            channelMarked,
          );
          const after = play(state, move.id);
          assert.equal(after.plays[0]?.markedChannel, mark, context);
          assert.equal(
            move.detail.includes("Mark the safe channel"),
            mark,
            context,
          );
          assert.equal(after.channelMarked, channelMarked || mark, context);
          checked++;
        }
      }
    }
  }
  for (let seed = 0; seed < 8; seed++) {
    const startState = start(seed, navigationRulesVersion);
    const opening = startState.salvage[0];
    assert.ok(opening);
    const chart = play(play(startState, opening.id), "course-open");
    const glass =
      chart.events.findIndex(([name]) => name === "The glass sea") + 1;
    assert.ok(glass > 0 && glass < 6);
    for (const channelMarked of [false, true])
      for (const seat of [0, 1, 2]) {
        const state = play(
          { ...chart, tide: glass, channelMarked },
          "swim-" + seat,
        );
        for (const move of moves(state)) {
          const mark = call(
            "marks_chart_channel",
            glass,
            true,
            move.card === "line",
            move.actor === seat,
            channelMarked,
          );
          const next = play(state, move.id);
          assert.equal(next.plays[0]?.markedChannel, mark);
          assert.equal(next.channelMarked, channelMarked || mark);
          checked++;
        }
      }
  }
  console.log(
    `${checked} card plays agree with Bend on whether the channel is marked.`,
  );
}
