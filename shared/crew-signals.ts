export const needSignals = ["warmth", "brace", "ration"] as const;
export const planSignals = ["repair", "guard", "warm", "counter"] as const;
export const crewSignals = [...needSignals, ...planSignals] as const;
export type CrewSignal = (typeof crewSignals)[number];

export const signalLabels: Record<CrewSignal, string> = {
  warmth: "Need warmth",
  brace: "Need brace",
  ration: "Can share a ration",
  repair: "Plan to repair",
  guard: "Plan to brace",
  warm: "Plan to warm",
  counter: "Plan to counter",
};
export const signalMarkers: Record<CrewSignal, string> = {
  warmth: "cold",
  brace: "brace",
  ration: "ration",
  repair: "hull",
  guard: "brace",
  warm: "cold",
  counter: "water",
};
export function isCrewSignal(value: unknown): value is CrewSignal {
  return crewSignals.some((signal) => signal === value);
}
export function isPlanSignal(
  value: unknown,
): value is (typeof planSignals)[number] {
  return planSignals.some((signal) => signal === value);
}

export const intentPositions = ["either", "raft", "water"] as const;
export type IntentPosition = (typeof intentPositions)[number];
export interface CrewIntent {
  signal: CrewSignal;
  position: IntentPosition;
  target: number | null;
}

export function canTarget(signal: CrewSignal) {
  return signal === "warm" || signal === "ration";
}
export function isCrewIntent(value: unknown, size = 3): value is CrewIntent {
  if (
    typeof value !== "object" ||
    value === null ||
    !("signal" in value) ||
    !("position" in value) ||
    !("target" in value)
  )
    return false;
  const intent = value;
  return (
    isCrewSignal(intent.signal) &&
    intentPositions.some((position) => position === intent.position) &&
    (intent.target === null ||
      (canTarget(intent.signal) &&
        typeof intent.target === "number" &&
        Number.isInteger(intent.target) &&
        intent.target >= 0 &&
        intent.target < size))
  );
}
export function readCrewIntent(value: unknown, size = 3): CrewIntent | null {
  return isCrewIntent(value, size)
    ? value
    : isCrewSignal(value)
      ? { signal: value, position: "either", target: null }
      : null;
}
export function intentLabel(
  intent: CrewIntent,
  crew: readonly { name: string }[],
  compact = false,
) {
  const target = intent.target === null ? undefined : crew[intent.target]?.name;
  const label = target
    ? intent.signal === "ration"
      ? `Offer ration to ${target}`
      : `Plan warmth for ${target}`
    : signalLabels[intent.signal];
  const position =
    intent.position === "either"
      ? ""
      : compact
        ? ` · ${intent.position}`
        : ` from the ${intent.position}`;
  return label + position;
}

export function visibleIntent(
  intent: CrewIntent | null,
  phase: string,
  swimmer: number | null,
  acted: readonly number[],
  seat: number,
) {
  if (!intent || !["board", "cards", "event"].includes(phase)) return null;
  if (
    (isPlanSignal(intent.signal) ||
      (intent.signal === "ration" &&
        (intent.target !== null || intent.position !== "either"))) &&
    phase !== "board" &&
    acted.includes(seat)
  )
    return null;
  if (
    phase !== "board" &&
    intent.position !== "either" &&
    intent.position !== (seat === swimmer ? "water" : "raft")
  )
    return null;
  return intent;
}
