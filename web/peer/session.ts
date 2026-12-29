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
import { Captain } from "./captain.ts";
import { secret, discovery, introduce } from "./signals.ts";
import type { Link } from "./channel.ts";
import { isSnapshot } from "../snapshot.ts";

import type { RetryMode } from "../../shared/voyage-retry.ts";
import {
  save,
  removeVoyage,
  restore,
  stage,
  activate,
  retire,
  pending,
  forget,
  storageKey,
} from "./storage.ts";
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
const update = () => window.dispatchEvent(new Event("voyage:update"));
async function join(room: Room) {
  if (!/^[\w-]{43}$/.test(room.token))
    throw new Error("Open your private invite again.");
  let log = await restore(room);
  if (log) {
    await acquire(room.id);
    // Another tab can finish a write while this one waits for the lock.
    log = await restore(room);
    if (!log) throw new Error("Hosting moved. Reopen this seat.");
    if (!log.room.crew_launched) {
      log.room.joined_mask = 1 << log.room.helm_seat;
      log.room.crew_revision++;
    }
  }
  const captain = log ? new Captain(log, save, update) : undefined;
  owner = captain;
  const manual = manualMode();
  const broker = manual
    ? exchange
    : await discovery(
        typeof import.meta.env.VITE_SIGNAL_URL === "string" &&
          import.meta.env.VITE_SIGNAL_URL
          ? import.meta.env.VITE_SIGNAL_URL
          : "wss://broker.emqx.io:8084/mqtt",
      );
  const closes: (() => void)[] = [];
  let guest: Link | undefined, view: RoomSnapshot | undefined;
  let problem = "";
  const replies = new Map<string, (ok: boolean) => void>();
  let delivery: (() => void) | undefined;
  let closed = false;
  let ended = false;
  const servers = manual ? [] : () => iceServers(import.meta.env.VITE_TURN_URL);
  // After a dropped commit, only the matching staged browser can activate.
  // This rendezvous carries the receipt alone, never the saved deal.
  async function recoverTransfer() {
    const record = await pending(room);
    if (!record || closed || delivery || manual || captain) return;
    const { ticket, token, sender } = record;
    const stop = await introduce(
      broker,
      room.id + ticket,
      token,
      sender,
      servers,
      {
        connected(link) {
          if (sender) link.send({ activate: ticket });
        },
        receive(link, data) {
          if (!sender) receive(link, data);
        },
        lost() {
          if (!sender && !closed) location.reload();
        },
        error() {
          problem = "Keep both browsers open to finish passing host.";
          update();
        },
      },
    );
    if (closed || view || delivery) stop();
    else delivery = stop;
  }
  function receive(link: Link, data: unknown) {
    if (closed) return;
    if (data && typeof data === "object") {
      if (link === guest && "ended" in data && data.ended === room.id) {
        ended = true;
        view = undefined;
        for (const resolve of replies.values()) resolve(false);
        disconnect();
        update();
        return;
      }
      if (
        "prepare" in data &&
        typeof data.prepare === "string" &&
        "log" in data &&
        view &&
        guest === link &&
        !manual
      ) {
        const ticket = data.prepare;
        void stage(room, ticket, data.log, view)
          .then(() => link.send({ prepared: ticket }))
          .catch(() => link.close());
        return;
      }
      if ("activate" in data && typeof data.activate === "string") {
        void activate(room, data.activate)
          .then(() => location.reload())
          .catch(() => link.close());
        return;
      }
    }
    if (
      typeof data !== "object" ||
      !data ||
      !("view" in data) ||
      !isSnapshot(data.view) ||
      data.view.id !== room.id ||
      data.view.invites.length
    )
      return link.close();
    if (!view) {
      delivery?.();
      delivery = undefined;
      void forget(room).catch(() => {});
    }
    view = data.view;
    problem = "";
    if ("reply" in data && typeof data.reply === "string")
      replies.get(data.reply)?.(!("conflict" in data));
    update();
  }
  const keys = log ? log.keys : [room.token];
  closes.push(() => delivery?.());
  if (!captain) void recoverTransfer().catch(() => {});

  keys.forEach((key, seat) => {
    if (captain?.seat === seat) return;
    let stop: (() => void) | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    closes.push(() => {
      clearTimeout(retry);
      stop?.();
    });
    function dial() {
      if (closed) return;
      stop?.();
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
            void recoverTransfer().catch(() => {});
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
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) location.reload();
  });
  function disconnect() {
    if (closed) return;
    closed = true;
    for (const stop of closes) stop();
    broker.close();
  }
  window.addEventListener("pagehide", disconnect, { once: true });
  return async (action?: Order) => {
    if (ended) throw new CrewEnded();
    const read = !action || action === "presence" || action === "seat";
    if (captain)
      return read ? captain.view() : captain.run(captain.seat, action);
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
      const accepted = await promise;
      if (ended) throw new CrewEnded();
      if (!accepted || !view)
        throw new TurnConflict("Check the latest watch and choose again.");
      return view;
    } finally {
      clearTimeout(timer);
      replies.delete(id);
    }
  };
}
class CrewEnded extends Error {
  constructor() {
    super("The host ended the voyage.");
    this.name = "CrewEnded";
  }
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
let owner: Captain | undefined;
export async function endVoyage(room: Room) {
  if (!owner || owner.view().id !== room.id)
    throw new Error("Only the current host can end this voyage.");
  await owner.end(removeVoyage);
}
export async function transfer(seat: number) {
  if (!owner || manualMode())
    throw new Error("Only the connected host can pass this voyage.");
  const view = owner.view();
  await owner.transfer(seat, (ticket, token) => retire(view.id, ticket, token));
  location.reload();
}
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
