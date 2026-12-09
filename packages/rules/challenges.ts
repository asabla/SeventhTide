import type { CourseId } from "./navigation.ts";
import type { Phase, TideResult } from "./voyage.ts";
export const challenges = [
  {
    id: "ironbound",
    name: "Ironbound",
    seed: 1013904226,
    stormSeed: 591706100,
    counterSeed: 591706100,
    identitySeed: 591706100,
    course: "course-wreck",
    objective: "Reach the cutter with at least 4 hull.",
    description: "The wreckage field tests every seam and timber.",
  },
  {
    id: "warm-hands",
    name: "All hands warm",
    seed: 1401181143,
    stormSeed: 3816266512,
    counterSeed: 2697598659,
    identitySeed: 1366259934,
    course: "course-refuge",
    objective: "Rescue all three with at most 3 cold each.",
    description:
      "The lantern shoal offers shelter, but ration stocks are precious.",
  },
  {
    id: "last-current",
    name: "The last current",
    seed: 922480359,
    stormSeed: 2584593343,
    counterSeed: 2584593343,
    identitySeed: 2584593343,
    course: "course-open",
    objective: "Time the swell and rescue the crew using Ride the current.",
    description:
      "The open Atlantic demands preparation and a perfectly timed crossing.",
  },
] as const satisfies readonly {
  id: string;
  name: string;
  seed: number;
  stormSeed: number;
  counterSeed: number;
  identitySeed: number;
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
// The deal belongs to the rules version. Old saves and rooms retain their original deal.
export function challengeSeed(
  id: ChallengeId | null | undefined,
  version: number,
) {
  const c = challengeInfo(id);
  return version >= 34
    ? c?.identitySeed
    : version >= 33
      ? c?.counterSeed
      : version >= 31
        ? c?.stormSeed
        : c?.seed;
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
    tideResult: { route: Pick<TideResult["route"], "kind"> } | null;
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
