import { get, set, del, createStore, update } from "idb-keyval";
import type { Room } from "../room.ts";
import type { Logbook } from "./captain.ts";
import {
  replay,
  projectSeat,
  type RoomSnapshot,
} from "../../shared/authority.ts";
import { isSnapshot } from "../snapshot.ts";
import { isCrewRoster } from "@seventh-tide/rules";
export const storageKey = (id: string) => "seventh-tide-peer-" + id;

const store = createStore("seventh-tide-host", "voyages");
export function removeVoyage(id: string) {
  return del(storageKey(id), store);
}
export function save(log: Logbook) {
  return set(storageKey(log.room.id), log, store);
}
function isLogbook(value: unknown): value is Logbook {
  if (
    !value ||
    typeof value !== "object" ||
    !("room" in value) ||
    !("keys" in value) ||
    !Array.isArray(value.keys) ||
    !value.keys.every(
      (key: unknown) => typeof key === "string" && /^[\w-]{43}$/.test(key),
    )
  )
    return false;
  const row = value.room;
  return (
    !!row &&
    typeof row === "object" &&
    "guests" in row &&
    row.guests === value.keys.length - 1 &&
    "moves" in row &&
    Array.isArray(row.moves) &&
    row.moves.every((m: unknown) => typeof m === "string") &&
    "revision" in row &&
    row.revision === row.moves.length &&
    "id" in row &&
    typeof row.id === "string"
  );
}

type Receipt =
  | { ticket: string; token: string; sender: true }
  | { ticket: string; token: string; sender: false; log: Logbook };
type RecordEntry = Logbook | Receipt;
export async function restore(room: Room) {
  const entry = await get<RecordEntry>(storageKey(room.id), store);
  if (!entry || "ticket" in entry) return undefined;
  if (!isLogbook(entry) || entry.room.id !== room.id)
    throw new Error("Cannot restore this crew.");
  return entry.keys[entry.room.helm_seat] === room.token ? entry : undefined;
}
export function acceptsTransfer(
  room: Room,
  log: unknown,
  view: RoomSnapshot,
): log is Logbook {
  if (!isLogbook(log)) return false;
  const row = log.room;
  return (
    row.id === room.id &&
    row.id === view.id &&
    row.crew_launched &&
    row.helm_seat === view.seat &&
    row.guests === view.players - 1 &&
    log.keys[view.seat] === room.token &&
    new Set(log.keys).size === log.keys.length &&
    row.revision === view.revision &&
    row.crew_revision === view.crewRevision + 1 &&
    row.rules_version === view.rulesVersion &&
    isCrewRoster(row.roster, row.rules_version) &&
    row.moves.length <= 64 &&
    isSnapshot(projectSeat({ ...row, seat: view.seat }, replay(row)))
  );
}
export async function stage(
  room: Room,
  ticket: string,
  log: unknown,
  view: RoomSnapshot,
) {
  if (!acceptsTransfer(room, log, view) || !/^[a-f0-9-]{36}$/.test(ticket))
    throw new Error("Invalid transfer.");
  await update<RecordEntry>(
    storageKey(room.id),
    (prior) => {
      if (prior && !("ticket" in prior))
        throw new Error("This browser already hosts the voyage.");
      return { ticket, token: room.token, sender: false, log };
    },
    store,
  );
}
export function retire(id: string, ticket: string, token: string) {
  return set(storageKey(id), { ticket, token, sender: true }, store);
}
export async function pending(room: Room) {
  const entry = await get<RecordEntry>(storageKey(room.id), store);
  return entry &&
    "ticket" in entry &&
    (entry.sender || entry.token === room.token)
    ? entry
    : undefined;
}
export function activate(room: Room, ticket: string) {
  return update<RecordEntry>(
    storageKey(room.id),
    (entry) => {
      if (
        !entry ||
        !("ticket" in entry) ||
        entry.sender ||
        room.token !== entry.token ||
        entry.ticket !== ticket
      )
        throw new Error("No matching transfer.");
      return entry.log;
    },
    store,
  );
}
export function forget(room: Room) {
  return update<RecordEntry | null>(
    storageKey(room.id),
    (entry) => (entry && !("ticket" in entry) ? entry : null),
    store,
  );
}
