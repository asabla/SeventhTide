import type { ResourceChange } from "@seventh-tide/rules";
import type { Card, GameView } from "./model.ts";

export interface PlayReading {
  change: ResourceChange;
  label: string;
  before: number;
  after: number;
  favorable: boolean;
}

/** Only the local seat's current, authorized moves can be previewed. */
export function playPreview(v: GameView, card: Card | undefined) {
  if (v.mode !== "cards" || v.busy || !card?.moves.length) return undefined;
  const legal = card.moves.every((move) =>
    v.moves.some((m) => m.id === move.id),
  );
  if (!legal) return undefined;
  if (card.moves.length > 1)
    return {
      kind: "choice" as const,
      prompt: card.moves.some((move) => move.retain)
        ? "Choose how to use it"
        : "Choose a sailor",
    };

  const move = card.moves[0];
  const changes = move && v.actionPreviews[move.id];
  if (!changes) return undefined;
  return {
    kind: "readings" as const,
    readings: changes.flatMap((change): PlayReading[] => {
      if (!change.amount) return [];
      const actor = change.sailor === null ? undefined : v.crew[change.sailor];
      const before =
        change.resource === "hull"
          ? v.hull
          : change.resource === "brace"
            ? v.brace
            : change.resource === "cold"
              ? actor?.cold
              : actor?.ration;
      if (before === undefined) return [];
      const label =
        change.resource === "hull"
          ? "Hull"
          : change.resource === "brace"
            ? "Brace"
            : `${actor?.name ?? "Crew"} ${change.resource}`;
      return [
        {
          change,
          label,
          before,
          after: before + change.amount,
          favorable:
            change.resource === "cold" ? change.amount < 0 : change.amount > 0,
        },
      ];
    }),
  };
}
