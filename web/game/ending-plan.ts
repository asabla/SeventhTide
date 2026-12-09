import { coldLimit } from "@seventh-tide/rules";
import type { Cue } from "../sound.ts";
import type { VoyageReport } from "./journal.ts";
import type { GameView } from "./model.ts";

export type EndingKind = "rescue" | "narrow" | "hull" | "cold" | "combined";
interface EndingPresentation {
  title: string;
  art: string;
  subtitle: string;
  color: string;
  cue: Cue;
  duration: number;
  stagger: number;
  lift: number;
}

const endings: Record<EndingKind, EndingPresentation> = {
  rescue: {
    title: "All hands ashore",
    art: "ending-rescue.webp",
    subtitle:
      "The cutter has all three sailors safely aboard. The long night is over.",
    color: "#f0d5a1",
    cue: "victory",
    duration: 950,
    stagger: 100,
    lift: 14,
  },
  narrow: {
    title: "A narrow rescue",
    art: "ending-narrow.webp",
    subtitle:
      "The cutter took all three sailors aboard, with little margin left.",
    color: "#dfd4b8",
    cue: "narrow-rescue",
    duration: 780,
    stagger: 70,
    lift: 9,
  },
  hull: {
    title: "The raft broke",
    art: "ending-raft-lost.webp",
    subtitle: "The last lashings parted. None of the crew reached rescue.",
    color: "#e1b89c",
    cue: "hull-ending",
    duration: 680,
    stagger: 60,
    lift: -9,
  },
  cold: {
    title: "Lost to cold",
    art: "ending-fatal-cold.webp",
    subtitle: "The raft still held, but fatal cold ended the voyage.",
    color: "#d4e0e3",
    cue: "cold-ending",
    duration: 1150,
    stagger: 100,
    lift: 0,
  },
  combined: {
    title: "Raft lost · fatal cold",
    art: "ending-combined.webp",
    subtitle:
      "The raft broke and fatal cold took hold. None reached the cutter.",
    color: "#dfb5a7",
    cue: "combined-ending",
    duration: 850,
    stagger: 70,
    lift: -11,
  },
};

export function endingKind(
  won: boolean,
  hull: number,
  cold: readonly number[],
): EndingKind {
  if (won)
    return hull === 1 || cold.some((c) => c === coldLimit - 1)
      ? "narrow"
      : "rescue";
  if (hull === 0) return cold.some((c) => c >= coldLimit) ? "combined" : "hull";
  return "cold";
}
export function endingPlan(
  won: boolean,
  hull: number,
  cold: readonly number[],
) {
  const kind = endingKind(won, hull, cold);
  return { kind, ...endings[kind] };
}
export function reportEnding(
  report: Pick<VoyageReport, "outcome" | "cold" | "hull">,
) {
  const kind =
    report.outcome === "rescued"
      ? endingKind(true, report.hull, report.cold)
      : report.outcome === "both"
        ? "combined"
        : report.outcome;
  return endings[kind];
}

/** Restore and polling display the final scene without replaying the reveal. */
export function newEnding(
  prior: GameView | undefined,
  now: Pick<GameView, "mode" | "result" | "tide">,
) {
  return Boolean(
    prior &&
    ["board", "cards", "event"].includes(prior.mode) &&
    (now.mode === "won" || now.mode === "lost") &&
    now.result?.tide === prior.tide &&
    prior.result?.tide !== now.result.tide,
  );
}
