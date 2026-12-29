import { mimicCourse, commonMimicCourse } from "./mimic-reading.ts";
import type { EncounterRequirement } from "@seventh-tide/rules";
import type { GameView } from "./model.ts";
import { routeDanger } from "./model.ts";

export type CourseView = Pick<
  GameView,
  | "mode"
  | "tide"
  | "me"
  | "courseSeat"
  | "helm"
  | "moves"
  | "routes"
  | "recommendations"
  | "busy"
>;

export interface CourseDraft {
  id: string;
  tide: number;
  seat: number;
  owner: number;
  helm: number;
}

/** The chooser must still hold the course; other seats only raise flags. */
export function availableCourse(v: CourseView, id: string) {
  if (v.mode !== "event") return undefined;
  return v.routes.find(
    (route) =>
      route.id === id &&
      (v.me !== v.courseSeat || v.moves.some((move) => move.id === id)),
  );
}

export function draftCourse(
  v: CourseView,
  id: string,
): CourseDraft | undefined {
  if (v.busy || !availableCourse(v, id)) return undefined;
  return { id, tide: v.tide, seat: v.me, owner: v.courseSeat, helm: v.helm };
}

/** Keep a local draft through recommendation polls, not across watches or a change of helm. */
export function retainCourse(v: CourseView, draft: CourseDraft | undefined) {
  return draft &&
    draft.tide === v.tide &&
    draft.seat === v.me &&
    draft.owner === v.courseSeat &&
    draft.helm === v.helm &&
    availableCourse(v, draft.id)
    ? draft
    : undefined;
}

export function noSurvivingCourse(routes: GameView["routes"]) {
  return (
    routes.length > 0 &&
    routes.every(({ forecast }) => forecast.outcome === "lost")
  );
}

/** Keep the owner and irreversible losses visible while comparing courses. */
export function coursePrompt(v: GameView, route?: GameView["routes"][number]) {
  const owner = v.crew[v.courseSeat]?.name ?? "helm";
  const choosing = v.me === v.courseSeat;
  const title =
    route?.name ?? (choosing ? "Choose a course" : "Recommend to " + owner);
  const warning = noSurvivingCourse(v.routes)
    ? v.crew.length === 4
      ? "No course saves all four"
      : "No course saves all three"
    : "";
  const instruction = choosing
    ? v.me === v.helm
      ? "Compare courses"
      : "You hold the line"
    : "Flag for " + owner;
  if (!route)
    return {
      title,
      instruction,
      detail: [
        warning,
        v.practice?.hint ?? (commonMimicCourse(v) || v.forecast),
      ]
        .filter(Boolean)
        .join(". "),
    };
  const f = route.forecast;
  const risk = routeDanger(v, route);
  const water = v.crew.find((p) => p.seat === v.swimmer);
  const consequence =
    risk ||
    [
      f.hull === v.hull ? "Hull holds" : "Lose " + (v.hull - f.hull) + " hull",
      water ? water.name + " reaches " + f.cold[water.seat] + " cold" : "",
    ]
      .filter(Boolean)
      .join(" · ");
  const detail = [
    warning,
    consequence,
    f.ration
      ? "Gain " + f.ration + (f.ration === 1 ? " ration" : " rations")
      : "",
    f.rationSpent ? "Spend " + f.rationSpent + " held ration" : "",
    mimicCourse(v, route),
    f.braceUsed ? "Spend " + f.braceUsed + " brace" : "",
    f.finalePrepared ? "Crossing prepared" : "",
    route.breakdown.channelMarked ? "Mark safe channel" : "",
    !risk && route.id === "cut-gear" ? "Lose one hand slot permanently" : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return { title, instruction, detail };
}

export function courseAction(
  v: CourseView & { crew: readonly { seat: number; name: string }[] },
  draft: CourseDraft | undefined,
) {
  const valid = retainCourse(v, draft);
  const route = availableCourse(v, valid?.id ?? "");
  if (!route) return undefined;
  const owner = v.me === v.courseSeat;
  const danger = owner && Boolean(routeDanger(v, route));
  const inevitable = danger && noSurvivingCourse(v.routes);
  const lower = !owner && v.recommendations[v.me] === route.id;
  return {
    route,
    inevitable,
    kind: owner ? (danger ? "review" : "commit") : lower ? "lower" : "raise",
    label: owner
      ? danger
        ? inevitable
          ? "Review final order"
          : "Review fatal course"
        : "Set course"
      : lower
        ? "Lower flag"
        : "Raise flag",
    disabled: v.busy,
  } as const;
}

// The dialog is never authority. Revalidate the current draft, the fatal
// status and the stated inevitability before sending its explicit order.
export function confirmFatalCourse(
  v: CourseView & { crew: readonly { seat: number; name: string }[] },
  draft: CourseDraft | undefined,
  id: string,
  inevitable: boolean,
) {
  const action = courseAction(v, draft);
  return action?.kind === "review" &&
    !action.disabled &&
    action.route.id === id &&
    action.inevitable === inevitable
    ? action.route
    : undefined;
}

/** At settlement only the missing rig matters. Keep the full tool list in
 * Watch notes and derive the short plaque from the public tackle, not hands. */
export function lockedRequirementDetail(
  requirement: EncounterRequirement,
  sighting: GameView["sighting"],
) {
  const tackle = sighting?.tackle;
  if (requirement.id !== "pry" || !tackle) return requirement.detail;
  return [
    "Water rig · " + (tackle.line ? "set" : "missed"),
    "Raft rig · " + (tackle.hook ? "set" : "missed"),
    "Tools in Watch notes",
  ].join("\n");
}
