import type { GameView, Card } from "./model.ts";
import type { OrderStamp } from "./crew-handoff.ts";

/** A tentative public selection must never commit after its order has changed. */
export interface DecisionDraft {
  id: string;
  order: OrderStamp;
}
type DecisionView = Pick<GameView, "order" | "moves" | "busy">;

export function draftDecision(
  v: DecisionView,
  id: string,
): DecisionDraft | undefined {
  return !v.busy && v.moves.some((move) => move.id === id)
    ? { id, order: v.order }
    : undefined;
}
export function retainDecision(
  v: DecisionView,
  draft: DecisionDraft | undefined,
) {
  return draft?.order === v.order &&
    v.moves.some((move) => move.id === draft.id)
    ? draft
    : undefined;
}
export function confirmDecision(
  v: DecisionView,
  draft: DecisionDraft | undefined,
) {
  const current = retainDecision(v, draft);
  return !v.busy && current
    ? v.moves.find((move) => move.id === current.id)
    : undefined;
}

/** The access readings supply cost and net stock, while authorized moves alone
 * decide if either choice is playable. Never reveal the next draw. */
export function refitOptions(card: Card) {
  if (!card.refit) return [];
  const refit = card.refit;
  return [false, true].map((retain) => {
    const move = card.moves.find((m) => Boolean(m.retain) === retain);
    return {
      retain,
      move,
      cost: refit.required - Number(!retain),
      after: move ? (retain ? refit.rationAfter : card.rationAfter) : undefined,
      reason: move
        ? null
        : ((retain ? refit.reason : card.restriction) ?? "Unavailable"),
    };
  });
}
