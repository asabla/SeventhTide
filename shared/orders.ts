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

import { characterIds } from "@seventh-tide/rules";
import { isCrewSignal, intentPositions } from "./crew-signals.ts";
const int = (n: unknown) =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
export function isOrder(value: unknown): value is Order {
  if (typeof value === "string")
    return ["seat", "launch", "presence", "helm"].includes(value);
  if (typeof value !== "object" || !value || Array.isArray(value)) return false;
  const only = (...keys: string[]) =>
    Object.keys(value).every((k) => keys.includes(k));
  if ("character" in value)
    return (
      only("seat", "character", "expectedCrewRevision") &&
      characterIds.some((c) => c === value.character) &&
      "seat" in value &&
      int(value.seat) &&
      "expectedCrewRevision" in value &&
      int(value.expectedCrewRevision)
    );
  if ("signal" in value)
    return (
      only("signal", "tide", "phase", "target", "position") &&
      (value.signal === null || isCrewSignal(value.signal)) &&
      "tide" in value &&
      int(value.tide) &&
      (!("phase" in value) ||
        value.phase === "cards" ||
        value.phase === "board") &&
      (!("target" in value) || value.target === null || int(value.target)) &&
      (!("position" in value) ||
        intentPositions.some((p) => p === value.position))
    );
  if (
    !("expectedRevision" in value) ||
    !int(value.expectedRevision) ||
    ("expectedHelmSeat" in value && !int(value.expectedHelmSeat))
  )
    return false;
  const base = ["expectedRevision", "expectedHelmSeat"];
  if ("moveId" in value)
    return (
      only(...base, "moveId", "expectedOfferRevision") &&
      typeof value.moveId === "string" &&
      (!("expectedOfferRevision" in value) || int(value.expectedOfferRevision))
    );
  if ("offer" in value)
    return (
      only(...base, "offer", "sailor") &&
      typeof value.offer === "boolean" &&
      "sailor" in value &&
      int(value.sailor)
    );
  if ("assistSailor" in value)
    return only(...base, "assistSailor") && int(value.assistSailor);
  return (
    "routeId" in value &&
    only(...base, "routeId") &&
    (value.routeId === null || typeof value.routeId === "string")
  );
}
