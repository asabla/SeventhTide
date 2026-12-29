import { fourSailorVersion } from "@seventh-tide/rules";
import {
  baseExposure,
  finales,
  lastWatch,
  raftRecovery,
  rigs,
  stormWatch,
  stormRulesVersion,
  survivalRules,
  tideName,
  type TideResult,
  type Voyage,
  type WatchReceipt,
} from "@seventh-tide/rules";
import { courseReadings } from "./course-reading.ts";

export const signedDelta = (amount: number) =>
  amount < 0 ? `−${-amount}` : amount > 0 ? `+${amount}` : "0";

export function watchReceiptReadings(
  receipt: WatchReceipt,
  result: TideResult,
  crew: readonly { name: string }[],
) {
  const { opening, before, after, breakdown, recoverySpent } = receipt;
  const rows = crew.map(({ name }, seat) => {
    const start = opening.crew[seat];
    const end = after.crew[seat];
    const onDeck = before.crew[seat];
    const cold = (end?.cold ?? 0) - (start?.cold ?? 0);
    const ration = (end?.ration ?? 0) - (start?.ration ?? 0);
    return {
      name,
      seat,
      cold,
      ration,
      openingCold: start?.cold ?? 0,
      afterCold: end?.cold ?? 0,
      openingRation: start?.ration ?? 0,
      afterRation: end?.ration ?? 0,
      settlementCold: (end?.cold ?? 0) - (onDeck?.cold ?? 0),
      settlementRation: (end?.ration ?? 0) - (onDeck?.ration ?? 0),
    };
  });
  const approach =
    result.tide === 7
      ? Object.values(finales).find(
          (finale) => finale.approach[0] === result.event,
        )
      : undefined;
  return {
    preparation: approach
      ? result.finalePrepared
        ? approach.ready
        : "No preparation secured"
      : undefined,
    title: `${tideName(result.tide)} · ${result.event}`,
    course: result.choice,
    hull: `Hull ${opening.hull} → ${after.hull} · ${signedDelta(after.hull - opening.hull)} net`,
    hullSettlement: `Course hull ${before.hull} → ${after.hull} · ${before.hull - after.hull} lost`,
    brace: `Brace ${before.brace} → 0 · ${breakdown.blocked} blocked · ${breakdown.braceSpent} spent`,
    rows,
    details: [
      ...courseReadings(breakdown),
      ...(recoverySpent
        ? [
            {
              marker: "ration",
              text: `Fitted ${result.route.kind === "haul-locker" && result.route.rigFitted ? rigs[result.route.rigFitted].name : "rig"} · ${recoverySpent} held ration spent`,
            },
          ]
        : []),
    ],
  };
}

type WeatherPosition = Pick<Voyage, "rulesVersion" | "tide" | "rig">;

/** Baselines only; the hidden next encounter and unplayed protection are
 * never used in a weather outlook. */
export function weatherOutlook(position: WeatherPosition) {
  if (!survivalRules(position)) return null;
  const next = { ...position, tide: position.tide + 1 };
  const storm = stormWatch(position);
  const final = lastWatch(position);
  const changes = (tide: number) =>
    tide === storm ||
    tide === final ||
    (position.rulesVersion === fourSailorVersion && tide === 6);
  const atChange = changes(position.tide);
  const beforeChange = changes(next.tide);
  if (!atChange && !beforeChange) return null;
  const target = beforeChange ? next : position;
  const exposure = baseExposure(target);
  const raftCold = -raftRecovery({ ...target, guard: 0 });
  const crossing = target.tide === final;
  return {
    raftCold,
    short: `${crossing ? "CROSSING" : "STORM"} ${beforeChange ? "NEXT" : "HERE"} · WATER +${exposure}${raftCold > 0 ? " · RAFT +1 EXPOSED" : ""}`,
    detail: `${beforeChange ? "Next watch" : "This watch"}: swimmer +${exposure} base cold · ${raftCold > 0 ? "raft +1 cold without shelter" : "raft cold holds without spare brace"}${crossing || (position.rulesVersion ?? 1) < stormRulesVersion ? "" : " · ordinary swells may add 1 hull pressure"}.`,
  };
}
