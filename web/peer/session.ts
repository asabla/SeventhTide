import { iceServers } from "./ice.ts";
import { exchange, manualMode } from "./manual.ts";
import type { RoomSnapshot } from "../../shared/authority.ts";
import { TurnConflict, type Order } from "../../shared/orders.ts";
import { createRoom } from "../../shared/room-engine.ts";
import {
  withFourth,
  type ChallengeId,
  type CrewRoster,
} from "@seventh-tide/rules";
import type { Room } from "../room.ts";
import { Captain, type Logbook } from "./captain.ts";
import { secret, discovery, introduce } from "./signals.ts";
import type { Link } from "./channel.ts";
import { isSnapshot } from "../snapshot.ts";

const storageKey = (id: string) => "seventh-tide-peer-" + id;
import { get, set, createStore } from "idb-keyval";
import type { RetryMode } from "../../shared/voyage-retry.ts";
const store = createStore("seventh-tide-host", "voyages");
function save(log: Logbook) {
  return set(storageKey(log.room.id), log, store);
}
export async function host(
  players: number,
  roster: CrewRoster,
  challenge?: ChallengeId,
): Promise<Room> {
  const id = "p-" + crypto.randomUUID(),
    token = secret();
  const room = createRoom(
    id,
    players,
    players === 4 ? withFourth(roster) : roster,
    crypto.getRandomValues(new Uint32Array(1))[0] ?? 0,
    challenge,
  );
  await save({
    room,
    keys: [token, ...Array.from({ length: players - 1 }, () => secret())],
  });
  return { id, token };
}
async function restored({ id, token }: Room) {
  const log = await get<unknown>(storageKey(id), store);
  if (!log) return undefined;

  if (!isLogbook(log)) throw new Error("Cannot restore this crew.");
  return log.keys[0] === token && log.room.id === id ? log : undefined;
}
const update = () => window.dispatchEvent(new Event("voyage:update"));
async function join(room: Room) {
  if (!/^[\w-]{43}$/.test(room.token))
    throw new Error("Open your private invite again.");
  const log = await restored(room);
  if (log) {
    await acquire(room.id);
    if (!log.room.crew_launched) {
      log.room.joined_mask = 1;
      log.room.crew_revision++;
    }
  }
  const captain = log ? new Captain(log, save, update) : undefined;
  owner = captain;
  const manual = manualMode();
  const broker = manual
    ? exchange
    : await discovery(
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
  let closed = false;
  keys.forEach((key, i) => {
    let stop: (() => void) | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    closes.push(() => {
      clearTimeout(retry);
      stop?.();
    });
    function dial() {
      if (closed) return;
      stop?.();
      const seat = i + 1;
      const servers = manual
        ? []
        : () => iceServers(import.meta.env.VITE_TURN_URL);
      if (closed) return;
      void introduce(broker, room.id, key, !!captain, servers, {
        connected(link) {
          if (captain) captain.connect(seat, link);
          else guest = link;
        },
        receive(link, data) {
          if (captain)
            void captain.receive(seat, link, data).catch(() => link.close());
          else receive(link, data);
        },
        lost() {
          if (captain) void captain.leave(seat).catch(() => location.reload());
          else {
            guest = undefined;
            view = undefined;
            for (const resolve of replies.values()) resolve(false);
            problem ||= "Host disconnected. Reconnecting…";
            retry = setTimeout(dial, 4000);
            update();
          }
        },
        error(message) {
          problem = message;
          update();
        },
      })
        .then((end) => {
          if (closed) end();
          else stop = end;
        })
        .catch(() => {
          problem = "Cannot connect to the crew.";
          update();
        });
    }
    dial();
  });
  window.addEventListener(
    "pagehide",
    () => {
      closed = true;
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

let owner: Captain | undefined;
export async function rematch(mode?: RetryMode) {
  if (!owner || !mode)
    throw new Error("Wait for the host to prepare the next voyage.");
  return owner.rematch(mode);
}
function acquire(id: string) {
  return new Promise<void>((resolve, reject) => {
    void navigator.locks
      .request(storageKey(id), { ifAvailable: true }, async (lock) => {
        if (!lock) {
          reject(new Error("This voyage is open in another tab."));
          return;
        }
        resolve();
        await new Promise<void>((release) =>
          window.addEventListener("pagehide", () => release(), { once: true }),
        );
      })
      .catch(reject);
  });
}
