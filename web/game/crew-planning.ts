import { baseExposure, coldLimit, type Voyage } from "@seventh-tide/rules";
import type { BotPlan } from "@seventh-tide/rules/crew";
import type { CrewIntent } from "../../shared/crew-signals.ts";

export function swimmerSuitability(
  position: Pick<Voyage, "rulesVersion" | "tide">,
  cold: number,
) {
  const exposure = baseExposure(position);
  const projected = cold + exposure;
  const warmth = Math.max(0, projected - (coldLimit - 1));
  return {
    exposure,
    projected,
    warmth,
    margin: Math.max(0, coldLimit - 1 - projected),
  };
}

export function botPlanLabel(
  plan: BotPlan | null | undefined,
  crew: readonly { name: string }[],
) {
  if (!plan) return "Not ready";
  const goal =
    plan.goal === "warm"
      ? `Warm ${plan.target === null ? "crew" : (crew[plan.target]?.name ?? "crew")}`
      : (
          {
            repair: "Repair hull",
            guard: "Brace raft",
            counter: "Counter",
            supply: "Find supply",
            hold: "No clear gain",
            adapt: "Depends on swimmer",
          } as const
        )[plan.goal];
  return (
    goal +
    (plan.risk && plan.goal !== "adapt"
      ? " · " +
        (
          {
            cold: "Cold risk",
            hull: "Hull risk",
            both: "Cold and hull risk",
          } as const
        )[plan.risk]
      : "")
  );
}
export function sameIntent(a: CrewIntent | null | undefined, b: CrewIntent) {
  return (
    a?.signal === b.signal && a.position === b.position && a.target === b.target
  );
}

/** The small facedown-card pennant is a cue; the rail and flag station
 * retain the complete position/target reading. */
export function shortIntent(
  intent: CrewIntent,
  crew: readonly { name: string }[],
) {
  const target = intent.target === null ? undefined : crew[intent.target]?.name;
  if (intent.signal === "warm")
    return target ? `Warm ${target}` : "Plan warmth";
  if (intent.signal === "ration")
    return target ? `Ration to ${target}` : "Offer ration";
  return (
    {
      repair: "Plan repair",
      guard: "Plan brace",
      counter: "Plan counter",
      warmth: "Need warmth",
      brace: "Need brace",
    } as const
  )[intent.signal];
}
