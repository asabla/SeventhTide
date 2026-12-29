import {
  characters,
  professions,
  professionRulesVersion,
  survivalRules,
  coldLimit,
  fourSailorVersion,
  type CharacterId,
} from "@seventh-tide/rules";

export function rescueObjective(rulesVersion: number) {
  return {
    destination:
      rulesVersion === fourSailorVersion
        ? "Bring all four sailors to the cutter · Tide VII: breakers, then crossing"
        : survivalRules({ rulesVersion })
          ? "Reach the rescue cutter with all three sailors · Tide VII: breakers, then crossing"
          : "Reach rescue with all three sailors · Seven tides",
    failure: `At the end of each watch: 0 hull or any sailor at ${coldLimit}+ cold ends the voyage.`,
    action:
      rulesVersion === fourSailorVersion
        ? "1 swimmer · 3 on raft · 1 play each · 2 spare brace for warmth"
        : rulesVersion >= professionRulesVersion
          ? "1 swimmer · 2 on raft · 1 play each per watch · Signature: 1 use · Profession: 2 uses per voyage"
          : "1 swimmer · 2 on raft · 1 play each per watch · Signature: 1 use per voyage",
  };
}

/** Only describe benefits which a sailor's printed actions actually provide. */
export function specialties(id: CharacterId, rulesVersion: number) {
  const signature = characters[id].signature;
  const actions =
    rulesVersion >= professionRulesVersion
      ? [signature, professions[id]]
      : [signature];
  const result: string[] = [];
  if (actions.some((a) => (a.hull ?? 0) > 0)) result.push("Repair");
  if (actions.some((a) => (a.brace ?? 0) > 0)) result.push("Brace");
  if (
    signature.sheltersSwimmer ||
    actions.some(
      (a) =>
        (a.cold ?? 0) < 0 || (a.swimmerCold ?? 0) < 0 || (a.raftCold ?? 0) < 0,
    )
  )
    result.push("Warmth");
  if (actions.some((a) => (a.food ?? 0) > 0 || (a.swimmerFood ?? 0) > 0))
    result.push("Supplies");
  return result;
}
