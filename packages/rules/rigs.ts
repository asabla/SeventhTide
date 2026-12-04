export const rigRulesVersion = 29;
export const rigs = {
  ribs: {
    name: "Copper ribs",
    detail: "Absorb 1 hull damage each watch. Not cuts or creature attacks.",
    short: "−1 hull damage",
  },
  screen: {
    name: "Lee screen",
    detail: "Stop late storm raft cold. Spare brace still gives warmth.",
    short: "Stops raft cold",
  },
  basket: {
    name: "Salvage cradle",
    detail: "Recover 1 extra ration on routes that recover supplies.",
    short: "+1 recovered ration",
  },
} as const;
export type RigId = keyof typeof rigs;
export const rigIds: readonly RigId[] = ["ribs", "screen", "basket"];
export function isRig(value: unknown): value is RigId {
  return typeof value === "string" && rigIds.some((id) => id === value);
}
export function installedRig(state: {
  rulesVersion?: number;
  rig?: RigId | undefined;
}) {
  return (state.rulesVersion ?? 1) >= rigRulesVersion ? state.rig : undefined;
}
export function rigAvailable(
  version: number,
  installed: RigId | undefined,
  ration: number,
) {
  return version >= rigRulesVersion && !installed && ration >= 1;
}
export function rigBenefit(
  rig: RigId | undefined,
  damage: number,
  rest: number,
  ration: number,
) {
  return {
    hull: Number(rig === "ribs" && damage > 0),
    shelter: Number(rig === "screen" && rest < 0),
    ration: Number(rig === "basket" && ration > 0),
  };
}
