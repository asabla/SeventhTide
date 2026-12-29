import {
  challengeSeed,
  isCrewRoster,
  rulesVersion,
  fourSailorVersion,
  moves,
  type ChallengeId,
  type CrewRoster,
} from "@seventh-tide/rules";
import { courseSeat } from "@seventh-tide/rules/crew";
import { replay, resolveOrder, type Row } from "./authority.ts";
import { isCrewIntent, visibleIntent } from "./crew-signals.ts";
import { TurnConflict, type Order } from "./orders.ts";

function requireOrder(valid: unknown): asserts valid {
  if (!valid)
    throw new TurnConflict(
      "The crew changed. Check the latest watch and choose again.",
    );
}

export function createRoom(
  id: string,
  players: number,
  roster: CrewRoster,
  seed: number,
  challenge?: ChallengeId,
): Row {
  const version = players === 4 ? fourSailorVersion : rulesVersion;
  requireOrder(
    Number.isInteger(players) &&
      players >= 2 &&
      players <= roster.length &&
      isCrewRoster(roster, version),
  );
  return {
    id,
    guests: players - 1,
    seed: String(challengeSeed(challenge, version) ?? seed),
    rules_version: version,
    roster,
    challenge_id: challenge ?? null,
    moves: [],
    revision: 0,
    volunteer_mask: 0,
    offer_revision: 0,
    crew_launched: false,
    joined_mask: 1,
    crew_revision: 0,
    assisted_tides: {},
    crew_signals: {},
    route_recommendations: {},
    rematch_id: null,
    rematch_mode: null,
    departure_mode: null,
    previous_voyage: null,
    helm_seat: 0,
    helm_away: false,
    seat: 0,
  };
}

// Bind the seat to the authenticated connection. Never accept it from a move.
export function reduceRoom(room: Row, seat: number, action: Order): Row {
  requireOrder(Number.isInteger(seat) && seat >= 0 && seat <= room.guests);
  const row = { ...room, seat };
  const bit = 1 << seat;
  if (action === "seat") {
    if (room.joined_mask & bit) return room;
    return {
      ...room,
      joined_mask: room.joined_mask | bit,
      crew_revision: room.crew_revision + 1,
    };
  }
  if (action === "presence") return room;
  if (action === "launch") {
    requireOrder(
      seat === room.helm_seat &&
        !room.crew_launched &&
        room.joined_mask === (1 << (room.guests + 1)) - 1,
    );
    return {
      ...room,
      crew_launched: true,
      crew_revision: room.crew_revision + 1,
    };
  }
  if (typeof action === "object" && action && "character" in action) {
    requireOrder(
      !room.crew_launched &&
        room.departure_mode !== "retry" &&
        room.crew_revision === action.expectedCrewRevision &&
        Number.isInteger(action.seat) &&
        action.seat < room.roster.length &&
        (seat === action.seat ||
          (seat === room.helm_seat && action.seat > room.guests)),
    );
    const roster = room.roster.map((c, i) =>
      i === action.seat ? action.character : c,
    );
    requireOrder(isCrewRoster(roster, room.rules_version));
    return { ...room, roster, crew_revision: room.crew_revision + 1 };
  }
  requireOrder(room.joined_mask & bit);
  requireOrder(room.crew_launched);
  const state = replay(room);
  requireOrder(state.phase !== "lost" && state.phase !== "won");
  if (action === "helm") {
    requireOrder(room.helm_away);
    return {
      ...room,
      helm_seat: seat,
      helm_away: false,
      crew_revision: room.crew_revision + 1,
      route_recommendations: {},
    };
  }
  requireOrder(typeof action === "object" && action !== null);
  if ("signal" in action) {
    const { signal, position = "either", target = null } = action;
    const intent = signal === null ? null : { signal, position, target };
    requireOrder(
      (state.phase === "board" || state.phase === "cards") &&
        action.tide === state.tide &&
        (!action.phase || action.phase === state.phase) &&
        (!intent ||
          (isCrewIntent(intent, room.roster.length) &&
            (intent.target === null || intent.target < state.crew.length) &&
            visibleIntent(
              intent,
              state.phase,
              state.swimmer,
              state.acted,
              seat,
            ))),
    );
    const signals = { ...room.crew_signals };
    if (intent) signals[seat] = intent;
    else delete signals[seat];
    return { ...room, crew_signals: signals };
  }
  requireOrder(
    action.expectedRevision === room.revision &&
      (action.expectedHelmSeat === undefined ||
        action.expectedHelmSeat === room.helm_seat),
  );
  if ("offer" in action) {
    requireOrder(
      state.phase === "board" &&
        action.sailor === seat &&
        typeof action.offer === "boolean",
    );
    return {
      ...room,
      volunteer_mask: action.offer
        ? room.volunteer_mask | bit
        : room.volunteer_mask & ~bit,
      offer_revision: room.offer_revision + 1,
    };
  }
  if ("routeId" in action) {
    requireOrder(
      state.phase === "event" &&
        seat !== courseSeat(state, row.guests + 1, row.helm_seat),
    );
    const flags = { ...room.route_recommendations };
    if (action.routeId === null) delete flags[seat];
    else {
      requireOrder(moves(state).some((m) => m.id === action.routeId));
      flags[seat] = action.routeId;
    }
    return { ...room, route_recommendations: flags };
  }
  const assist = "assistSailor" in action ? action.assistSailor : undefined;
  if ("moveId" in action && state.phase === "board")
    requireOrder(action.expectedOfferRevision === room.offer_revision);
  const next = resolveOrder(
    row,
    state,
    "moveId" in action ? action.moveId : undefined,
    assist,
  );
  requireOrder(next);
  const history = room.moves.concat(next.history);
  return {
    ...room,
    moves: history,
    revision: history.length,
    volunteer_mask: 0,
    assisted_tides:
      assist === undefined
        ? room.assisted_tides
        : { ...room.assisted_tides, [assist]: state.tide },
    ...(state.phase === "event"
      ? { crew_signals: {}, route_recommendations: {} }
      : {}),
  };
}
