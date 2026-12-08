import {
  coldLimit,
  channelWindow,
  currentEvent,
  lockerFind,
  moves,
  play,
  reefPursuit,
  pursuitDamage,
  creatureIn,
  finaleIn,
  isRig,
  responsibilityRulesVersion,
  professionCharacter,
  raftRecovery,
  lastWatch,
  survivalRules,
  seaPursuit,
  secondWake,
  signatureCharacter,
  swimmerExposure,
  underRaft,
  undertowTitle,
  type Move,
  type Voyage,
} from "./voyage.ts";
import { cardInfo, type CardId } from "./hands.ts";

// Public choices at these encounters put the swimmer in direct control.
export function swimmerResponsible(state: Voyage) {
  return (
    (state.rulesVersion ?? 1) >= responsibilityRulesVersion &&
    state.phase === "event" &&
    (Boolean(underRaft(state)) ||
      Boolean(lockerFind(state)) ||
      currentEvent(state)[0] === undertowTitle)
  );
}
export function courseSeat(state: Voyage, players: number, helm = 0) {
  return swimmerResponsible(state) &&
    state.swimmer !== null &&
    state.swimmer < players
    ? state.swimmer
    : helm;
}

export function seatMoves(
  state: Voyage,
  seat: number,
  players: number,
  volunteers: readonly number[] = [],
  helm = 0,
) {
  const available = moves(state);
  if (state.phase === "cards" || state.phase === "recover")
    return available.filter(({ actor }) => actor === seat);
  if (seat !== courseSeat(state, players, helm)) return [];
  if (state.phase !== "board" || !volunteers.length) return available;
  return available.filter(({ id }) => {
    const sailor = Number(id.slice(5));
    return sailor >= players || volunteers.includes(sailor);
  });
}

export function channelScouts(state: Voyage) {
  if (!channelWindow(state) || state.channelMarked !== false) return [];
  return state.crew.flatMap((_, i) =>
    state.deck?.hands[i]?.includes("line") ? [i] : [],
  );
}

function humansPlayed(state: Voyage, players: number) {
  return state.crew.slice(0, players).every((_, i) => state.acted.includes(i));
}

export function assistSeats(
  state: Voyage,
  seat: number,
  players: number,
  helm = 0,
) {
  if (seat !== helm) return [];
  if (state.phase === "event") {
    const responsible = courseSeat(state, players, helm);
    return responsible === helm ? [] : [responsible];
  }
  if (state.phase === "recover")
    return state.swimmer !== null && state.swimmer !== helm
      ? [state.swimmer]
      : [];
  if (state.phase !== "cards") return [];
  const ready = humansPlayed(state, players);
  return state.crew.flatMap((_, i) =>
    i !== helm && (i < players || ready) && !state.acted.includes(i) ? [i] : [],
  );
}

function equipmentValue(state: Voyage, card: CardId) {
  const { water, raft } = cardInfo(card);
  const value = (effect: typeof water) =>
    (effect.brace ?? 0) * 2 +
    (effect.hull ?? 0) * (state.hull < 4 ? 5 : 2) +
    (effect.food ?? 0) * 3 +
    (effect.swimmerFood ?? 0) * 3 -
    ((effect.cold ?? 0) +
      (effect.swimmerCold ?? 0) +
      2 * (effect.raftCold ?? 0) +
      (effect.targetCold ?? 0)) *
      3;
  const channel = card === "line" && !state.channelMarked ? 6 : 0;
  return (value(water) + value(raft)) / 2 + channel;
}

export function recoveryGain(state: Voyage, move: Move) {
  if (state.phase !== "recover" || state.swimmer === null) return 0;
  const id = move.id.slice(4);
  if (move.id.startsWith("rig-") && isRig(id)) {
    const remaining = lastWatch(state) - state.tide;
    const stock = state.crew.reduce((total, p) => total + p.food, 0);
    const chills = state.crew.reduce((total, p) => total + p.cold, 0);
    const value =
      id === "ribs"
        ? 1.2 +
          (5 - state.hull) * 0.65 +
          Number(state.course === "course-wreck") * 0.3
        : id === "screen"
          ? 1.25 + chills * 0.15
          : 1.2 + Math.max(0, 5 - stock) * 0.45;
    return remaining * value - 3;
  }
  if (!move.card) return 0;
  if (state.tideResult?.route.kind === "cut-gear") {
    const remainingTides = lastWatch(state) - state.tide;
    return (
      -3 -
      remainingTides * 2 -
      Math.max(0, equipmentValue(state, move.card)) / 2
    );
  }
  const find = lockerFind(state);
  if (!find) return 0;
  const hand = state.deck?.hands[state.swimmer] ?? [];
  const duplicate =
    Number(hand.includes(find.id)) -
    Number(hand.filter((card) => card === move.card).length > 1);
  return (
    equipmentValue(state, find.id) -
    equipmentValue(state, move.card) -
    3 * duplicate
  );
}

function conditionScore(
  state: Voyage,
  exposure: boolean,
  compareRescues = false,
) {
  if (state.phase === "won" && !compareRescues) return 1_000;
  if (state.phase === "lost") return -1_000;
  const exposureCost = swimmerExposure(
    state,
    secondWake(state) === "drawn-off",
  );
  const pursuit = seaPursuit(state);
  const creature = creatureIn(state);
  const pressure = pursuitDamage(state);
  const threat = creature
    ? pursuit === "closing"
      ? state.phase === "board"
        ? 5
        : pressure.hull * 7 + pressure.ration * 4 + pressure.cold * 5 + 2
      : pursuit === "following"
        ? state.phase !== "board" && state.guard < creature.brace
          ? 3
          : 2
        : 0
    : pursuit === "closing" && state.guard === 0
      ? 5
      : pursuit === "following" || pursuit === "closing"
        ? 2
        : 0;
  return (
    (state.phase === "won" ? 1_000 : 0) +
    state.hull * 7 +
    (state.hull === 0 ? -35 : 0) +
    (state.channelMarked ? 7 : 0) +
    (state.finalePrepared ? 5 : 0) -
    threat +
    state.crew.reduce((score, sailor, i) => {
      const cold = exposure
        ? Math.max(
            0,
            sailor.cold +
              (i === state.swimmer ? exposureCost : -raftRecovery(state)),
          )
        : sailor.cold;
      return (
        score +
        Math.min(3, sailor.food) * 4 -
        cold * cold -
        Math.max(0, cold - coldLimit + 1) * 14
      );
    }, 0)
  );
}

function routeScore(event: Voyage) {
  const compareRescues =
    reefPursuit(event) !== undefined || Boolean(finaleIn(event));
  return Math.max(
    ...moves(event).map(({ id }) => {
      const next = play(event, id);
      return (
        conditionScore(next, false, compareRescues) +
        (next.phase === "recover"
          ? Math.max(...moves(next).map((move) => recoveryGain(next, move)))
          : 0)
      );
    }),
  );
}

export function botMove(state: Voyage, sailor: number): Move | undefined {
  if (
    state.phase === "event" &&
    swimmerResponsible(state) &&
    sailor === state.swimmer
  ) {
    return moves(state)
      .map((move) => {
        const next = play(state, move.id);
        const gain =
          next.phase === "recover"
            ? Math.max(...moves(next).map((item) => recoveryGain(next, item)))
            : 0;
        return { move, score: conditionScore(next, false, true) + gain };
      })
      .toSorted((a, b) => b.score - a.score)[0]?.move;
  }
  if (state.phase === "recover")
    return seatMoves(state, sailor, state.crew.length).toSorted(
      (left, right) =>
        recoveryGain(state, right) - recoveryGain(state, left) ||
        Number(Boolean(left.card)) - Number(Boolean(right.card)),
    )[0];
  if (state.phase !== "cards") return undefined;
  const grip = underRaft(state);
  const [event, , , damage] = currentEvent(state);
  const pursuit = seaPursuit(state);
  const checkLastPlay =
    survivalRules(state) ||
    grip ||
    event === undertowTitle ||
    reefPursuit(state) === "following" ||
    pursuit === "following" ||
    pursuit === "closing";
  const incoming = grip ? 0 : damage;
  let best: Move | undefined;
  let bestScore = -Infinity;
  for (const move of seatMoves(state, sailor, state.crew.length)) {
    const next = play(state, move.id);
    // Keep a signature for a later tide when an ordinary play suffices.
    const spent = signatureCharacter(move.id)
      ? lastWatch(state) - state.tide
      : professionCharacter(move.id)
        ? (lastWatch(state) - state.tide) * 0.55
        : 0;
    const benefit =
      next.phase === "event"
        ? routeScore(next)
        : checkLastPlay && next.acted.length === next.crew.length - 1
          ? Math.max(...moves(next).map(({ id }) => routeScore(play(next, id))))
          : conditionScore(next, true) + Math.min(incoming, next.guard) * 4;
    const retainedValue =
      move.retain && move.card
        ? Math.min(3, (lastWatch(state) - state.tide) * 0.5) +
          (move.card === "line" && !state.channelMarked && state.tide < 6
            ? 2
            : 0)
        : 0;
    const score = benefit - spent + retainedValue;
    if (score > bestScore) {
      best = move;
      bestScore = score;
    }
  }
  return best;
}

// A tentative intent summarizes a bot's current legal choice. It is never a
// reservation, and the actual bot turn is recalculated after the human plays.
export function botIntent(
  state: Voyage,
  seat: number,
): "repair" | "guard" | "warm" | null {
  if (state.phase !== "cards" || state.acted.includes(seat)) return null;
  const move = botMove(state, seat);
  if (!move) return null;
  const next = play(state, move.id);
  if (next.hull > state.hull) return "repair";
  if (next.crew.some((s, i) => s.cold < (state.crew[i]?.cold ?? 0)))
    return "warm";
  if (next.guard > state.guard) return "guard";
  return null;
}
export function finishBotTurns(state: Voyage, players: number) {
  const history: string[] = [];
  if (
    state.phase === "recover" &&
    state.swimmer !== null &&
    state.swimmer >= players
  ) {
    const move = botMove(state, state.swimmer);
    if (!move) throw new Error("The bot swimmer has no recovery move.");
    return { state: play(state, move.id), history: [move.id] };
  }
  if (state.phase === "cards" && humansPlayed(state, players)) {
    for (let sailor = players; sailor < state.crew.length; sailor++) {
      if (state.acted.includes(sailor)) continue;
      const move = botMove(state, sailor);
      if (!move)
        throw new Error(
          `Tide ${state.tide}: bot seat ${sailor + 1} has no legal move.`,
        );
      state = play(state, move.id);
      history.push(move.id);
    }
  }
  return { state, history };
}

export function playWithBots(state: Voyage, moveId: string, players: number) {
  const result = finishBotTurns(play(state, moveId), players);
  return { state: result.state, history: [moveId, ...result.history] };
}

export interface BotPlan {
  goal: "repair" | "guard" | "warm" | "counter" | "supply" | "hold" | "adapt";
  target: number | null;
  risk: "cold" | "hull" | "both" | null;
}

/** A coarse, tentative reading, never an exact move or a hidden card. */
export function botPlan(state: Voyage, seat: number): BotPlan | null {
  if (state.phase !== "cards" || state.acted.includes(seat)) return null;
  const move = botMove(state, seat);
  if (!move) return null;
  const next = play(state, move.id);
  const warmed = next.crew.flatMap((sailor, i) =>
    sailor.cold < (state.crew[i]?.cold ?? 0) ? [i] : [],
  );
  const committed = next.plays.at(-1);
  const goal =
    next.hull > state.hull
      ? "repair"
      : warmed.length
        ? "warm"
        : committed?.luredCreature || committed?.markedChannel
          ? "counter"
          : next.guard > state.guard
            ? "guard"
            : next.crew.some(
                  (sailor, i) => sailor.food > (state.crew[i]?.food ?? 0),
                )
              ? "supply"
              : "hold";
  return {
    goal,
    target: goal === "warm" && warmed.length === 1 ? (warmed[0] ?? null) : null,
    risk: planRisk(
      next.hull < state.hull,
      next.crew.some((sailor, i) => sailor.cold > (state.crew[i]?.cold ?? 0)),
    ),
  };
}

function planRisk(hull: boolean, cold: boolean): BotPlan["risk"] {
  return hull ? (cold ? "both" : "hull") : cold ? "cold" : null;
}

export interface BotRoles {
  water: BotPlan | null;
  raft: BotPlan | null;
}
export function botRolePlans(state: Voyage, seat: number): BotRoles | null {
  if (state.phase !== "board") return null;
  const choices = moves(state).map((move) => ({
    swimmer: Number(move.id.slice(5)),
    plan: botPlan(play(state, move.id), seat),
  }));
  const water = choices.find(({ swimmer }) => swimmer === seat)?.plan ?? null;
  const rafts = choices
    .filter(({ swimmer }) => swimmer !== seat)
    .map(({ plan }) => plan);
  const first = rafts[0];
  const risk = planRisk(
    rafts.some((plan) => plan?.risk === "hull" || plan?.risk === "both"),
    rafts.some((plan) => plan?.risk === "cold" || plan?.risk === "both"),
  );
  const raft =
    first && rafts.every((plan) => plan?.goal === first.goal)
      ? {
          goal: first.goal,
          target: rafts.every((plan) => plan?.target === first.target)
            ? first.target
            : null,
          risk,
        }
      : {
          goal: "adapt" as const,
          target: null,
          risk,
        };
  return { water, raft };
}
