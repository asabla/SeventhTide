import type { CourseId } from "./navigation.ts";
import type { Phase, TideResult } from "./voyage.ts";
export const challenges = [
  {
    id: "ironbound",
    name: "Ironbound",
    seed: 1013904226,
    course: "course-wreck",
    objective: "Reach the cutter with at least 4 hull.",
    description: "The wreckage field tests every seam and timber.",
  },
  {
    id: "warm-hands",
    name: "All hands warm",
    seed: 1401181143,
    course: "course-refuge",
    objective: "Rescue all three with at most 3 cold each.",
    description:
      "The lantern shoal offers shelter, but ration stocks are precious.",
  },
  {
    id: "last-current",
    name: "The last current",
    seed: 922480359,
    course: "course-open",
    objective: "Time the swell and rescue the crew using Ride the current.",
    description:
      "The open Atlantic demands preparation and a perfectly timed crossing.",
  },
] as const satisfies readonly {
  id: string;
  name: string;
  seed: number;
  course: CourseId;
  objective: string;
  description: string;
}[];
export type ChallengeId = (typeof challenges)[number]["id"];
export function isChallenge(value: unknown): value is ChallengeId {
  return challenges.some(({ id }) => id === value);
}
export function challengeInfo(id: ChallengeId | null | undefined) {
  return challenges.find((c) => c.id === id);
}
export type ChallengeOutcome = "pending" | "met" | "failed";
export function challengeOutcome(
  id: ChallengeId,
  state: {
    phase: Phase;
    course?: CourseId | undefined;
    hull: number;
    crew: readonly { cold: number }[];
    finalePrepared?: true | undefined;
    tideResult: TideResult | null;
  },
): ChallengeOutcome {
  const challenge = challengeInfo(id);
  if (state.phase !== "won" && state.phase !== "lost") return "pending";
  if (state.phase !== "won" || state.course !== challenge?.course)
    return "failed";
  const met =
    id === "ironbound"
      ? state.hull >= 4
      : id === "warm-hands"
        ? state.crew.every((p) => p.cold <= 3)
        : Boolean(
            state.finalePrepared && state.tideResult?.route.kind === "finale",
          );
  return met ? "met" : "failed";
}
