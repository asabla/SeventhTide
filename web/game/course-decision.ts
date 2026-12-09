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

/** Use a short instruction rather than repeat a long route name. The plate
 * and explicit order already identify the route. Keep fatality visible while
 * a guest previews or flags a course. */
export function coursePrompt(
  v: Pick<CourseView, "routes" | "me" | "courseSeat" | "helm">,
  owner: string,
  state: "choose" | "preview" | "selected",
) {
  const prefix = noSurvivingCourse(v.routes)
    ? "No course saves all three · "
    : "";
  if (v.me !== v.courseSeat)
    return (
      prefix + (state === "selected" ? "Flag for " : "Recommend to ") + owner
    );
  if (state === "preview") return prefix + "Preview course";
  if (state === "selected") return prefix + "Course selected";
  return (
    prefix +
    (v.courseSeat === v.helm
      ? "Choose course"
      : "You hold the line · Choose course")
  );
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
