import type { RoomSnapshot } from "../../shared/authority.ts";
import { TurnConflict, type Order } from "../../shared/orders.ts";
import { createRoom } from "../../shared/room-engine.ts";
import type { ChallengeId, CrewRoster } from "@seventh-tide/rules";
import type { Room } from "../room.ts";
import { Captain, type Logbook } from "./captain.ts";
import { secret, discovery, introduce } from "./signals.ts";
import type { Link } from "./channel.ts";
import { isSnapshot } from "../snapshot.ts";

const storageKey = (id: string) => "seventh-tide-peer-" + id;
function save(log: Logbook) {
  sessionStorage.setItem(storageKey(log.room.id), JSON.stringify(log));
}
export function host(
  players: number,
  roster: CrewRoster,
  challenge?: ChallengeId,
): Room {
  const id = "p-" + crypto.randomUUID(),
    token = secret();
  const room = createRoom(
    id,
    players,
    roster,
    crypto.getRandomValues(new Uint32Array(1))[0] ?? 0,
    challenge,
  );
  save({
    room,
    keys: [token, ...Array.from({ length: players - 1 }, () => secret())],
  });
  return { id, token };
}
function restored({ id, token }: Room) {
  const raw = sessionStorage.getItem(storageKey(id));
  if (!raw) return undefined;
  const log: unknown = JSON.parse(raw);
  if (!isLogbook(log)) throw new Error("Cannot restore this crew.");
  return log.keys[0] === token && log.room.id === id ? log : undefined;
}
const update = () => window.dispatchEvent(new Event("voyage:update"));
async function join(room: Room) {
  if (!/^[\w-]{43}$/.test(room.token))
    throw new Error("Open your private invite again.");
  const log = restored(room);
  const captain = log ? new Captain(log, save, update) : undefined;
  const broker = await discovery(
    typeof import.meta.env.VITE_SIGNAL_URL === "string"
      ? import.meta.env.VITE_SIGNAL_URL
      : "wss://broker.emqx.io:8084/mqtt",
  );
  const closes: (() => void)[] = [];
  let guest: Link | undefined, view: RoomSnapshot | undefined;
  let problem = "";
  const replies = new Map<string, (ok: boolean) => void>();
  function receive(link: Link, data: unknown) {
    if (
      typeof data !== "object" ||
      !data ||
      !("view" in data) ||
      !isSnapshot(data.view) ||
      data.view.id !== room.id ||
      data.view.invites.length
    )
      return link.close();
    view = data.view;
    problem = "";
    if ("reply" in data && typeof data.reply === "string")
      replies.get(data.reply)?.(!("conflict" in data));
    update();
  }
  const keys = log ? log.keys.slice(1) : [room.token];
  keys.forEach((key, i) => {
    const seat = i + 1;
    void introduce(broker, room.id, key, !!captain, [], {
      connected(link) {
        if (captain) captain.connect(seat, link);
        else guest = link;
      },
      receive(link, data) {
        if (captain) captain.receive(seat, link, data);
        else receive(link, data);
      },
      lost() {
        if (captain) captain.leave(seat);
        else {
          guest = undefined;
          view = undefined;
          problem ||= "Connection lost. Reopen the invitation.";
          update();
        }
      },
      error(message) {
        problem = message;
        update();
      },
    })
      .then((stop) => closes.push(stop))
      .catch(() => {
        problem = "Cannot connect to the crew.";
        update();
      });
  });
  window.addEventListener(
    "pagehide",
    () => {
      for (const stop of closes) stop();
      broker.close();
    },
    { once: true },
  );
  return async (action?: Order) => {
    const read = !action || action === "presence" || action === "seat";
    if (captain) return read ? captain.view() : captain.run(0, action);
    if (!guest || !view) {
      if (!problem) throw new Joining();
      throw new Error(problem);
    }
    if (read) return view;
    const id = crypto.randomUUID();
    const promise = new Promise<boolean>((resolve) => replies.set(id, resolve));
    const timer = setTimeout(() => replies.get(id)?.(false), 9000);
    try {
      guest.send({ id, order: action === "launch" ? "seat" : action });
      if (!(await promise) || !view)
        throw new TurnConflict("Check the latest watch and choose again.");
      return view;
    } finally {
      clearTimeout(timer);
      replies.delete(id);
    }
  };
}
export class Joining extends Error {
  constructor() {
    super("Waiting for the host to answer.");
    this.name = "Joining";
  }
}
let active: ReturnType<typeof join> | undefined;
export async function turn(room: Room, action?: Order) {
  active ??= join(room);
  return (await active)(action);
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
