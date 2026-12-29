import type { Voyage } from "@seventh-tide/rules";
import type { RoomSnapshot } from "../../shared/authority.ts";
import type { GameView } from "./model.ts";

/** A rendered order belongs to one authoritative decision, not just a move ID. */
export type OrderStamp = string | Voyage;
export function orderStamp(
  state: Voyage,
  shared?: Pick<
    RoomSnapshot,
    | "id"
    | "seat"
    | "helmSeat"
    | "courseSeat"
    | "crewLaunched"
    | "tide"
    | "phase"
    | "revision"
    | "offerRevision"
  >,
): OrderStamp {
  return shared
    ? JSON.stringify([
        shared.id,
        shared.seat,
        shared.helmSeat,
        shared.courseSeat,
        shared.crewLaunched,
        shared.tide,
        shared.phase,
        shared.revision,
        shared.offerRevision,
      ])
    : state;
}

export function waitingHumans(v: GameView): string[] {
  return v.crew
    .filter(
      (s) => s.seat < v.humans && !v.acted.includes(s.seat) && s.seat !== v.me,
    )
    .map((s) => s.name);
}

export function crewPlayStatus(v: GameView, seat: number): string {
  if (v.coveredSeats.includes(seat)) return "BOT COVER · PLAYED";
  const role = v.crew[seat]?.role ?? "";
  if (v.acted.includes(seat)) return role + " · PLAYED";
  if (v.online && seat < v.humans && !v.joinedSeats.includes(seat))
    return "OPEN SEAT";
  return role;
}

export function handoffKey(v: GameView): string {
  return v.helmAway || v.assistSeats.length
    ? [v.tide, v.mode, v.helm, v.courseSeat, v.helmAway, ...v.assistSeats].join(
        ":",
      )
    : "";
}
