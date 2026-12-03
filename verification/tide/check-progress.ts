import { sail, profiles } from "../voyage/sail.ts";
import assert from "node:assert/strict";
import {
  assistSeats,
  courseSeat,
  swimmerResponsible,
  botMove,
  finishBotTurns,
  seatMoves,
} from "../../packages/rules/crew.ts";
import {
  moves,
  play,
  rulesVersion,
  navigationRulesVersion,
  courses,
  lastWatch,
  start,
  undertowTitle,
  type Move,
  type Voyage,
} from "../../packages/rules/voyage.ts";
import { record, tag, type BendCall } from "./reference.ts";

// Real histories reach the start of tide seven in every supported rules version.
const replays = [
  {
    versions: [1],
    seed: 0,
    history: [
      "spar",
      "swim-0 float-0 lash-1 haul-2 dive",
      "swim-0 feed-0-0 haul-1 lash-2 dive",
      "swim-0 feed-0-0 haul-1 lash-2 dive",
      "swim-0 feed-0-0 haul-1 lash-2 hull",
      "swim-0 feed-0-0 lash-1 lash-2 dive",
      "swim-0 feed-0-0 haul-1 haul-2 dive",
    ],
  },
  {
    versions: [2, 3],
    seed: 0,
    history: [
      "spar",
      "swim-0 float-0 line-1 hook-2 hull",
      "swim-0 feed-0-0 hook-1 patch-2 hull",
      "swim-0 feed-0-0 hook-1 patch-2 hull",
      "swim-0 feed-0-0 line-1 hook-2 hull",
      "swim-0 feed-0-0 patch-1 hook-2 hull",
      "swim-0 feed-0-0 hook-1 line-2 dive",
    ],
  },
  {
    versions: [4],
    seed: 0,
    history: [
      "spar",
      "swim-0 belt-0 line-1 wrap-2-1 dive",
      "swim-0 feed-0-0 patch-1 hook-2 hull",
      "swim-0 feed-0-0 anchor-1 line-2 hull",
      "swim-0 feed-0-0 patch-1 hook-2 hull",
      "swim-0 feed-0-0 line-1 net-2 dive",
      "swim-0 feed-0-0 line-1 lash-2 dive",
    ],
  },
  {
    versions: [5, 6],
    seed: 1,
    history: [
      "spar",
      "swim-0 float-0 bell-1 patch-2 hull",
      "swim-0 feed-0-0 line-1 patch-2 dive",
      "swim-0 feed-0-0 hatch-1 comb-2 hull",
      "swim-0 feed-0-0 hook-1 feed-2-0 hull",
      "swim-0 feed-0-0 patch-1 glass-2 hull",
      "swim-0 feed-0-0 mitts-1 lash-2 hull",
    ],
  },
  {
    versions: [7, 8],
    seed: 1,
    history: [
      "spar",
      "swim-0 float-0 bell-1 patch-2 hull",
      "swim-0 feed-0-0 line-1 patch-2 hull",
      "swim-0 feed-0-0 hatch-1 comb-2 hull",
      "swim-0 feed-0-0 hook-1 feed-2-1 hull",
      "swim-0 feed-0-0 patch-1 glass-2 hull",
      "swim-0 feed-0-0 mitts-1 lash-2 hull",
    ],
  },
  {
    versions: [9, 10, 11, 12, 13, 14, 15, 16, 17],
    seed: 0,
    history: [
      "spar",
      "swim-0 float-0 line-1 lash-2 hull",
      "swim-0 feed-0-0 lash-1 line-2 hull",
      "swim-1 feed-0-1 anchor-1 patch-2 haul-locker stow-patch",
      "swim-0 lantern-0 feed-1-0 lash-2 dive",
      "swim-2 feed-0-2 line-1 float-2 dive",
      "swim-0 feed-0-0 bell-1 feed-2-1 hull",
    ],
  },
  {
    versions: [18, 19, 20, 21, 22],
    seed: 1126909542,
    history: [
      "locker",
      "swim-0 lash-2 cask-1 feed-0-1 hull",
      "swim-1 hook-0 feed-2-0 feed-1-2 dive",
      "swim-2 lash-0 feed-1-1 float-2 haul-locker stow-net",
      "swim-2 feed-2-2 feed-0-2 patch-1 dive",
      "swim-1 feed-1-2 bell-2 lash-0 hull",
      "swim-0 feed-2-1 mitts-0 feed-1-2 cut-gear sever-wrap",
    ],
  },
  {
    versions: [23],
    seed: 0,
    history: [
      "spar",
      "swim-0 lantern-0 line-1 line-2 chain",
      "swim-1 feed-0-0 patch-1 lull-2 dive",
      "swim-0 feed-0-1 glass-1 patch-2 haul-locker stow-hook",
      "swim-2 feed-0-0 hook-1 iron-2 keep-gear",
      "swim-0 anchor-0 block-1 net-2 dive",
      "swim-1 feed-0-0 float-1 hook-2 dive",
      "swim-0 cask-0 seam-1 hatch-2 hull",
    ],
  },
];

const seats = [0, 1, 2];
const playOrders = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];
const laterTides = (state: Voyage) => lastWatch(state) - state.tide;

function stageOf(state: Voyage) {
  switch (state.phase) {
    case "salvage":
      return tag(
        (state.rulesVersion ?? 1) >= navigationRulesVersion
          ? "ChartSalvage"
          : "Salvage",
      );
    case "chart":
      return tag("Chart");
    case "board":
      return tag("Boarding");
    case "cards": {
      const stages = ["ThreePlays", "TwoPlays", "OnePlay"] as const;
      const stage = stages[state.acted.length];
      assert.ok(stage);
      assert.equal(new Set(state.acted).size, state.acted.length);
      assert.ok(state.swimmer !== null);
      return tag(stage);
    }
    case "event":
      assert.deepEqual(
        state.acted.toSorted((a, b) => a - b),
        seats,
      );
      assert.ok(state.swimmer !== null);
      return tag(
        state.events[state.tide - 1]?.[0] === undertowTitle
          ? "UndertowResolution"
          : "Resolution",
      );
    case "recover":
      assert.ok(state.swimmer !== null);
      return tag(
        state.tideResult?.route.kind === "cut-gear" ? "Sacrifice" : "Recovery",
      );
    default:
      throw new Error("The voyage already ended.");
  }
}

function ids(choices: Move[]) {
  return choices.map(({ id }) => id);
}

function checkBoardingSeats(
  state: Voyage,
  players: number,
  helm: number,
  context: string,
) {
  const humans = seats.slice(0, players);
  const bots = seats.slice(players);
  for (let mask = 0; mask < 2 ** players; mask++) {
    const volunteers = humans.filter((seat) => (mask & (1 << seat)) !== 0);
    const candidates = volunteers.length ? [...volunteers, ...bots] : seats;
    assert.deepEqual(
      ids(seatMoves(state, helm, players, volunteers, helm)),
      candidates.map((sailor) => "swim-" + sailor),
      context,
    );
    for (const guest of humans.filter((seat) => seat !== helm)) {
      assert.deepEqual(
        seatMoves(state, guest, players, volunteers, helm),
        [],
        context,
      );
    }
  }
}

function checkFallback(
  call: BendCall,
  state: Voyage,
  legal: Move[],
  context: string,
) {
  const fallback = call("fallback", stageOf(state));
  const waiting = seats.filter((sailor) => !state.acted.includes(sailor));
  switch (state.phase) {
    case "salvage":
      assert.deepEqual(fallback, tag("TakeSalvage"), context);
      assert.ok(
        legal.some(({ id }) => state.salvage.some((item) => item.id === id)),
        context,
      );
      break;
    case "chart":
      assert.deepEqual(fallback, tag("SetCourse"), context);
      assert.deepEqual(
        ids(legal),
        courses.map(({ id }) => id),
        context,
      );
      break;
    case "board":
      assert.deepEqual(fallback, tag("TakeLine"), context);
      break;
    case "cards":
      assert.deepEqual(fallback, tag("CrewAction"), context);
      for (const sailor of waiting) {
        const basic = sailor === state.swimmer ? "float-" : "lash-";
        assert.ok(
          legal.some(
            ({ id, actor }) => actor === sailor && id === basic + sailor,
          ),
          context,
        );
      }
      break;
    case "event": {
      const undertow = state.events[state.tide - 1]?.[0] === undertowTitle;
      assert.deepEqual(
        fallback,
        tag(undertow ? "KeepGear" : "TakeHull"),
        context,
      );
      assert.ok(
        legal.some(({ id }) => id === (undertow ? "keep-gear" : "hull")),
        context,
      );
      break;
    }
    case "recover":
      if (state.tideResult?.route.kind === "cut-gear") {
        assert.deepEqual(fallback, tag("CutOneCard"), context);
        assert.ok(
          legal.every(({ card, actor }) => card && actor === state.swimmer),
          context,
        );
      } else {
        assert.deepEqual(fallback, tag("KeepHand"), context);
        assert.ok(
          legal.some(({ id }) => id === "keep-hand"),
          context,
        );
      }
      break;
  }
  for (const players of [1, 2, 3]) {
    for (const helm of seats.slice(0, players)) {
      if (state.phase === "board") {
        checkBoardingSeats(state, players, helm, context);
      } else if (state.phase === "cards") {
        checkCrewSeats(call, state, legal, waiting, players, helm, context);
      } else if (state.phase === "recover") {
        checkRecoverySeats(call, state, legal, players, helm, context);
      } else if (state.phase === "event") {
        const delegated = call(
          "delegated_course",
          swimmerResponsible(state),
          state.swimmer !== null && state.swimmer < players,
        );
        assert.equal(
          courseSeat(state, players, helm),
          delegated ? state.swimmer : helm,
          context,
        );
        const cover: number[] = [];
        for (const seat of seats.slice(0, players)) {
          const access = call(
            "course_access",
            delegated,
            seat === state.swimmer,
            tag(seat === helm ? "HelmSeat" : "CrewSeat"),
          );
          record(access);
          assert.deepEqual(
            seatMoves(state, seat, players, [], helm),
            access.direct ? legal : [],
            context,
          );
          if (access.cover) {
            cover.push(seat);
            assert.ok(
              legal.some((move) => move.id === botMove(state, seat)?.id),
              context,
            );
          }
        }
        assert.deepEqual(
          assistSeats(state, helm, players, helm),
          cover,
          context,
        );
      } else {
        for (const seat of seats.slice(0, players)) {
          const steers = call(
            "can_steer",
            tag(seat === helm ? "HelmSeat" : "CrewSeat"),
          );
          assert.deepEqual(
            seatMoves(state, seat, players, [], helm),
            steers ? legal : [],
            context,
          );
        }
      }
    }
  }
}

function checkRecoverySeats(
  call: BendCall,
  state: Voyage,
  legal: Move[],
  players: number,
  helm: number,
  context: string,
) {
  const cover: number[] = [];
  let automatic = false;
  for (const seat of seats) {
    const role =
      seat === helm ? "HelmSeat" : seat < players ? "CrewSeat" : "BotSeat";
    const access = call("crew_access", seat === state.swimmer, tag(role), true);
    record(access);
    if (access.cover) cover.push(seat);
    if (access.automatic) automatic = true;
    if (seat < players)
      assert.deepEqual(
        seatMoves(state, seat, players, [], helm),
        access.direct ? legal : [],
        context,
      );
  }
  assert.deepEqual(assistSeats(state, helm, players, helm), cover, context);
  const result = finishBotTurns(state, players);
  assert.equal(result.history.length, Number(automatic), context);
  assert.deepEqual(result.state, result.history.reduce(play, state), context);
}

function equipmentDecisionsAhead(state: Voyage) {
  const next = state.phase === "recover" ? state.tide : state.tide - 1;
  return state.events
    .slice(next)
    .filter(
      ([name]) => name === "The drifting locker" || name === undertowTitle,
    ).length;
}

function checkCrewSeats(
  call: BendCall,
  state: Voyage,
  legal: Move[],
  waiting: number[],
  players: number,
  helm: number,
  context: string,
) {
  const ready = waiting.every((sailor) => sailor >= players);
  const cover: number[] = [];
  const automatic: number[] = [];
  let humanCanPlay = false;
  for (const sailor of seats) {
    const role =
      sailor === helm ? "HelmSeat" : sailor < players ? "CrewSeat" : "BotSeat";
    const access = call(
      "crew_access",
      waiting.includes(sailor),
      tag(role),
      ready,
    );
    record(access);
    const choices = seatMoves(state, sailor, players, [], helm);
    assert.deepEqual(
      choices,
      legal.filter(({ actor }) => actor === sailor),
      context,
    );
    if (role !== "BotSeat") {
      assert.equal(choices.length > 0, access.direct, context);
      humanCanPlay ||= choices.length > 0;
    }
    if (sailor !== helm)
      assert.deepEqual(assistSeats(state, sailor, players, helm), [], context);
    if (access.cover === true) cover.push(sailor);
    if (access.automatic === true) automatic.push(sailor);
  }
  assert.deepEqual(assistSeats(state, helm, players, helm), cover, context);
  for (const sailor of cover) {
    const choice = botMove(state, sailor);
    assert.ok(choice && choice.actor === sailor, context);
    assert.ok(
      legal.some(({ id }) => id === choice.id),
      context,
    );
  }

  const botTurns = finishBotTurns(state, players);
  assert.ok(humanCanPlay || botTurns.history.length > 0, context);
  assert.equal(botTurns.history.length, automatic.length, context);
  let checked = state;
  for (const [i, id] of botTurns.history.entries()) {
    const move = moves(checked).find((choice) => choice.id === id);
    assert.ok(move && move.actor === automatic[i], context);
    checked = checkEdge(call, checked, move, context + " / bot " + id);
  }
  assert.deepEqual(botTurns.state, checked, context);
}

function checkEdge(
  call: BendCall,
  before: Voyage,
  move: Move,
  context: string,
) {
  const after = play(before, move.id);
  const stage = stageOf(before);
  const later = laterTides(before);
  const verdict =
    after.phase === "lost"
      ? tag("VoyageLost")
      : after.phase === "won"
        ? tag("VoyageRescued")
        : tag("VoyageAdrift");
  const encounter =
    before.phase === "event" ? before.events[before.tide - 1]?.[0] : undefined;
  const lockerDecision = encounter === "The drifting locker";
  const undertowDecision = encounter === undertowTitle;
  const lastUndertowPlay =
    before.phase === "cards" &&
    before.acted.length === 2 &&
    before.events[before.tide - 1]?.[0] === undertowTitle;
  const next = lockerDecision
    ? call("locker_advance", later, verdict, move.id === "haul-locker")
    : undertowDecision
      ? call("undertow_advance", later, verdict, move.id === "cut-gear")
      : lastUndertowPlay
        ? call("last_play", later, true)
        : call("advance", stage, later, verdict);
  const reserved = equipmentDecisionsAhead(before);
  const equipmentDecision = lockerDecision || undertowDecision;
  const remainingReserve = reserved - Number(equipmentDecision);
  const budget = call("voyage_remaining", stage, later, reserved);
  assert.ok(typeof budget === "number", context);
  assert.ok(
    budget >= 1 &&
      budget <=
        1 +
          lastWatch(before) * 5 +
          2 +
          Number((before.rulesVersion ?? 1) >= navigationRulesVersion),
    context,
  );
  const remaining = call("budget_after", next);
  assert.ok(typeof remaining === "number", context);
  assert.equal(
    remaining + remainingReserve,
    budget - (equipmentDecision && after.phase !== "recover" ? 2 : 1),
    context,
  );
  if (after.phase === "won" || after.phase === "lost") {
    assert.equal(before.phase, "event", context);
    assert.equal(after.tide, before.tide, context);
    assert.deepEqual(next, { $: "Stop", unused: remaining }, context);
    assert.deepEqual(moves(after), [], context);
  } else {
    assert.equal(equipmentDecisionsAhead(after), remainingReserve, context);
    assert.deepEqual(
      next,
      { $: "Continue", stage: stageOf(after), later: laterTides(after) },
      context,
    );
  }
  if (before.phase === "cards") {
    assert.ok(
      move.actor !== undefined && !before.acted.includes(move.actor),
      context,
    );
    assert.deepEqual(after.acted, [...before.acted, move.actor], context);
    assert.equal(after.swimmer, before.swimmer, context);
  }
  if (before.phase === "board") {
    assert.equal(after.swimmer, Number(move.id.slice(5)), context);
    assert.deepEqual(after.acted, [], context);
  }
  return after;
}

export function checkProgress(call: BendCall) {
  assert.deepEqual(
    replays.flatMap(({ versions }) => versions),
    Array.from({ length: navigationRulesVersion - 1 }, (_, index) => index + 1),
  );

  let edges = 0;
  function checkState(state: Voyage, version: number) {
    const context = `rules ${version}, tide ${state.tide}, ${state.phase}, swimmer ${state.swimmer}, acted [${state.acted.join(",")}]`;
    const legal = moves(state);
    assert.ok(legal.length > 0, context);
    checkFallback(call, state, legal, context);
    for (const move of legal) {
      const after = checkEdge(call, state, move, context + " / " + move.id);
      edges++;
      if (after.phase === "recover") checkState(after, version);
    }
  }

  for (const { versions, seed, history } of replays) {
    for (const version of versions) {
      const startState = start(seed, version);
      checkState(startState, version);
      let checkpoint = startState;
      for (const [index, line] of history.entries()) {
        checkpoint = line.split(" ").reduce(play, checkpoint);
        assert.equal(checkpoint.phase, "board");
        assert.equal(checkpoint.tide, index + 1);
        checkState(checkpoint, version);
        for (const swimmer of seats) {
          for (const order of playOrders) {
            let state = play(checkpoint, "swim-" + swimmer);
            for (const sailor of order) {
              checkState(state, version);
              const choice = botMove(state, sailor);
              assert.ok(choice && choice.actor === sailor);
              state = play(state, choice.id);
            }
            checkState(state, version);
          }
        }
      }
      assert.equal(checkpoint.tide, lastWatch(checkpoint));
    }
  }
  // Each chart course has a real deterministic full replay. Verify the
  // introduced public phase, its seat permissions and every subsequent edge.
  for (
    let version = navigationRulesVersion;
    version <= rulesVersion;
    version++
  ) {
    for (const course of courses) {
      let seed = 0;
      let voyage = sail(seed, profiles[0], "cautious", {
        version,
        course: course.id,
      });
      while (voyage.state.phase !== "won" && seed < 32) {
        voyage = sail(++seed, profiles[0], "cautious", {
          version,
          course: course.id,
        });
      }
      assert.equal(voyage.state.phase, "won", course.id);
      let state = start(seed, version);
      for (const id of voyage.history) {
        checkState(state, version);
        state = play(state, id);
      }
      assert.deepEqual(state, voyage.state);
    }
  }
  console.log(
    `${edges} legal moves agree with Bend on progress across all rules versions, tides, swimmers, and crew turn orders.`,
  );
}
