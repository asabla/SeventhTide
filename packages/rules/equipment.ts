import type { CardId } from "./hands.ts";

// Preserve the old card definitions and draw order. Only version 25 voyages
// may pay to refit a tool or gain the additional cross-position combinations.
export const equipmentRulesVersion = 25;
const tools: readonly CardId[] = ["line", "hook", "iron", "block", "lantern"];
export const isTool = (card: CardId) => tools.includes(card);

export interface EquipmentPair {
  id: "guided-line" | "salvage-rig";
  name: string;
  water: CardId;
  raft: CardId;
  detail: string;
  brace?: number;
  hull?: number;
}
export const equipmentPairs: readonly EquipmentPair[] = [
  {
    id: "guided-line",
    name: "Guided line",
    water: "line",
    raft: "lantern",
    detail: "Gain 1 additional brace.",
    brace: 1,
  },
  {
    id: "salvage-rig",
    name: "Salvage rig",
    water: "hook",
    raft: "block",
    detail: "Repair 1 additional hull.",
    hull: 1,
  },
];

export function pairing(card: CardId, water: boolean) {
  return equipmentPairs.find(
    (pair) => (water ? pair.water : pair.raft) === card,
  );
}
