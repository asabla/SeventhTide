import {
  baseExposure,
  finaleIn,
  type CourseId,
  type EncounterRequirement,
  type TideRoute,
} from "@seventh-tide/rules";

interface FinalePosition {
  rulesVersion?: number | undefined;
  course?: CourseId | undefined;
  tide: number;
  finalePrepared?: true | undefined;
}

export function crossingPayment(cost: {
  hull: number;
  ration: number;
  brace: number;
}) {
  return cost.hull
    ? `Lose ${cost.hull} hull`
    : cost.ration
      ? `Spend ${cost.ration} held swimmer ration`
      : `Spend ${cost.brace} brace`;
}

/** Public information only. A requirement is not a commitment: readiness
 * cannot promise the choice or survival. Only a settled approach carries over. */
export function finaleReading(
  position: FinalePosition,
  requirements: readonly EncounterRequirement[],
) {
  const finale = finaleIn(position);
  if (!finale || (position.tide !== 7 && position.tide !== 8)) return undefined;
  const approach = position.tide === 7;
  const prepared = position.finalePrepared === true;
  const condition = requirements.find(({ id }) => id === "prepare");
  const crossing = requirements.find(({ id }) => id === "finale");
  const ready = approach ? condition?.state === "ready" : prepared;
  const missed = !approach && !prepared;
  const status = approach
    ? ready
      ? "CAN PREPARE"
      : condition?.state === "locked"
        ? "REQUIREMENT MISSED"
        : "PREPARE"
    : prepared
      ? "PREPARED"
      : "NOT PREPARED";
  const payment = crossingPayment(finale.cost);
  const relief = `−${finale.cost.relief} exposure cold`;
  return {
    approach,
    ready,
    missed,
    status,
    preparation: approach
      ? finale.method
      : prepared
        ? finale.ready
        : "No preparation",
    condition: approach
      ? finale.condition
      : prepared
        ? "Carried to this watch"
        : "Ordinary courses remain",
    crossing: finale.route,
    crossingExposure: baseExposure({
      rulesVersion: position.rulesVersion ?? 1,
      tide: 8,
    }),
    compactPayment: finale.cost.hull
      ? `−${finale.cost.hull} hull`
      : finale.cost.ration
        ? `−${finale.cost.ration} held swimmer ration`
        : `−${finale.cost.brace} brace`,
    compactRelief: `−${finale.cost.relief} exposure`,
    payment,
    relief,
    crossingStatus: approach
      ? "OPTIONAL NEXT WATCH"
      : missed
        ? "APPROACH MISSED"
        : crossing?.state === "ready"
          ? "COST MET"
          : crossing?.state === "locked"
            ? "COST NOT MET"
            : "MEET COST THIS WATCH",
    // Brace is a watch resource. The swimmer may change after the approach.
    transition: "Brace resets · choose swimmer again",
  };
}

export function approachCourseReading(
  position: FinalePosition,
  route: TideRoute,
) {
  if (position.tide !== 7 || !finaleIn(position)) return undefined;
  if (route.forecast.outcome === "lost") return "Voyage lost · no preparation";
  if (route.forecast.outcome !== "board") return undefined;
  return route.forecast.finalePrepared
    ? "Prepares crossing"
    : "Survives · no preparation";
}
