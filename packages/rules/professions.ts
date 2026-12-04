import { characterIds, type CharacterId } from "./characters.ts";

export const professionRulesVersion = 27;
export const professionCharges = 2;

export interface Profession {
  name: string;
  detail: string;
  position: "raft" | "water";
  hull?: number;
  brace?: number;
  cold?: number;
  food?: number;
  swimmerCold?: number;
  raftCold?: number;
  swimmerFood?: number;
}

// Two uses per voyage, in place of a normal play. Every trade spends a charge and has an explicit
// price. Keep the common crew actions as unconditional progress moves.
export const professions: Readonly<Record<CharacterId, Profession>> = {
  mara: {
    name: "Double the knots",
    detail: "Gain 1 brace, shed 1 cold. Spend 1 ration.",
    position: "water",
    brace: 1,
    cold: -1,
    food: -1,
  },
  ivo: {
    name: "Pin the seam",
    detail: "Repair 1 hull. Spend 1 brace.",
    position: "raft",
    hull: 1,
    brace: -1,
  },
  nell: {
    name: "Read the swell",
    detail: "Gain 1 brace. Take 1 cold.",
    position: "raft",
    brace: 1,
    cold: 1,
  },
  ada: {
    name: "Cross the lines",
    detail: "Gain 2 brace. Take 2 cold.",
    position: "raft",
    brace: 2,
    cold: 2,
  },
  bram: {
    name: "Salvage a beam",
    detail: "Repair 1 hull. Take no cold.",
    position: "water",
    hull: 1,
  },
  signe: {
    name: "Split the broth",
    detail: "You and the swimmer shed 1 cold. Spend 1 ration.",
    position: "raft",
    cold: -1,
    swimmerCold: -1,
    food: -1,
  },
  ruth: {
    name: "Scrape the stores",
    detail: "Gain 1 ration. Take 1 cold.",
    position: "raft",
    food: 1,
    cold: 1,
  },
  yara: {
    name: "Rig a windbreak",
    detail: "The swimmer sheds 1 cold. Gain 1 brace. Take 2 cold.",
    position: "raft",
    swimmerCold: -1,
    brace: 1,
    cold: 2,
  },
  tomas: {
    name: "Tighten the line",
    detail: "Gain 2 brace. Spend 1 ration.",
    position: "water",
    brace: 2,
    food: -1,
  },
  leif: {
    name: "Bind a cask",
    detail: "Repair 1 hull, gain 1 brace. Take 1 cold, spend 1 ration.",
    position: "raft",
    hull: 1,
    brace: 1,
    cold: 1,
    food: -1,
  },
  ewan: {
    name: "Counterweight",
    detail: "Gain 2 brace. Lose 1 hull.",
    position: "raft",
    brace: 2,
    hull: -1,
  },
  farah: {
    name: "Lighten the raft",
    detail: "Shed 2 cold. Lose 1 hull.",
    position: "water",
    hull: -1,
    cold: -2,
  },
};

export function professionId(id: CharacterId, seat: number) {
  return "craft" + id + "-" + seat;
}
export function professionCharacter(moveId: string) {
  const [key] = moveId.split("-");
  return characterIds.find((id) => key === "craft" + id);
}
