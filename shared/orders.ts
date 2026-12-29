import type { CharacterId } from "@seventh-tide/rules";
import type { CrewSignal, IntentPosition } from "./crew-signals.ts";
export class TurnConflict extends Error {}

export type RoomAction =
  | { moveId: string; expectedOfferRevision?: number }
  | { assistSailor: number }
  | { sailor: number; offer: boolean };

export type Order =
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
    };
