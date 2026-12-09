import type { CourseId } from "./navigation.ts";
import type { CardId } from "./hands.ts";

export const creatureRulesVersion = 28;
export const counterRulesVersion = 33;

/** Encounter tools, not arbitrary card families. The assigned position still
 * matters and the card's normal resource cost must be payable. */
export function gripTool(
  version: number,
  card: CardId | undefined,
  water: boolean,
) {
  return water
    ? card === "line" || (version >= counterRulesVersion && card === "anchor")
    : card === "hook" || (version >= counterRulesVersion && card === "block");
}
export function wakeTool(
  version: number,
  card: CardId | undefined,
  water: boolean,
) {
  return (
    !water &&
    (card === "bell" || (version >= counterRulesVersion && card === "iron"))
  );
}
export function manualCounter(version: number, action: string, water: boolean) {
  return (
    version >= counterRulesVersion &&
    (water ? action === "sound" : action === "lash")
  );
}
export function gripToolNames(version: number) {
  return version >= counterRulesVersion
    ? {
        water: "Sounding line / Sea anchor / rig by hand",
        raft: "Boathook / Snatch block",
      }
    : { water: "Sounding line", raft: "Boathook" };
}
export function wakeToolNames(version: number) {
  return version >= counterRulesVersion
    ? "Wreck bell / Caulking iron / lash timbers"
    : "Wreck bell";
}
export type CreatureId = "maw" | "mimic" | "choir";
interface Creature {
  id: CreatureId;
  name: string;
  counter: CardId;
  counterName: string;
  brace: number;
  threat: string;
}
export const creatures: Readonly<Record<CreatureId, Creature>> = {
  maw: {
    id: "maw",
    name: "The Iron Maw",
    counter: "hook",
    counterName: "Boathook",
    brace: 2,
    threat: "Lose 1 hull if it closes in.",
  },
  mimic: {
    id: "mimic",
    name: "The Lantern Mimic",
    counter: "lantern",
    counterName: "Storm lantern",
    brace: 2,
    threat: "Lose 1 held ration, or take 1 extra cold without one.",
  },
  choir: {
    id: "choir",
    name: "The Drowned Choir",
    counter: "bell",
    counterName: "Wreck bell",
    brace: 1,
    threat: "Take 1 extra swimmer cold if it closes in.",
  },
};

export function courseCreature(course: CourseId | undefined) {
  return course === "course-wreck"
    ? creatures.maw
    : course === "course-refuge"
      ? creatures.mimic
      : course === "course-open"
        ? creatures.choir
        : undefined;
}
export function creatureIn(state: {
  rulesVersion?: number | undefined;
  course?: CourseId | undefined;
}) {
  return (state.rulesVersion ?? 1) >= creatureRulesVersion
    ? courseCreature(state.course)
    : undefined;
}

export function creaturePressure(
  id: CreatureId,
  closing: boolean,
  guard: number,
  rations: number,
) {
  const threatened = closing && guard < creatures[id].brace;
  return {
    hull: Number(threatened && id === "maw"),
    ration: Number(threatened && id === "mimic" && rations > 0),
    cold: Number(
      threatened && (id === "choir" || (id === "mimic" && rations === 0)),
    ),
  };
}
