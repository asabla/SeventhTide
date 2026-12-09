import {
  challengeInfo,
  courseCreature,
  courses,
  creatureRulesVersion,
  finaleRulesVersion,
  finales,
  type CourseId,
} from "@seventh-tide/rules";
import type { GameView } from "./model.ts";

const tradeoffs = {
  "course-wreck": {
    benefit: "Hulk dive: +2 rations",
    risk: "Heavy hull pressure",
  },
  "course-refuge": {
    benefit: "Lee shelter: warm raft crew",
    risk: "No supplies in the shallows",
  },
  "course-open": {
    benefit: "Mark the channel early",
    risk: "Few supplies; heavy squall",
  },
} satisfies Record<CourseId, { benefit: string; risk: string }>;

/** The public chart describes mechanics, never the seed's encounter order. */
export function bearingReadings(version: number) {
  return courses.map((course) => {
    const creature =
      version >= creatureRulesVersion ? courseCreature(course.id) : undefined;
    const finale =
      version >= finaleRulesVersion ? finales[course.id] : undefined;
    const cost = finale?.cost;
    const payment = cost
      ? cost.hull
        ? `Lose ${cost.hull} hull`
        : cost.ration
          ? `Spend ${cost.ration} held swimmer ration`
          : `Spend ${cost.brace} brace`
      : undefined;
    return {
      id: course.id,
      name: course.name,
      bearing: course.bearing,
      ...tradeoffs[course.id],
      creature,
      counter: creature
        ? `${creature.brace} brace or raft ${creature.counterName}`
        : "1 brace or raft Wreck bell",
      preparation: finale?.condition,
      payment,
      relief: cost ? `−${cost.relief} swimmer exposure cold` : undefined,
    };
  });
}

export function bearingCharterWarning(
  view: Pick<GameView, "challengeId">,
  selected: string | undefined,
) {
  const charter = challengeInfo(view.challengeId);
  return charter && selected && selected !== charter.course
    ? `${charter.name} cannot be met on this bearing. Rescue is still possible.`
    : undefined;
}
