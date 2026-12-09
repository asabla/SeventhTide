import { isRetryMode, type RetryMode } from "../shared/voyage-retry.ts";
import {
  defaultRoster,
  courses,
  isRig,
  isChallenge,
  type ChallengeId,
  isCrewRoster,
  type CrewRoster,
  type CharacterId,
} from "@seventh-tide/rules";
import {
  isCrewSignal,
  isCrewIntent,
  type CrewSignal,
  type IntentPosition,
} from "../shared/crew-signals.ts";
import type { RoomSnapshot } from "../server/voyages.ts";

export interface Room {
  id: string;
  token: string;
}

const hostSave = "seventh-tide-host-room";
export function savedHostRoom(): Room | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(hostSave) ?? "null");
    if (
      record(saved) &&
      typeof saved.id === "string" &&
      /^[a-f0-9-]{36}$/.test(saved.id) &&
      typeof saved.token === "string" &&
      /^[\w-]{43}$/.test(saved.token)
    )
      return { id: saved.id, token: saved.token };
  } catch {
    /* Storage is optional. */
  }
  return null;
}

export function storeHostRoom(room: Room, finished = false) {
  try {
    if (!finished) localStorage.setItem(hostSave, JSON.stringify(room));
    else if (savedHostRoom()?.id === room.id) localStorage.removeItem(hostSave);
  } catch {
    /* The seat remains available in this tab. */
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isBotPlan(value: unknown) {
  return (
    record(value) &&
    ["repair", "guard", "warm", "counter", "supply", "hold", "adapt"].some(
      (goal) => goal === value.goal,
    ) &&
    (value.target === null || sailor(value.target)) &&
    (value.risk === null ||
      value.risk === "cold" ||
      value.risk === "hull" ||
      value.risk === "both")
  );
}
function isBotRoles(value: unknown) {
  return (
    record(value) &&
    (value.water === null || isBotPlan(value.water)) &&
    (value.raft === null || isBotPlan(value.raft))
  );
}
function sailor(value: unknown) {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value < defaultRoster.length
  );
}

function isEquipmentPreview(value: unknown) {
  return (
    record(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.raft === "string" &&
    typeof value.water === "string"
  );
}

function nonnegativeCount(n: unknown) {
  return typeof n === "number" && Number.isInteger(n) && n >= 0;
}

function crewCounts(n: unknown) {
  return (
    Array.isArray(n) &&
    n.length === defaultRoster.length &&
    n.every(nonnegativeCount)
  );
}

function isIntegerValue(n: unknown) {
  return typeof n === "number" && Number.isInteger(n);
}
function isRestriction(r: unknown) {
  return r === null || typeof r === "string";
}
function isActionAvailability(value: unknown) {
  return (
    record(value) &&
    Array.isArray(value.equipment) &&
    value.equipment.every(
      (item: unknown) =>
        record(item) &&
        typeof item.card === "string" &&
        isRestriction(item.reason) &&
        isIntegerValue(item.rationAfter) &&
        (item.refit === undefined ||
          (record(item.refit) &&
            isRestriction(item.refit.reason) &&
            nonnegativeCount(item.refit.required) &&
            isIntegerValue(item.refit.rationAfter))),
    ) &&
    Array.isArray(value.locked) &&
    value.locked.every(
      (item: unknown) =>
        record(item) &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        typeof item.detail === "string" &&
        typeof item.reason === "string",
    )
  );
}

function isWatchForecast(value: unknown) {
  return (
    value === null ||
    (record(value) &&
      (value.certainty === "boarding" ||
        value.certainty === "pending" ||
        value.certainty === "confirmed") &&
      (value.courses === null ||
        (record(value.courses) &&
          typeof value.courses.total === "number" &&
          nonnegativeCount(value.courses.total) &&
          value.courses.total > 0 &&
          typeof value.courses.surviving === "number" &&
          nonnegativeCount(value.courses.surviving) &&
          value.courses.surviving <= value.courses.total)) &&
      Array.isArray(value.pending) &&
      value.pending.every(sailor) &&
      (value.pressure === null ||
        (record(value.pressure) &&
          nonnegativeCount(value.pressure.incoming) &&
          nonnegativeCount(value.pressure.blocked) &&
          nonnegativeCount(value.pressure.spare) &&
          typeof value.pressure.braceable === "boolean")) &&
      (value.shelterTarget === null || nonnegativeCount(value.shelterTarget)) &&
      nonnegativeCount(value.exposure) &&
      (value.raftCold === null ||
        value.raftCold === -1 ||
        value.raftCold === 0 ||
        value.raftCold === 1) &&
      (value.hullAfter === null || nonnegativeCount(value.hullAfter)) &&
      (value.coldAfter === null || crewCounts(value.coldAfter)) &&
      nonnegativeCount(value.hullNeeded) &&
      crewCounts(value.warmthNeeded))
  );
}

function isRouteBreakdown(value: unknown) {
  if (!record(value)) return false;
  const { water, raft, supply } = value;
  return (
    nonnegativeCount(value.pressure) &&
    (value.pressureKind === "swell" ||
      value.pressureKind === "timber" ||
      value.pressureKind === "course") &&
    nonnegativeCount(value.blocked) &&
    nonnegativeCount(value.rigHull) &&
    nonnegativeCount(value.creatureHull) &&
    nonnegativeCount(value.braceSpent) &&
    nonnegativeCount(value.braceSpare) &&
    record(water) &&
    [
      "base",
      "route",
      "shelter",
      "echo",
      "relief",
      "creature",
      "exposure",
    ].every((key) => nonnegativeCount(water[key])) &&
    record(raft) &&
    (raft.cold === -1 || raft.cold === 0 || raft.cold === 1) &&
    typeof raft.source === "string" &&
    ["lee", "screen", "legacy", "brace", "exposed", "none", "landing"].includes(
      raft.source,
    ) &&
    (value.channelMarked === undefined || value.channelMarked === true) &&
    record(supply) &&
    ["found", "fitting", "spent", "stolen"].every((key) =>
      nonnegativeCount(supply[key]),
    )
  );
}

function isRouteForecast(value: unknown) {
  return (
    record(value) &&
    typeof value.hull === "number" &&
    typeof value.ration === "number" &&
    (value.pursuitHull === undefined || value.pursuitHull === 1) &&
    (value.pursuitRation === undefined || value.pursuitRation === 1) &&
    (value.rigUsed === undefined || isRig(value.rigUsed)) &&
    (value.finalePrepared === undefined || value.finalePrepared === true) &&
    (value.channelMarked === undefined || value.channelMarked === true) &&
    (value.rationSpent === undefined || value.rationSpent === 1) &&
    (value.braceUsed === undefined || nonnegativeCount(value.braceUsed)) &&
    (value.leeShelter === undefined || value.leeShelter === true) &&
    (value.raftCold === undefined ||
      value.raftCold === -1 ||
      value.raftCold === 0 ||
      value.raftCold === 1) &&
    Array.isArray(value.cold) &&
    value.cold.length === defaultRoster.length &&
    value.cold.every((cold: unknown) => typeof cold === "number") &&
    (value.outcome === "lost" ||
      value.outcome === "won" ||
      value.outcome === "board" ||
      value.outcome === "recover")
  );
}

function isCrewPlay(value: unknown) {
  return (
    record(value) &&
    sailor(value.actor) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    (value.card === undefined || typeof value.card === "string") &&
    typeof value.markedChannel === "boolean" &&
    (value.retained === undefined || value.retained === true) &&
    (value.pair === undefined ||
      value.pair === "guided-line" ||
      value.pair === "salvage-rig") &&
    (value.swimmerSheltered === undefined || value.swimmerSheltered === true) &&
    (value.luredCreature === undefined ||
      typeof value.luredCreature === "boolean") &&
    Array.isArray(value.changes) &&
    value.changes.every(
      (change: unknown) =>
        record(change) &&
        typeof change.amount === "number" &&
        (change.sailor === null
          ? change.resource === "hull" || change.resource === "brace"
          : sailor(change.sailor) &&
            (change.resource === "cold" || change.resource === "ration")),
    )
  );
}

function isWatchCondition(value: unknown) {
  return (
    record(value) &&
    nonnegativeCount(value.hull) &&
    nonnegativeCount(value.brace) &&
    Array.isArray(value.crew) &&
    value.crew.length === defaultRoster.length &&
    value.crew.every(
      (member: unknown) =>
        record(member) &&
        nonnegativeCount(member.cold) &&
        nonnegativeCount(member.ration),
    )
  );
}

function isWatchReceipt(value: unknown) {
  return (
    record(value) &&
    nonnegativeCount(value.tide) &&
    isWatchCondition(value.opening) &&
    isWatchCondition(value.before) &&
    isWatchCondition(value.after) &&
    isRouteBreakdown(value.breakdown) &&
    (value.recoverySpent === 0 || value.recoverySpent === 1)
  );
}

function isTideResult(value: unknown) {
  return (
    record(value) &&
    typeof value.tide === "number" &&
    typeof value.event === "string" &&
    typeof value.choice === "string" &&
    sailor(value.swimmer) &&
    typeof value.ration === "number" &&
    (value.leeShelter === undefined || value.leeShelter === true) &&
    (value.raftCold === undefined ||
      value.raftCold === -1 ||
      value.raftCold === 0 ||
      value.raftCold === 1) &&
    Array.isArray(value.exposure) &&
    (value.swimmerSheltered === undefined || value.swimmerSheltered === true) &&
    value.exposure.length === defaultRoster.length &&
    (value.pursuitCold === undefined || value.pursuitCold === 1) &&
    (value.pursuitHull === undefined || value.pursuitHull === 1) &&
    (value.pursuitRation === undefined || value.pursuitRation === 1) &&
    (value.rigUsed === undefined || isRig(value.rigUsed)) &&
    (value.finalePrepared === undefined || value.finalePrepared === true) &&
    (value.channelMarked === undefined || value.channelMarked === true) &&
    (value.rationSpent === undefined || value.rationSpent === 1) &&
    (value.braceUsed === undefined || nonnegativeCount(value.braceUsed)) &&
    value.exposure.every((cold: unknown) => typeof cold === "number") &&
    record(value.route) &&
    (value.route.kind === "channel" ||
      (value.route.kind === "finale" &&
        typeof value.route.lost === "number" &&
        typeof value.route.rationSpent === "number" &&
        typeof value.route.braceUsed === "number" &&
        typeof value.route.relief === "number") ||
      value.route.kind === "pry" ||
      value.route.kind === "leave-locker" ||
      (value.route.kind === "keep-gear" &&
        typeof value.route.cold === "number") ||
      (value.route.kind === "cut-gear" &&
        (value.route.severed === undefined || value.route.severed === true)) ||
      (value.route.kind === "echo-crossing" &&
        typeof value.route.lost === "number") ||
      (value.route.kind === "haul-locker" &&
        typeof value.route.cold === "number" &&
        typeof value.route.find === "string" &&
        (value.route.rigFitted === undefined || isRig(value.route.rigFitted)) &&
        (value.route.stowed === undefined ||
          typeof value.route.stowed === "boolean")) ||
      (value.route.kind === "cut" && typeof value.route.lost === "number") ||
      value.route.kind === "decoy" ||
      (value.route.kind === "chain" && typeof value.route.cold === "number") ||
      (value.route.kind === "dive" && typeof value.route.cold === "number") ||
      (value.route.kind === "hull" &&
        typeof value.route.incoming === "number" &&
        typeof value.route.blocked === "number" &&
        typeof value.route.lost === "number"))
  );
}

export function isSnapshot(value: unknown): value is RoomSnapshot {
  return (
    record(value) &&
    typeof value.id === "string" &&
    typeof value.revision === "number" &&
    typeof value.crewLaunched === "boolean" &&
    typeof value.crewRevision === "number" &&
    (value.rematchId === null || typeof value.rematchId === "string") &&
    (value.rematchMode === null || isRetryMode(value.rematchMode)) &&
    (value.departureMode === null || isRetryMode(value.departureMode)) &&
    typeof value.sameCrew === "boolean" &&
    sailor(value.helmSeat) &&
    sailor(value.courseSeat) &&
    typeof value.helmAway === "boolean" &&
    Array.isArray(value.botPlans) &&
    value.botPlans.length === defaultRoster.length &&
    value.botPlans.every((plan: unknown) => plan === null || isBotPlan(plan)) &&
    Array.isArray(value.botRoles) &&
    value.botRoles.length === defaultRoster.length &&
    value.botRoles.every(
      (roles: unknown) => roles === null || isBotRoles(roles),
    ) &&
    Array.isArray(value.intentions) &&
    value.intentions.length === defaultRoster.length &&
    value.intentions.every(
      (intent: unknown) => intent === null || isCrewIntent(intent),
    ) &&
    Array.isArray(value.signals) &&
    value.signals.length === defaultRoster.length &&
    value.signals.every(
      (signal: unknown) => signal === null || isCrewSignal(signal),
    ) &&
    Array.isArray(value.routeRecommendations) &&
    value.routeRecommendations.length === defaultRoster.length &&
    value.routeRecommendations.every(
      (route: unknown) => route === null || typeof route === "string",
    ) &&
    Array.isArray(value.joinedSeats) &&
    value.joinedSeats.every(sailor) &&
    (value.assistedTide === null || typeof value.assistedTide === "number") &&
    Array.isArray(value.coveredSeats) &&
    value.coveredSeats.every(sailor) &&
    typeof value.phase === "string" &&
    [
      "salvage",
      "chart",
      "board",
      "cards",
      "event",
      "recover",
      "lost",
      "won",
    ].includes(value.phase) &&
    (value.course === undefined ||
      courses.some(({ id }) => id === value.course)) &&
    typeof value.tide === "number" &&
    (value.rig === undefined || isRig(value.rig)) &&
    (value.challengeId === undefined || isChallenge(value.challengeId)) &&
    (value.finalePrepared === undefined || value.finalePrepared === true) &&
    (value.channelMarked === undefined || value.channelMarked === true) &&
    (value.professionUsed === undefined ||
      (Array.isArray(value.professionUsed) &&
        value.professionUsed.length === 3 &&
        value.professionUsed.every(
          (count: unknown) =>
            Number.isInteger(count) &&
            typeof count === "number" &&
            count >= 0 &&
            count <= 2,
        ))) &&
    (value.signaturesUsed === undefined ||
      (Array.isArray(value.signaturesUsed) &&
        value.signaturesUsed.every(sailor))) &&
    (value.channelMarked === undefined ||
      typeof value.channelMarked === "boolean") &&
    (value.wake === undefined ||
      value.wake === "following" ||
      value.wake === "drawn-off") &&
    (value.reefPursuit === undefined ||
      value.reefPursuit === "following" ||
      value.reefPursuit === "drawn-off") &&
    (value.seaPursuit === undefined ||
      value.seaPursuit === "following" ||
      value.seaPursuit === "closing" ||
      value.seaPursuit === "drawn-off") &&
    (value.buoy === undefined ||
      value.buoy === "chain" ||
      value.buoy === "echo") &&
    (value.underRaft === undefined ||
      (record(value.underRaft) &&
        typeof value.underRaft.line === "boolean" &&
        typeof value.underRaft.hook === "boolean")) &&
    (value.lockerFind === undefined || isEquipmentPreview(value.lockerFind)) &&
    typeof value.hull === "number" &&
    typeof value.guard === "number" &&
    (value.swimmer === null || typeof value.swimmer === "number") &&
    Array.isArray(value.plays) &&
    value.plays.every(isCrewPlay) &&
    (value.tideResult === null || isTideResult(value.tideResult)) &&
    (value.watchReceipt === null || isWatchReceipt(value.watchReceipt)) &&
    Array.isArray(value.watchHistory) &&
    value.watchHistory.length <= 8 &&
    value.watchHistory.every(
      (watch: unknown) =>
        record(watch) &&
        isTideResult(watch.result) &&
        isWatchReceipt(watch.receipt) &&
        Array.isArray(watch.plays) &&
        watch.plays.length <= 3 &&
        watch.plays.every(isCrewPlay) &&
        Array.isArray(watch.survivingCourses) &&
        watch.survivingCourses.every(
          (name: unknown) => typeof name === "string",
        ),
    ) &&
    (value.forecast === null || typeof value.forecast === "string") &&
    (value.sceneForecast === undefined ||
      value.sceneForecast === null ||
      typeof value.sceneForecast === "string") &&
    (value.forecastTitle === null || typeof value.forecastTitle === "string") &&
    (value.event === null ||
      (record(value.event) &&
        typeof value.event.title === "string" &&
        typeof value.event.description === "string" &&
        Array.isArray(value.event.routes) &&
        value.event.routes.every(
          (route: unknown) =>
            record(route) &&
            typeof route.id === "string" &&
            typeof route.name === "string" &&
            typeof route.detail === "string" &&
            isRouteForecast(route.forecast) &&
            isRouteBreakdown(route.breakdown),
        ))) &&
    Array.isArray(value.crew) &&
    value.crew.length === defaultRoster.length &&
    value.crew.every(
      (p: unknown) =>
        record(p) &&
        typeof p.name === "string" &&
        typeof p.cold === "number" &&
        typeof p.food === "number",
    ) &&
    Array.isArray(value.hands) &&
    value.hands.length === defaultRoster.length &&
    value.hands.every(
      (hand: unknown) => Array.isArray(hand) && hand.every(isEquipmentPreview),
    ) &&
    isWatchForecast(value.watch) &&
    Array.isArray(value.requirements) &&
    value.requirements.every(
      (item: unknown) =>
        record(item) &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        (item.state === "ready" ||
          item.state === "pending" ||
          item.state === "locked") &&
        typeof item.detail === "string" &&
        typeof item.timing === "string" &&
        typeof item.route === "boolean",
    ) &&
    isActionAvailability(value.availability) &&
    record(value.watchActions) &&
    Object.values(value.watchActions).every(isWatchForecast) &&
    record(value.actionPreviews) &&
    Object.values(value.actionPreviews).every(
      (preview: unknown) =>
        Array.isArray(preview) &&
        preview.every(
          (change: unknown) =>
            record(change) &&
            typeof change.amount === "number" &&
            (change.sailor === null
              ? change.resource === "hull" || change.resource === "brace"
              : sailor(change.sailor) &&
                (change.resource === "cold" || change.resource === "ration")),
        ),
    ) &&
    Array.isArray(value.choices) &&
    value.choices.every(
      (p: unknown) =>
        record(p) &&
        typeof p.id === "string" &&
        typeof p.name === "string" &&
        typeof p.detail === "string" &&
        (p.retain === undefined || p.retain === true) &&
        (p.pair === undefined ||
          p.pair === "guided-line" ||
          p.pair === "salvage-rig") &&
        (p.actor === undefined || typeof p.actor === "number"),
    ) &&
    Array.isArray(value.log) &&
    value.log.every((line: unknown) => typeof line === "string") &&
    typeof value.offerRevision === "number" &&
    Array.isArray(value.volunteers) &&
    value.volunteers.every((i: unknown) => typeof i === "number") &&
    Array.isArray(value.offerSeats) &&
    value.offerSeats.every((i: unknown) => typeof i === "number") &&
    Array.isArray(value.assistSeats) &&
    value.assistSeats.every(sailor) &&
    Array.isArray(value.channelScouts) &&
    value.channelScouts.every(sailor) &&
    typeof value.seat === "number" &&
    typeof value.players === "number" &&
    Array.isArray(value.invites) &&
    value.invites.every((token: unknown) => typeof token === "string") &&
    typeof value.rulesVersion === "number" &&
    (value.roster === undefined ||
      isCrewRoster(value.roster, value.rulesVersion)) &&
    Array.isArray(value.acted) &&
    value.acted.every((i: unknown) => typeof i === "number")
  );
}

export function roomUrl({ id, token }: Room) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("room", id);
  url.hash = token;
  return url.href;
}

export function readRoom(id: string): Room {
  const key = "seventh-tide-room-" + id;
  const fragment = location.hash.slice(1);
  let token = /^[\w-]{43}$/.test(fragment) ? fragment : "";
  try {
    if (token) {
      sessionStorage.setItem(key, token);
      history.replaceState(null, "", location.pathname + location.search);
    } else token = sessionStorage.getItem(key) ?? "";
  } catch {
    // The invite fragment still works when browser storage is unavailable.
  }
  return { id, token };
}

export async function hostRoom(
  players: number,
  roster: CrewRoster,
  challengeId?: ChallengeId,
) {
  const response = await fetch("/api/voyages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ players, prepareCrew: true, roster, challengeId }),
  });
  if (response.status === 404)
    throw new Error(
      "Online play is unavailable here. You can still play solo.",
    );
  if (!response.ok) throw new Error("Could not open a crew room. Try again.");
  const value: unknown = await response.json();
  if (
    !isSnapshot(value) ||
    !("token" in value) ||
    typeof value.token !== "string"
  )
    throw new Error("Invalid room response.");
  const room = { id: value.id, token: value.token };
  storeHostRoom(room);
  location.assign(roomUrl(room));
}

export async function prepareRematch(room: Room, mode?: RetryMode) {
  const response = await fetch(
    `/api/voyages/${encodeURIComponent(room.id)}/rematch`,
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + room.token,
        ...(mode ? { "Content-Type": "application/json" } : {}),
      },
      ...(mode ? { body: JSON.stringify({ mode }) } : {}),
    },
  );
  if (!response.ok) {
    const error: unknown = await response.json().catch(() => null);
    throw new Error(
      record(error) && typeof error.error === "string"
        ? error.error
        : "Could not prepare the next voyage. Try again.",
    );
  }
  const value: unknown = await response.json();
  if (!record(value) || typeof value.id !== "string")
    throw new Error("The next voyage is unavailable.");
  return value.id;
}

export class TurnConflict extends Error {}

export type RoomAction =
  | { moveId: string; expectedOfferRevision?: number }
  | { assistSailor: number }
  | { sailor: number; offer: boolean };

export async function readTurn(
  room: Room,
  action?:
    | "seat"
    | "launch"
    | "presence"
    | "helm"
    | (RoomAction & { expectedRevision: number; expectedHelmSeat?: number })
    | { seat: number; character: CharacterId; expectedCrewRevision: number }
    | {
        tide: number;
        signal: CrewSignal | null;
        phase?: "board" | "cards";
        position?: IntentPosition;
        target?: number | null;
      }
    | {
        expectedRevision: number;
        expectedHelmSeat?: number;
        routeId: string | null;
      },
): Promise<RoomSnapshot> {
  const path = "/api/voyages/" + encodeURIComponent(room.id);
  const move = typeof action === "object" ? action : undefined;
  const choosing = move && "character" in move;
  const volunteer = move && "offer" in move;
  const signaling = move && "signal" in move;
  const recommending = move && "routeId" in move;
  let endpoint = "";
  if (typeof action === "string") endpoint = action;
  else if (move)
    endpoint = choosing
      ? "character"
      : recommending
        ? "route-recommendation"
        : signaling
          ? "signal"
          : volunteer
            ? "volunteers"
            : "moves";
  const headers: Record<string, string> = {
    Authorization: "Bearer " + room.token,
  };
  if (move) headers["Content-Type"] = "application/json";
  const response = await fetch(endpoint ? path + "/" + endpoint : path, {
    method: endpoint === "moves" ? "POST" : endpoint ? "PUT" : "GET",
    headers,
    ...(move ? { body: JSON.stringify(move) } : {}),
  });
  if (response.status === 409 || response.status === 422)
    throw new TurnConflict(
      action === "helm"
        ? "The helm is no longer open."
        : choosing
          ? "The crew changed. Choose an available sailor."
          : recommending
            ? "The route decision changed. Check the latest tide."
            : signaling
              ? "The tide changed. Check the crew signals and try again."
              : "The crew made another choice. Check the latest turn and choose again.",
    );
  if (response.status === 401 || response.status === 404)
    throw new Error(
      "This seat is unavailable. Open your private invite link again.",
    );
  if (!response.ok)
    throw new Error("Could not update the room. Check your connection.");
  const value: unknown = await response.json();
  if (!isSnapshot(value)) throw new Error("Invalid room response.");
  return value;
}
