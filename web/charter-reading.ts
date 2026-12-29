import {
  challengeInfo,
  challengeOutcome,
  courseInfo,
  finales,
  type ChallengeId,
  type ChallengeOutcome,
  type CourseId,
  type TideRoute,
} from "@seventh-tide/rules";

interface CharterPosition {
  tide: number;
  course?: CourseId | undefined;
  finalePrepared?: true | undefined;
  crew: readonly { name: string }[];
}

interface CharterResult {
  watch: number;
  course?: CourseId | undefined;
  hull: number;
  cold: readonly number[];
  prepared: boolean;
  usedFinale: boolean;
  rescued: boolean;
}

/** The permanent objective is public. A committed wrong bearing cannot be
 * corrected later, but it does not prohibit rescue or any legal course. */
export function charterObjective(
  id: ChallengeId | undefined,
  course: CourseId | undefined,
) {
  const charter = challengeInfo(id);
  if (!charter) return undefined;
  const wrongBearing = course !== undefined && course !== charter.course;
  return {
    name: charter.name,
    objective: charter.objective,
    bearing: courseInfo(charter.course)?.name ?? "",
    short:
      charter.id === "ironbound"
        ? "Rescue · Hull ≥ 4"
        : charter.id === "warm-hands"
          ? "Rescue · All cold ≤ 3"
          : "Rescue · Ride the current",
    wrongBearing,
  };
}

function resultDetail(
  id: ChallengeId,
  status: ChallengeOutcome,
  result: CharterResult,
  crew: CharterPosition["crew"],
) {
  const charter = charterObjective(id, result.course);
  if (!charter || status === "pending") return undefined;
  const met = status === "met";
  const detail = charter.wrongBearing
    ? `Requires ${charter.bearing}; sailed ${courseInfo(result.course)?.name ?? "another bearing"}.`
    : !result.course && !result.rescued
      ? "Voyage ended before a bearing was set."
      : id === "ironbound"
        ? `Final hull ${result.hull}/5 · requires 4 or more.`
        : id === "warm-hands"
          ? result.cold.some((cold) => cold > 3)
            ? `${result.cold.flatMap((cold, i) => (cold > 3 ? [`${crew[i]?.name ?? "Sailor"} ${cold}`] : [])).join(", ")} cold · maximum 3 each.`
            : crew.length === 4
              ? "All four at 3 cold or less."
              : "All three at 3 cold or less."
          : result.watch < 7
            ? "Voyage ended before the breakers."
            : !result.prepared
              ? "Swell not timed at the breakers."
              : !result.usedFinale
                ? "Swell timed; Ride the current not taken."
                : "Swell timed and Ride the current taken.";
  return {
    name: charter.name,
    met,
    status: met ? "Charter met" : "Charter not met",
    detail: (!result.rescued ? "Rescue required. " : "") + detail,
  };
}

/** Only settled end forecasts count. Never predict success from partial plays,
 * hidden cards or a course which merely survives to another watch. */
export function charterRouteReading(
  id: ChallengeId | undefined,
  position: CharterPosition,
  route: TideRoute,
) {
  if (
    !id ||
    (route.forecast.outcome !== "won" && route.forecast.outcome !== "lost")
  )
    return undefined;
  const result = {
    course: position.course,
    watch: position.tide,
    hull: route.forecast.hull,
    cold: route.forecast.cold,
    prepared: Boolean(position.finalePrepared || route.forecast.finalePrepared),
    usedFinale: route.id === "finale",
    rescued: route.forecast.outcome === "won",
  };
  const status = challengeOutcome(id, {
    phase: route.forecast.outcome,
    course: result.course,
    hull: result.hull,
    crew: result.cold.map((cold) => ({ cold })),
    ...(result.prepared ? { finalePrepared: true } : {}),
    tideResult: result.usedFinale ? { route: { kind: "finale" } } : null,
  });
  return resultDetail(id, status, result, position.crew);
}

/** Archived journal entries retain the original charter status. The public
 * settlement fields explain it without replaying or changing the old rules. */
export function charterSettlement(
  report: {
    challengeId?: ChallengeId;
    challengeStatus?: ChallengeOutcome;
    outcome: string;
    watch: number;
    course?: CourseId;
    hull: number;
    cold: readonly number[];
    prepared: boolean;
    choice: string;
  },
  crew: CharterPosition["crew"],
) {
  if (!report.challengeId || !report.challengeStatus) return undefined;
  return resultDetail(
    report.challengeId,
    report.challengeStatus,
    {
      course: report.course,
      watch: report.watch,
      hull: report.hull,
      cold: report.cold,
      prepared: report.prepared,
      usedFinale: report.choice === finales["course-open"].route,
      rescued: report.outcome === "rescued",
    },
    crew,
  );
}
