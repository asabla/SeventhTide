import { isRig, rigs, rigRulesVersion, type Move } from "@seventh-tide/rules";
import type { Card, GameView } from "./model.ts";

type RecoveryView = Pick<
  GameView,
  | "mode"
  | "me"
  | "swimmer"
  | "crew"
  | "result"
  | "decisions"
  | "moves"
  | "rig"
  | "rulesVersion"
>;

export function recoveryReading(v: RecoveryView) {
  if (v.mode !== "recover" || v.swimmer === null) return undefined;
  const cut = v.result?.route.kind === "cut-gear";
  const owner = v.crew[v.swimmer];
  if (!owner) return undefined;
  const active = v.me === v.swimmer && v.moves.length > 0;
  // Other seats see the public find, never the swimmer's equipment.
  const found = cut ? undefined : v.decisions[0];
  const hand = active ? (cut ? v.decisions : v.decisions.slice(1)) : [];
  const fittingReason =
    v.rulesVersion < rigRulesVersion
      ? undefined
      : v.rig
        ? `${rigs[v.rig].name} already fitted · one fitting per voyage`
        : !owner.ration
          ? "Need 1 held ration"
          : undefined;
  return {
    cut,
    active,
    owner,
    found,
    hand,
    fittingReason,
  };
}

export type RecoveryReading = NonNullable<ReturnType<typeof recoveryReading>>;

/** Only the actor's authorized cards are used; identical copies have one move. */
export function recoveryOrder(v: RecoveryView, move: Move | undefined) {
  const r = recoveryReading(v);
  if (!r?.active || !move || !v.moves.some((m) => m.id === move.id))
    return undefined;
  const before = r.hand.map((card) => card.name);
  const after = [...before];
  const slot = r.hand.findIndex((card) =>
    card.moves.some((m) => m.id === move.id),
  );
  const removed = slot >= 0 ? r.hand[slot] : undefined;
  const rig = move.id.startsWith("rig-") ? move.id.slice(4) : undefined;
  const fitting = isRig(rig) ? rigs[rig] : undefined;
  let name: string;
  let consequence: string;
  if (r.cut && removed) {
    after.splice(slot, 1);
    name = `Cut loose ${removed.name}`;
    consequence = "Permanently lose one equipment slot. No replacement draw.";
  } else if (!r.cut && removed && r.found) {
    after[slot] = r.found.name;
    name = `Replace ${removed.name}`;
    consequence = `Stow ${r.found.name} in place of ${removed.name}.`;
  } else if (fitting && r.found) {
    name = `Fit ${fitting.name}`;
    consequence = fitting.detail;
  } else if (move.id === "keep-hand" && !r.cut) {
    name = "Leave the find";
    consequence = "Keep your current hand and rations.";
  } else {
    return undefined;
  }
  return {
    name,
    consequence,
    before,
    after,
    cost: Number(Boolean(fitting)),
    rationBefore: r.owner.ration,
    rationAfter: r.owner.ration - Number(Boolean(fitting)),
    removed,
  };
}

export type RecoveryOrder = NonNullable<ReturnType<typeof recoveryOrder>>;

export function recoveryCardMove(hand: Card[], index: number) {
  const move = hand[index]?.moves[0];
  return move &&
    !hand
      .slice(0, index)
      .some((card) => card.moves.some((m) => m.id === move.id))
    ? move
    : undefined;
}

/** Map each physical copy to the one decision it can make, if any. */
export function recoveryFaces(r: RecoveryReading, order?: RecoveryOrder) {
  const held = r.hand.map((card, i) => {
    const move = recoveryCardMove(r.hand, i);
    const active = order?.removed === card;
    let label = "HELD";
    if (active) label = r.cut ? "CUT LOOSE" : "REPLACE";
    else if (!move)
      label = card.key === r.found?.key ? "ALREADY HELD" : "SECOND COPY";
    return { card, move, active, label };
  });
  if (r.found) {
    let label = "RECOVERED";
    if (order?.cost) label = "USE FOR RIG";
    else if (order && !order.removed) label = "LEAVE BEHIND";
    held.unshift({ card: r.found, move: undefined, active: false, label });
  }
  return held;
}

export function cutSlotReading(pursuit: string) {
  return pursuit === "following" || pursuit === "closing"
    ? "2 → 1 permanently · diverts creature"
    : "2 → 1 slots for the voyage";
}
