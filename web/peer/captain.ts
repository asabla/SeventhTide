import { projectSeat, replay, type Row } from "../../shared/authority.ts";
import { isOrder, TurnConflict, type Order } from "../../shared/orders.ts";
import { reduceRoom } from "../../shared/room-engine.ts";
import type { Link } from "./channel.ts";

export interface Logbook {
  room: Row;
  keys: string[];
}
export type Commit = (next: Logbook) => Promise<void>;
import type { RetryMode } from "../../shared/voyage-retry.ts";
import { createRoom } from "../../shared/room-engine.ts";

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
  view(seat = 0) {
    const { room, keys } = this.log;
    return projectSeat({ ...room, seat }, replay(room), keys.slice(1));
  }
  connect(seat: number, link: Link) {
    if (seat <= 0 || seat > this.log.room.guests || this.guests.has(seat))
      return link.close();
    this.guests.set(seat, link);
    link.send({ view: this.view(seat) });
  }
  leave(seat: number) {
    return this.serialize(async () => {
      this.guests.delete(seat);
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
    return this.serialize(async () => {
      if (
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
      next.previous_voyage = room.id;
      next.departure_mode = mode;
      await this.save({ room: next, keys });
      await this.commit({ ...room, rematch_id: id, rematch_mode: mode });
      return id;
    });
  }
  private async apply(seat: number, order: Order) {
    if (order === "launch" && this.guests.size !== this.log.room.guests)
      throw new TurnConflict("Wait until every sailor is aboard.");
    const next = reduceRoom(this.log.room, seat, order);
    if (next !== this.log.room) await this.commit(next);
    return this.view(seat);
  }
}
