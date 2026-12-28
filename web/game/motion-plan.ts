import type { CrewPlay, ResourceChange } from "@seventh-tide/rules";
import { RAIL, rosterY } from "./layout.ts";
import type { GameView } from "./model.ts";

/** Only new, public plays from the same tide receive an arrival animation. */
export function newPublicPlay(
  prior: GameView | undefined,
  current: GameView,
  play: CrewPlay,
): boolean {
  return Boolean(
    prior &&
    prior.tide === current.tide &&
    (prior.mode === "cards" || prior.mode === "event") &&
    !prior.plays.some((old) => old.actor === play.actor && old.id === play.id),
  );
}

/** Resource feedback lands on the public instrument affected by the play. */
export function resourceImpact(change: ResourceChange, local = 0) {
  if (!change.amount) return undefined;
  const y = rosterY(local, change.sailor ?? local);
  const destination =
    change.resource === "hull"
      ? { x: RAIL.hull.x, y: RAIL.hull.y }
      : change.resource === "brace"
        ? { x: RAIL.brace.x, y: RAIL.brace.y }
        : { x: change.resource === "cold" ? 192 : 305, y: y + 8 };
  const favorable =
    change.resource === "cold" ? change.amount < 0 : change.amount > 0;
  return { destination, favorable };
}

/** Settlement is emitted only once when a confirmed event becomes its result. */
export function newTideResult(prior: GameView | undefined, now: GameView) {
  const r = now.result;
  return prior &&
    ["board", "cards", "event"].includes(prior.mode) &&
    now.mode !== "event" &&
    r?.tide === prior.tide &&
    prior.result?.tide !== r.tide
    ? r
    : undefined;
}

export function settlementChanges(
  prior: GameView | undefined,
  now: GameView,
): ResourceChange[] {
  if (!prior || !newTideResult(prior, now)) return [];
  const receipt = now.receipt?.tide === now.result?.tide ? now.receipt : null;
  const before = receipt?.before;
  const after = receipt?.after;
  const changes: ResourceChange[] = [
    {
      resource: "hull",
      sailor: null,
      amount: (after?.hull ?? now.hull) - (before?.hull ?? prior.hull),
    },
    {
      resource: "brace",
      sailor: null,
      amount: (after?.brace ?? now.brace) - (before?.brace ?? prior.brace),
    },
  ];
  now.crew.forEach((s, seat) => {
    const old = prior.crew[seat];
    if (!old) return;
    changes.push(
      {
        resource: "cold",
        sailor: seat,
        amount:
          (after?.crew[seat]?.cold ?? s.cold) -
          (before?.crew[seat]?.cold ?? old.cold),
      },
      {
        resource: "ration",
        sailor: seat,
        amount:
          (after?.crew[seat]?.ration ?? s.ration) -
          (before?.crew[seat]?.ration ?? old.ration),
      },
    );
  });
  return changes.filter((change) => change.amount !== 0);
}

/** Supply recovery, payment and theft are separate impacts even when they
 * cancel one another. Cold/hull use actual clamped settlement changes. */
export function settlementImpacts(
  prior: GameView | undefined,
  now: GameView,
): ResourceChange[] {
  const changes = settlementChanges(prior, now);
  const result = newTideResult(prior, now);
  const receipt = now.receipt;
  if (!result || !receipt || receipt.tide !== result.tide) return changes;
  const supply = receipt.breakdown.supply;
  return [
    ...changes.filter((change) => change.resource !== "ration"),
    ...[
      supply.found + supply.fitting,
      -supply.spent,
      -supply.stolen,
      -receipt.recoverySpent,
    ]
      .filter(Boolean)
      .map((amount) => ({
        resource: "ration" as const,
        sailor: result.swimmer,
        amount,
      })),
  ];
}

export const SETTLEMENT_HOLD_MS = 2600;

/** A new voyage or practice table is not a resource change. */
export function animationPrior(prior: GameView | undefined, now: GameView) {
  if (
    prior?.mode === "join" ||
    ((prior?.mode === "won" || prior?.mode === "lost") &&
      now.mode !== "won" &&
      now.mode !== "lost") ||
    Boolean(prior?.practice) !== Boolean(now.practice) ||
    (now.practice?.step === 1 && prior?.practice?.step !== 1)
  )
    return undefined;
  return prior;
}

export const RESOURCE_FLOW_MS = 680;
export const RESOURCE_IMPACT_STAGGER_MS = 65;

/** Keep the contact, resource travel, and impact on one shared clock. */
export function publicPlayTiming(
  index: number,
  local: boolean,
  equipment: boolean,
) {
  const delay = local ? 0 : Math.min(index, 2) * 160;
  const approach = 210,
    fold = 85,
    reveal = 145;
  const contact = local ? 0 : delay + approach + (equipment ? fold : 0);
  const flow = local ? 80 : contact + (equipment ? reveal : 20);
  return {
    delay,
    contact,
    flow,
    impact: flow + RESOURCE_FLOW_MS,
    approach,
    fold,
    reveal,
  };
}

/** Local plays have no approach. Count only arriving remote sailors
 * when staggering flips, voices and instrument feedback. */
export function publicArrivals(previous: GameView, now: GameView) {
  let remote = 0;
  return now.plays
    .filter((p) => newPublicPlay(previous, now, p))
    .map((play) => {
      const local = play.actor === now.me;
      return {
        play,
        timing: publicPlayTiming(
          local ? 0 : remote++,
          local,
          Boolean(play.card),
        ),
      };
    });
}

/** A confirmed course strikes the seal, then its resources reach the rail. */
export function settlementTiming(index: number) {
  const flow = 140 + index * RESOURCE_IMPACT_STAGGER_MS;
  return { flow, impact: flow + RESOURCE_FLOW_MS };
}
