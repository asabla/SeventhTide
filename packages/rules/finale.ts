import type { CourseId, TideEvent } from "./navigation.ts";
export const finaleRulesVersion = 30;
export const finales = {
  "course-wreck": {
    approach: [
      "The iron breakwater",
      "Two brace can secure the old tow cable. The swimmer may bypass the iron.",
      "A rusted tow cable lies within reach. Brace through the breakwater with two brace to secure it.",
      3,
      1,
    ],
    crossing: [
      "The tow cable",
      "The cutter lies beyond the iron. The secured cable offers another crossing.",
      "The cutter's lantern shines across the rusted ribs.",
      4,
      2,
    ],
    method: "Secure the tow cable",
    ready: "Tow cable secured",
    condition: "Hull route with 2 brace",
    route: "Ride the tow cable",
    detail: "Lose 1 hull. The swimmer takes 1 less exposure cold.",
    cost: { hull: 1, ration: 0, brace: 0, relief: 1 },
  },
  "course-refuge": {
    approach: [
      "The false light",
      "Send the swimmer with at least one brace to find the true signal.",
      "A lantern moves in the drowned signal station. Send the swimmer with one brace to find the cutter's true light.",
      2,
      1,
    ],
    crossing: [
      "The cutter's signal",
      "The true signal offers a crossing for one held swimmer ration.",
      "The cutter signals through the fog. The crew must choose the final crossing.",
      3,
      2,
    ],
    method: "Find the true signal",
    ready: "True signal found",
    condition: "Swimmer route with 1 brace",
    route: "Answer the true signal",
    detail: "Spend 1 held swimmer ration. Take 2 less swimmer exposure cold.",
    cost: { hull: 0, ration: 1, brace: 0, relief: 2 },
  },
  "course-open": {
    approach: [
      "The long swell",
      "Send the swimmer to time the swell. The raft can also ride it out.",
      "Long waves hide the cutter. The swimmer can time the current.",
      3,
      1,
    ],
    crossing: [
      "The final current",
      "Spend two brace to ride the current if the swimmer timed the swell.",
      "The current surges towards the cutter. One last crossing remains.",
      5,
      1,
    ],
    method: "Time the swell",
    ready: "Swell timed",
    condition: "Swimmer route",
    route: "Ride the current",
    detail:
      "Spend 2 brace. The swimmer takes 1 less exposure cold. Only spare brace shelters the raft.",
    cost: { hull: 0, ration: 0, brace: 2, relief: 1 },
  },
} as const satisfies Record<
  CourseId,
  {
    approach: TideEvent;
    crossing: TideEvent;
    method: string;
    ready: string;
    condition: string;
    route: string;
    detail: string;
    cost: { hull: number; ration: number; brace: number; relief: number };
  }
>;
export function finaleIn(s: {
  rulesVersion?: number | undefined;
  course?: CourseId | undefined;
}) {
  return (s.rulesVersion ?? 1) >= finaleRulesVersion && s.course
    ? finales[s.course]
    : undefined;
}
export function preparesFinale(
  course: CourseId | undefined,
  move: string,
  guard: number,
) {
  return course === "course-wreck"
    ? move === "hull" && guard >= 2
    : course === "course-refuge"
      ? move === "dive" && guard >= 1
      : course === "course-open" && move === "dive";
}
export function finaleAvailable(
  course: CourseId | undefined,
  prepared: boolean,
  guard: number,
  ration: number,
) {
  if (!course || !prepared) return false;
  const cost = finales[course].cost;
  return guard >= cost.brace && ration >= cost.ration;
}
