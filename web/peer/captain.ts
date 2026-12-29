import type { RetryMode } from "../../shared/voyage-retry.ts";
import { projectSeat, replay, type Row } from "../../shared/authority.ts";
import { isOrder, TurnConflict, type Order } from "../../shared/orders.ts";
import { createRoom, reduceRoom } from "../../shared/room-engine.ts";
import type { Link } from "./channel.ts";

export interface Logbook {
  room: Row;
  keys: string[];
}
export type Commit = (next: Logbook) => Promise<void>;

export class Captain {
  private log: Logbook;
  private save: Commit;
  private changed: () => void;
  private guests = new Map<number, Link>();
  private tail = Promise.resolve();
  private serialize<T>(task: () => Promise<T>) {
    const result = this.tail.then(task);
    this.tail = result.then(
      () => {},
      () => {},
    );
    return result;
  }
  private seen = new Set<string>();
  constructor(log: Logbook, save: Commit, changed: () => void) {
    this.log = log;
    this.save = save;
    this.changed = changed;
  }
  get seat() {
    return this.log.room.helm_seat;
  }
  private retired = false;
  private onLastGuest?: () => void;
  private preparing?: { link: Link; ticket: string; ready: () => void };
  // End in the same queue as orders and handoffs. A pending write must never
  // recreate an abandoned room, and a failed deletion must leave it playable.
  async end(remove: (id: string) => Promise<void>) {
    await this.serialize(async () => {
      if (this.retired) throw new TurnConflict("Hosting has moved.");
      const { room } = this.log;
      const phase = replay(room).phase;
      if (phase === "won" || phase === "lost")
        throw new TurnConflict("This voyage has finished.");
      await remove(room.id);
      this.retired = true;
      for (const link of this.guests.values()) link.send({ ended: room.id });
    });
    // Guests close their channels on receipt. Wait outside the queue so leave()
    // can run before navigation closes our end of the connection.
    if (this.guests.size)
      await new Promise<void>((resolve) => {
        const finish = () => {
          clearTimeout(timer);
          delete this.onLastGuest;
          resolve();
        };
        const timer = setTimeout(finish, 1500);
        this.onLastGuest = finish;
      });
  }
  transfer(
    seat: number,
    retire: (ticket: string, token: string) => Promise<void>,
  ) {
    return this.serialize(async () => {
      const { room, keys } = this.log;
      const link = this.guests.get(seat),
        token = keys[seat];
      const phase = replay(room).phase;
      if (
        this.retired ||
        !room.crew_launched ||
        !link ||
        !token ||
        phase === "won" ||
        phase === "lost"
      )
        throw new TurnConflict(
          "This sailor is offline. You still host the voyage.",
        );
      const ticket = crypto.randomUUID();
      const next: Logbook = {
        keys,
        room: {
          ...room,
          helm_seat: seat,
          crew_revision: room.crew_revision + 1,
          route_recommendations: {},
        },
      };
      let timeout: ReturnType<typeof setTimeout> | undefined;
      try {
        await new Promise<void>((resolve, reject) => {
          timeout = setTimeout(
            () => reject(new Error("No receipt. You still host this voyage.")),
            12000,
          );
          this.preparing = { link, ticket, ready: resolve };
          link.send({ prepare: ticket, log: next });
        });
        await retire(ticket, token);
        this.retired = true;
        link.send({ activate: ticket });
      } finally {
        clearTimeout(timeout);
        delete this.preparing;
      }
    });
  }
  view(seat = this.seat) {
    const { room, keys } = this.log;
    const view = projectSeat({ ...room, seat }, replay(room));
    if (seat === this.seat) view.invites = keys.filter((_, i) => i !== seat);
    return view;
  }
  connect(seat: number, link: Link) {
    if (
      this.retired ||
      seat < 0 ||
      seat === this.seat ||
      seat > this.log.room.guests ||
      this.guests.has(seat)
    )
      return link.close();
    this.guests.set(seat, link);
    link.send({ view: this.view(seat) });
  }
  leave(seat: number) {
    return this.serialize(async () => {
      this.guests.delete(seat);
      if (!this.guests.size) this.onLastGuest?.();
      if (this.retired) return;
      const { room } = this.log;
      if (!room.crew_launched && room.joined_mask & (1 << seat))
        await this.commit({
          ...room,
          joined_mask: room.joined_mask & ~(1 << seat),
          crew_revision: room.crew_revision + 1,
        });
    });
  }
  receive(seat: number, link: Link, msg: unknown) {
    // A receipt must be able to unblock the serialized transfer itself.
    if (
      this.preparing?.link === link &&
      typeof msg === "object" &&
      msg &&
      "prepared" in msg &&
      msg.prepared === this.preparing.ticket
    ) {
      this.preparing.ready();
      return Promise.resolve();
    }
    return this.serialize(async () => {
      if (
        this.retired ||
        this.guests.get(seat) !== link ||
        typeof msg !== "object" ||
        !msg ||
        !("id" in msg) ||
        typeof msg.id !== "string" ||
        msg.id.length > 64 ||
        !("order" in msg) ||
        !isOrder(msg.order)
      )
        return link.close();
      const key = seat + "/" + msg.id;
      try {
        if (!this.seen.has(key)) {
          await this.apply(seat, msg.order);
          this.seen.add(key);
          if (this.seen.size > 512)
            this.seen.delete(this.seen.values().next().value ?? "");
        }
        link.send({ reply: msg.id, view: this.view(seat) });
      } catch {
        link.send({ reply: msg.id, conflict: true, view: this.view(seat) });
      }
    });
  }
  private async commit(room: Row) {
    const next = { ...this.log, room };
    await this.save(next);
    this.log = next;
    for (const [seat, link] of this.guests)
      link.send({ view: this.view(seat) });
    this.changed();
  }
  run(seat: number, order: Order) {
    return this.serialize(() => this.apply(seat, order));
  }
  rematch(mode: RetryMode) {
    return this.serialize(async () => {
      const { room, keys } = this.log;
      if (this.retired) throw new TurnConflict("Hosting has moved.");
      if (room.rematch_id) return room.rematch_id;
      const state = replay(room);
      if (state.phase !== "lost" && state.phase !== "won")
        throw new TurnConflict("Finish this voyage first.");
      const id = "p-" + crypto.randomUUID();
      const next = createRoom(
        id,
        keys.length,
        room.roster,
        mode === "retry"
          ? Number(room.seed)
          : (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0),
        mode === "retry" ? (room.challenge_id ?? undefined) : undefined,
      );
      if (mode === "retry") next.rules_version = room.rules_version;
      next.helm_seat = this.seat;
      next.joined_mask = 1 << this.seat;
      next.previous_voyage = room.id;
      next.departure_mode = mode;
      await this.save({ room: next, keys });
      await this.commit({ ...room, rematch_id: id, rematch_mode: mode });
      return id;
    });
  }
  private async apply(seat: number, order: Order) {
    if (this.retired) throw new TurnConflict("Hosting has moved.");
    if (order === "launch" && this.guests.size !== this.log.room.guests)
      throw new TurnConflict("Wait until every sailor is aboard.");
    const next = reduceRoom(this.log.room, seat, order);
    if (next !== this.log.room) await this.commit(next);
    return this.view(seat);
  }
}
