import { TurnConflict, type Order } from "../shared/orders.ts";
import type { RetryMode } from "../shared/voyage-retry.ts";
import type { ChallengeId, CrewRoster } from "@seventh-tide/rules";
import type { RoomSnapshot } from "../shared/authority.ts";
import { isSnapshot } from "./snapshot.ts";
export { isSnapshot } from "./snapshot.ts";
export const peerMode =
  import.meta.env?.MODE === "pages" || import.meta.env?.VITE_ROOMS === "peer";
export interface Room {
  id: string;
  token: string;
}

// Invitations are indexed in seat order with the current host omitted.
export function hostSeat(s: Pick<RoomSnapshot, "id" | "helmSeat">) {
  return s.id.startsWith("p-") ? s.helmSeat : 0;
}
export function inviteSeat(
  s: Pick<RoomSnapshot, "id" | "helmSeat">,
  index: number,
) {
  return index < hostSeat(s) ? index : index + 1;
}
const hostSave = "seventh-tide-host-room";
export function savedHostRoom(): Room | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(hostSave) ?? "null");
    if (
      record(saved) &&
      typeof saved.id === "string" &&
      /^(?:p-)?[a-f0-9-]{36}$/.test(saved.id) &&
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

export function roomUrl({ id, token }: Room) {
  const url = new URL(location.pathname, location.origin);
  if (id.startsWith("p-") && new URLSearchParams(location.search).has("manual"))
    url.searchParams.set("manual", "1");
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
  if (peerMode) {
    const room = await (
      await import("./peer/session.ts")
    ).host(players, roster, challengeId);
    storeHostRoom(room);
    location.assign(roomUrl(room));
    return;
  }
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
  if (room.id.startsWith("p-"))
    return (await import("./peer/session.ts")).rematch(mode);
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

export { TurnConflict, type RoomAction } from "../shared/orders.ts";
export async function readTurn(
  room: Room,
  action?: Order,
): Promise<RoomSnapshot> {
  if (room.id.startsWith("p-"))
    return (await import("./peer/session.ts")).turn(room, action);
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
