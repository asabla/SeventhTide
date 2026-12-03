export const needSignals = ["warmth", "brace", "ration"] as const;
export const planSignals = ["repair", "guard", "warm"] as const;
export const crewSignals = [...needSignals, ...planSignals] as const;
export type CrewSignal = (typeof crewSignals)[number];

export const signalLabels: Record<CrewSignal, string> = {
  warmth: "Need warmth",
  brace: "Need brace",
  ration: "Can share a ration",
  repair: "Plan to repair",
  guard: "Plan to brace",
  warm: "Plan to warm",
};
export const signalMarkers: Record<CrewSignal, string> = {
  warmth: "cold",
  brace: "brace",
  ration: "ration",
  repair: "hull",
  guard: "brace",
  warm: "cold",
};
export function isCrewSignal(value: unknown): value is CrewSignal {
  return crewSignals.some((signal) => signal === value);
}
export function isPlanSignal(
  value: unknown,
): value is (typeof planSignals)[number] {
  return planSignals.some((signal) => signal === value);
}
