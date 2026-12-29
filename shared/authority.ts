import { type RetryMode } from "./voyage-retry.ts";
import {
  bellBuoy,
  type CrewRoster,
  currentEvent,
  encounterNarrative,
  handPreview,
  play,
  previewRoutes,
  watchForecast,
  encounterRequirements,
  actionAvailability,
  previewWatchActions,
  previewActions,
  secondWake,
  reefPursuit,
  seaPursuit,
  underRaft,
  lockerFind,
  type ChallengeId,
  start,
  responsibilityRulesVersion,
  lastWatch,
  type Voyage,
} from "@seventh-tide/rules";
import {
  assistSeats,
  botIntent,
  botPlan,
  botRolePlans,
  courseSeat,
  botMove,
  channelScouts,
  playWithBots,
  seatMoves,
} from "@seventh-tide/rules/crew";
import {
  readCrewIntent,
  visibleIntent,
  type CrewIntent,
  type CrewSignal,
} from "./crew-signals.ts";
export interface Row {
  id: string;
  seed: string; // PostgreSQL bigint
  rules_version: number;
  roster: CrewRoster;
  challenge_id: ChallengeId | null;
  moves: string[];
  revision: number;
  volunteer_mask: number;
  offer_revision: number;
  crew_launched: boolean;
  joined_mask: number;
  crew_revision: number;
  assisted_tides: Record<number, number>;
  crew_signals: Partial<Record<number, CrewSignal | CrewIntent>>;
  route_recommendations: Partial<Record<number, string>>;
  rematch_id: string | null;
  rematch_mode: RetryMode | null;
  departure_mode: RetryMode | null;
  previous_voyage: string | null;
  helm_seat: number;
  helm_away: boolean;
  guests: number;
  seat: number;
}

export function replay(row: Row) {
  return row.moves.reduce(
    play,
    start(Number(row.seed), row.rules_version, row.roster),
  );
}

function volunteered(row: Row, sailor: number) {
  return (row.volunteer_mask & (1 << sailor)) !== 0;
}

function crewChoices(row: Row, state: Voyage) {
  if (!row.crew_launched) return [];
  const volunteers = state.crew.flatMap((_, i) =>
    volunteered(row, i) ? [i] : [],
  );
  return seatMoves(state, row.seat, row.guests + 1, volunteers, row.helm_seat);
}

export function projectSeat(row: Row, state: Voyage, invites: string[] = []) {
  const event = currentEvent(state);
  const narrative = encounterNarrative(state);
  const routes = previewRoutes(state);
  const choices = crewChoices(row, state);
  const intentions = state.crew.map((_, i) =>
    visibleIntent(
      readCrewIntent(row.crew_signals[i], state.crew.length),
      state.phase,
      state.swimmer,
      state.acted,
      i,
    ),
  );
  return {
    id: row.id,
    revision: row.revision,
    rulesVersion: row.rules_version,
    roster: state.roster,
    challengeId: row.challenge_id ?? undefined,
    crewLaunched: row.crew_launched,
    joinedSeats: Array.from({ length: row.guests + 1 }, (_, i) => i).filter(
      (i) => (row.joined_mask & (1 << i)) !== 0,
    ),
    crewRevision: row.crew_revision,
    rematchId: row.rematch_id,
    rematchMode: row.rematch_mode,
    departureMode: row.departure_mode,
    sameCrew: row.previous_voyage !== null,
    helmSeat: row.helm_seat,
    courseSeat: courseSeat(state, row.guests + 1, row.helm_seat),
    helmAway:
      row.crew_launched &&
      row.guests > 0 &&
      row.helm_away &&
      state.phase !== "won" &&
      state.phase !== "lost",
    intentions,
    botPlans: state.crew.map((_, i) =>
      i > row.guests ? botPlan(state, i) : null,
    ),
    botRoles: state.crew.map((_, i) =>
      i > row.guests ? botRolePlans(state, i) : null,
    ),
    signals: state.crew.map((_, i) => {
      if (i > row.guests && row.rules_version >= responsibilityRulesVersion)
        return botIntent(state, i);
      return intentions[i]?.signal ?? null;
    }),
    routeRecommendations: state.crew.map((_, seat) =>
      row.crew_launched &&
      state.phase === "event" &&
      seat !== courseSeat(state, row.guests + 1, row.helm_seat) &&
      seat <= row.guests
        ? (row.route_recommendations[seat] ?? null)
        : null,
    ),
    assistedTide: row.assisted_tides[row.seat] ?? null,
    coveredSeats: state.crew.flatMap((_, i) =>
      row.assisted_tides[i] === state.tide ? [i] : [],
    ),
    phase: state.phase,
    course: state.course,
    rig: state.rig,
    finalePrepared: state.finalePrepared,
    tide: state.tide,
    channelMarked: state.channelMarked,
    signaturesUsed: state.signaturesUsed,
    professionUsed: state.professionUsed,
    wake: secondWake(state),
    reefPursuit: reefPursuit(state),
    seaPursuit: seaPursuit(state),
    buoy: bellBuoy(state),
    underRaft: underRaft(state),
    lockerFind: lockerFind(state),
    hull: state.hull,
    crew: state.crew,
    hands: state.crew.map((_, i) =>
      i === row.seat ? handPreview(state.deck, i) : [],
    ),
    swimmer: state.swimmer,
    acted: state.acted,
    plays: state.plays,
    tideResult: state.tideResult,
    watchReceipt: state.watchReceipt ?? null,
    watchHistory: state.watchHistory ?? [],
    guard: state.guard,
    log: state.log,
    forecast:
      state.phase === "salvage" || state.phase === "chart" ? null : event[1],
    sceneForecast:
      state.phase === "salvage" || state.phase === "chart"
        ? null
        : state.phase === "event"
          ? narrative[2]
          : narrative[1],
    forecastTitle:
      state.phase === "cards" || state.phase === "board" ? event[0] : null,
    event:
      state.phase === "event"
        ? {
            title: event[0],
            description: event[2],
            routes,
            landingRoutes:
              state.tide === lastWatch(state) &&
              state.channelMarked !== undefined
                ? routes.map(({ name, detail }) => ({ name, detail }))
                : [],
          }
        : null,
    choices,
    actionPreviews: previewActions(state, choices),
    watch: watchForecast(state),
    requirements: encounterRequirements(state),
    availability: actionAvailability(state, row.seat),
    watchActions: previewWatchActions(state, choices),
    assistSeats: assistSeats(state, row.seat, row.guests + 1, row.helm_seat),
    channelScouts:
      state.phase === "board"
        ? channelScouts(state).filter(
            (seat) => seat === row.seat || seat > row.guests,
          )
        : [],
    offerRevision: row.offer_revision,
    volunteers: state.crew.flatMap((_, i) => (volunteered(row, i) ? [i] : [])),
    offerSeats: state.phase === "board" && row.guests > 0 ? [row.seat] : [],
    seat: row.seat,
    players: row.guests + 1,
    invites: row.seat === 0 ? invites : [],
  };
}

export type RoomSnapshot = ReturnType<typeof projectSeat>;

export function resolveOrder(
  row: Row,
  before: Voyage,
  moveId?: string,
  assistSailor?: number,
) {
  const players = row.guests + 1;
  const choice =
    assistSailor === undefined
      ? crewChoices(row, before).find((move) => move.id === moveId)
      : row.crew_launched &&
          assistSeats(before, row.seat, players, row.helm_seat).includes(
            assistSailor,
          )
        ? botMove(before, assistSailor)
        : undefined;
  if (!choice) return undefined;
  return playWithBots(before, choice.id, players);
}
