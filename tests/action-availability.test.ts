import { cardCopy } from "../web/equipment-copy.ts";
import assert from "node:assert/strict";
import test from "node:test";
import {
  actionAvailability,
  start,
  play,
  previewActions,
  type Voyage,
} from "@seventh-tide/rules";
import { seatMoves } from "@seventh-tide/rules/crew";
import { projectGame } from "../web/game/model.ts";
import { watchReplays } from "./fixtures/watch-forecast.ts";

function view(state: Voyage) {
  return projectGame({
    state,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });
}

await test("equipment and crew restrictions agree with the actual authorized choices", () => {
  for (const key of [
    "journey-cards-1",
    "journey-cards-5",
    "journey-cards-7",
    "journey-cards-8",
  ] as const) {
    let state = watchReplays[key].reduce(play, start(0, 31));
    while (state.phase === "cards") {
      for (let seat = 0; seat < 3; seat++) {
        const choices = seatMoves(state, seat, 3);
        const availability = actionAvailability(state, seat);
        assert.deepEqual(
          availability.equipment.map((item) => item.card).toSorted(),
          [...new Set(state.deck?.hands[seat])].toSorted(),
        );
        for (const access of availability.equipment) {
          const variants = choices.filter((move) => move.card === access.card);
          assert.equal(
            !access.reason,
            variants.some((move) => !move.retain),
          );
          for (const move of variants) {
            const stock =
              previewActions(state, [move])[move.id]?.find(
                (delta) => delta.resource === "ration" && delta.sailor === seat,
              )?.amount ?? 0;
            const held = state.crew[seat]?.food ?? 0;
            assert.equal(
              held + stock,
              move.retain ? access.refit?.rationAfter : access.rationAfter,
            );
          }
          if (access.refit)
            assert.equal(
              !access.refit.reason,
              variants.some((move) => move.retain),
            );
        }
        for (const lock of availability.locked)
          assert.ok(
            !choices.some((move) =>
              lock.id === "ration"
                ? move.id.startsWith("feed-")
                : move.id === lock.id,
            ),
          );
      }
      const next = [0, 1, 2].flatMap((seat) => seatMoves(state, seat, 3))[0];
      assert.ok(next);
      state = play(state, next.id);
    }
  }
});

await test("the action rail retains relevant locked actions but cannot submit them", () => {
  const state = watchReplays["journey-cards-5"].reduce(play, start(0, 31));
  const me = state.crew[0];
  assert.ok(me && state.deck && state.signaturesUsed && state.professionUsed);
  me.food = 0;
  state.deck.hands[0] = ["iron", "hook"];
  const access = actionAvailability(state, 0);
  const iron = access.equipment.find((item) => item.card === "iron");
  assert.equal(iron?.reason, "Need 1 held ration");
  assert.equal(iron?.refit?.reason, "Need 2 held rations");
  assert.equal(
    access.equipment.find((item) => item.card === "hook")?.refit?.reason,
    "Need 1 held ration",
  );
  assert.ok(
    access.locked.some((action) => action.reason === "Only in the water"),
  );
  assert.ok(
    access.locked.some(
      (action) =>
        action.id === "ration" && action.reason === "Need 1 held ration",
    ),
  );
  let game = view(state);
  assert.ok(
    game.hand.some(
      (card) => card.restriction === iron?.reason && !card.moves.length,
    ),
  );
  assert.ok(
    game.tools.some(
      (card) => card.restriction === "Need 1 held ration" && !card.moves.length,
    ),
  );
  state.signaturesUsed.push(0);
  state.professionUsed[0] = 2;
  game = view(state);
  assert.ok(game.tools.some((card) => card.restriction === "Signature spent"));
  assert.ok(
    game.tools.some((card) => card.restriction === "No profession uses left"),
  );
  const waiting = play(state, "lash-0");
  assert.ok(
    actionAvailability(waiting, 0).equipment.every(
      (item) => item.reason === "Already played this watch",
    ),
  );
  assert.deepEqual(view(waiting).moves, []);
});

await test("trade locks distinguish full hull and missing brace", () => {
  const state = watchReplays["journey-cards-1"].reduce(play, start(0, 31));
  state.hull = 5;
  state.guard = 1;
  const full = actionAvailability(state, 1);
  assert.ok(
    full.locked.some((action) => action.reason === "Hull already full"),
  );
  state.hull = 3;
  state.guard = 0;
  assert.ok(
    actionAvailability(state, 1).locked.some(
      (action) => action.reason === "Need 1 brace",
    ),
  );
});

await test("paired tool bonus is an effect, not a cost, in both presentations", () => {
  const state = ["canvas", "course-wreck", "swim-1", "line-1"].reduce(
    play,
    start(0, 31),
  );
  const action = seatMoves(state, 0, 1).find(({ id }) => id === "lantern-0");
  assert.ok(action);
  assert.equal(action.pair, "guided-line");
  const copy = cardCopy(action.detail);
  assert.ok(copy.effect.includes("Guided line: Gain 1 additional brace."));
  assert.equal(copy.cost, "Card only");
  const read = view(state).hand.find(({ key }) => key.startsWith("lantern:"));
  assert.equal(read?.effect, copy.effect);
  assert.equal(read?.cost, copy.cost);
});
