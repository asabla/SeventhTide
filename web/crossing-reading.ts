import {
  finaleIn,
  lastWatch,
  type CourseId,
  type EncounterRequirement,
  type ResourceChange,
} from "@seventh-tide/rules";

/** Both clients expose these public stocks; no hand or future draw is read. */
interface CrossingPosition {
  rulesVersion?: number | undefined;
  course?: CourseId | undefined;
  tide: number;
  finalePrepared?: true | undefined;
  swimmer: number | null;
  crew: readonly { name: string; food?: number; ration?: number }[];
  guard?: number;
  brace?: number;
}
export interface CrossingReading {
  id: string;
  name: string;
  shortName: string;
  marker: "anchor" | "water" | "brace" | "ration" | "hull";
  state: EncounterRequirement["state"];
  detail: string;
  status: string;
  compact: string;
}

function paymentStock(
  position: CrossingPosition,
  cost: { ration: number; brace: number },
) {
  const sailor =
    position.swimmer === null ? undefined : position.crew[position.swimmer];
  const held = cost.ration
    ? (sailor?.ration ?? sailor?.food ?? 0)
    : position.swimmer === null
      ? 0
      : (position.brace ?? position.guard ?? 0);
  return {
    held,
    required: cost.ration || cost.brace,
    resource: cost.ration ? ("ration" as const) : ("brace" as const),
    label: (amount: number) =>
      cost.ration
        ? `${sailor?.name ?? "Swimmer"} · ${amount}/${cost.ration} held ration`
        : `Brace ${amount}/${cost.brace}`,
  };
}

/** An immediate preview of one authorized local play. It does not promise the
 * future course or assume the remaining crew's actions. */
export function crossingPaymentPreview(
  position: CrossingPosition,
  changes: readonly ResourceChange[],
) {
  const finale = finaleIn(position);
  if (
    position.tide !== 8 ||
    !position.finalePrepared ||
    position.swimmer === null ||
    !finale ||
    !(finale.cost.ration || finale.cost.brace)
  )
    return undefined;
  const stock = paymentStock(position, finale.cost);
  const delta = changes.reduce(
    (sum, change) =>
      sum +
      (change.resource === stock.resource &&
      change.sailor === (stock.resource === "ration" ? position.swimmer : null)
        ? change.amount
        : 0),
    0,
  );
  if (!delta) return undefined;
  const after = stock.held + delta;
  const missing = Math.max(0, stock.required - after);
  return {
    text: `${stock.label(after)} · ${missing ? "need " + missing : "payment met"}`,
    met: missing === 0,
  };
}

/** Availability comes from the authoritative public requirements. We only
 * explain the amount missing from the public instruments; a legal course
 * can still be fatal. Boarding does not reserve a sailor or their supplies. */
export function crossingReadings(
  position: CrossingPosition,
  requirements: readonly EncounterRequirement[],
): CrossingReading[] {
  if (position.tide !== lastWatch({ rulesVersion: position.rulesVersion ?? 1 }))
    return [];
  const finale = finaleIn(position);
  return requirements.flatMap((requirement): CrossingReading[] => {
    const { id, name, state } = requirement;
    const base = { id, name, state };
    if (id === "channel")
      return [
        {
          ...base,
          shortName: "Marked channel",
          marker: "anchor",
          detail:
            state === "ready"
              ? "Channel marked earlier"
              : "Channel not marked earlier",
          status: state === "ready" ? "AVAILABLE" : "EARLIER MARK MISSED",
          compact: state === "ready" ? "Marked earlier" : "Earlier mark missed",
        },
      ];
    if (id === "echo-crossing")
      return [
        {
          ...base,
          shortName: "Creature crossing",
          marker: "water",
          detail: state === "ready" ? "Creature diverted" : requirement.detail,
          status:
            state === "ready"
              ? "AVAILABLE"
              : state === "pending"
                ? "COUNTER THIS WATCH"
                : "RAFT COUNTER MISSED",
          compact:
            state === "ready"
              ? "Creature diverted"
              : state === "pending"
                ? requirement.detail
                : "Raft counter missed",
        },
      ];
    if (id !== "finale" || !finale) return [];
    const cost = finale.cost;
    const marker = cost.ration ? "ration" : cost.brace ? "brace" : "hull";
    const common = { ...base, shortName: "Prepared crossing", marker } as const;
    if (!position.finalePrepared)
      return [
        {
          ...common,
          detail: "Preparation missed at breakers",
          status: "APPROACH MISSED",
          compact: "Preparation missed at breakers",
        },
      ];
    if (cost.ration && position.swimmer === null)
      return [
        {
          ...common,
          detail: `Swimmer needs ${cost.ration} held ration`,
          status: "ASSIGN SWIMMER",
          compact: `Swimmer needs ${cost.ration} held ration`,
        },
      ];
    if (cost.ration || cost.brace) {
      const { held, required, resource, label } = paymentStock(position, cost);
      const missing = Math.max(0, required - held);
      const stock = label(held);
      const status =
        state === "ready"
          ? "AVAILABLE"
          : `NEED ${missing} ${resource.toUpperCase()}`;
      return [
        {
          ...common,
          detail: stock,
          status,
          compact:
            state === "ready"
              ? `${stock} · spend ${required}`
              : `${stock} · need ${missing}`,
        },
      ];
    }
    return [
      {
        ...common,
        detail: `Lose ${cost.hull} hull on the course`,
        status: state === "ready" ? "AVAILABLE" : "UNAVAILABLE",
        compact: `−${cost.hull} hull · −${cost.relief} exposure`,
      },
    ];
  });
}
