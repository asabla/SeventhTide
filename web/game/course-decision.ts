import type { GameView } from "./model.ts";
import { routeDanger } from "./model.ts";

type CourseView = Pick<
  GameView,
  | "mode"
  | "tide"
  | "me"
  | "courseSeat"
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
  return { id, tide: v.tide, seat: v.me, owner: v.courseSeat };
}

/** Keep a local draft through recommendation polls, not across watches or a change of helm. */
export function retainCourse(v: CourseView, draft: CourseDraft | undefined) {
  return draft &&
    draft.tide === v.tide &&
    draft.seat === v.me &&
    draft.owner === v.courseSeat &&
    availableCourse(v, draft.id)
    ? draft
    : undefined;
}

export function courseAction(
  v: CourseView & Pick<GameView, "crew">,
  draft: CourseDraft | undefined,
) {
  const valid = retainCourse(v, draft);
  const route = availableCourse(v, valid?.id ?? "");
  if (!route) return undefined;
  const owner = v.me === v.courseSeat;
  const danger = owner && Boolean(routeDanger(v, route));
  const lower = !owner && v.recommendations[v.me] === route.id;
  return {
    route,
    kind: owner ? (danger ? "review" : "commit") : lower ? "lower" : "raise",
    label: owner
      ? danger
        ? "Review fatal course"
        : "Set course"
      : lower
        ? "Lower flag"
        : "Raise flag",
    disabled: v.busy,
  } as const;
}
