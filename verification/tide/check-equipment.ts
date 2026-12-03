import assert from "node:assert/strict";
import {
  moves,
  play,
  start,
  type Move,
  type Voyage,
} from "../../packages/rules/voyage.ts";
import { cardInfo, type Deck } from "../../packages/rules/hands.ts";
import { tag, type BendCall } from "./reference.ts";

export function checkEquipment(call: BendCall) {
  let checked = 0;
  for (const version of [24, 25]) {
    const board = ["locker", "course-wreck"].reduce(play, start(318, version));
    for (const swimmer of [0, 1, 2]) {
      const state: Voyage = play(board, "swim-" + swimmer);
      assert.ok(state.deck);
      const deck: Deck = state.deck;
      deck.hands = [
        ["line", "tin"],
        ["lantern", "iron"],
        ["hook", "block"],
      ];
      for (const stock of [0, 1, 2, 3]) {
        state.crew.forEach((sailor) => {
          sailor.food = stock;
        });
        for (const [actor, hand] of deck.hands.entries()) {
          for (const id of hand) {
            const card = cardInfo(id);
            const effect = actor === swimmer ? card.water : card.raft;
            const printed = Math.max(0, -(effect.food ?? 0));
            const tool = id !== "tin";
            const expected = call(
              "refit_allowed",
              version,
              tool,
              stock,
              printed,
            );
            const retain: Move | undefined = moves(state).find(
              (m) => m.id === id + "-" + actor + "-keep",
            );
            assert.equal(Boolean(retain), expected);
            if (retain) {
              const next = play(state, retain.id);
              assert.deepEqual(next.deck, state.deck);
              assert.equal(
                next.crew[actor]?.food,
                Number(call("refit_rations", stock, printed)) +
                  Math.max(0, effect.food ?? 0),
              );
            }
            checked++;
          }
        }
      }
    }
    const cards = play(board, "swim-0");
    assert.ok(cards.deck);
    cards.deck.hands = [
      ["line", "hook"],
      ["lantern", "iron"],
      ["block", "tin"],
    ];
    cards.hull = 1;
    cards.crew.forEach((sailor) => {
      sailor.food = 2;
    });
    for (const [first, second, pair] of [
      ["line-0", "lantern-1", "GuidedLine"],
      ["lantern-1", "line-0", "GuidedLine"],
      ["hook-0", "block-2", "SalvageRig"],
      ["block-2", "hook-0", "SalvageRig"],
    ] as const) {
      const afterFirst = play(cards, first);
      const next = play(afterFirst, second);
      const move = moves(afterFirst).find((m) => m.id === second);
      assert.ok(move?.card && move.actor !== undefined);
      const effect = cardInfo(move.card)[
        move.actor === cards.swimmer ? "water" : "raft"
      ];
      const modeled = call("pair_bonus", version, true, true, false, tag(pair));
      const hull = Math.min(5, afterFirst.hull + (effect.hull ?? 0));
      const brace = afterFirst.guard + (effect.brace ?? 0);
      assert.equal(next.hull, call("pair_hull", modeled, hull));
      assert.equal(next.guard, call("pair_brace", modeled, brace));
      checked++;
    }
  }
  console.log(
    `${checked} refit and combination decisions agree with Bend on affordability and resources.`,
  );
}
