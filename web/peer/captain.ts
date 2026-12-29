import { projectSeat, replay, type Row } from "../../shared/authority.ts";
import { isOrder, TurnConflict, type Order } from "../../shared/orders.ts";
import { reduceRoom } from "../../shared/room-engine.ts";
import type { Link } from "./channel.ts";

export interface Logbook {
  room: Row;
  keys: string[];
}
export type Commit = (next: Logbook) => void;

export class Captain {
  private log: Logbook;
  private save: Commit;
  private changed: () => void;
  private guests = new Map<number, Link>();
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
    this.guests.delete(seat);
    const { room } = this.log;
    if (!room.crew_launched && room.joined_mask & (1 << seat))
      this.commit({
        ...room,
        joined_mask: room.joined_mask & ~(1 << seat),
        crew_revision: room.crew_revision + 1,
      });
  }
  receive(seat: number, link: Link, msg: unknown) {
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
        this.run(seat, msg.order);
        this.seen.add(key);
        if (this.seen.size > 512)
          this.seen.delete(this.seen.values().next().value ?? "");
      }
      link.send({ reply: msg.id, view: this.view(seat) });
    } catch {
      link.send({ reply: msg.id, conflict: true, view: this.view(seat) });
    }
  }
  private commit(room: Row) {
    const next = { ...this.log, room };
    this.save(next);
    this.log = next;
    for (const [seat, link] of this.guests)
      link.send({ view: this.view(seat) });
    this.changed();
  }
  run(seat: number, order: Order) {
    if (order === "launch" && this.guests.size !== this.log.room.guests)
      throw new TurnConflict("Wait until every sailor is aboard.");
    const next = reduceRoom(this.log.room, seat, order);
    if (next !== this.log.room) this.commit(next);
    return this.view(seat);
  }
}
