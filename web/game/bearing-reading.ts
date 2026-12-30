import { crossingPayment } from "../finale-reading.ts";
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
    benefit: "Dive for 2 rations",
    risk: "Risk heavy hull damage",
  },
  "course-refuge": {
    benefit: "Shelter warms the raft crew",
    risk: "No supplies in the shallows",
  },
  "course-open": {
    benefit: "Mark the channel early",
    risk: "Heavy squall, few supplies",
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
    const payment = cost ? crossingPayment(cost) : undefined;
    return {
      id: course.id,
      name: course.name,
      bearing: course.bearing,
      ...tradeoffs[course.id],
      creature,
      counter: creature
        ? `${creature.brace} brace or play ${creature.counterName} on the raft`
        : "1 brace or play Wreck bell on the raft",
      preparation: finale?.condition,
      payment,
      relief: cost ? `−${cost.relief} swimmer cold` : undefined,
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

/** Open the book at the landmark under inspection, even for an observing seat. */
export function bearingNotes(
  version: number,
  selected: string,
  course?: CourseId,
) {
  return bearingReadings(version)
    .toSorted((a, b) => Number(b.id === selected) - Number(a.id === selected))
    .map((b) => ({
      title: (b.id === course ? "Our course · " : "") + b.name,
      notes: [
        b.benefit,
        b.risk,
        [
          b.creature && b.creature.name + " ·",
          b.creature?.threat,
          "Use " + b.counter + ".",
        ]
          .filter(Boolean)
          .join(" "),
        ...(b.preparation && b.payment && b.relief
          ? [
              `Prepare at the breakers · ${b.preparation}. Optional crossing · ${b.payment} for ${b.relief}.`,
            ]
          : []),
      ],
    }));
}
