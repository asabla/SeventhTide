import assert from "node:assert/strict";
import test from "node:test";
import {
  handPreview,
  moves,
  play,
  start,
  type Voyage,
} from "@seventh-tide/rules";
import { projectGame } from "../web/game/model.ts";
import {
  recoveryReading,
  recoveryFaces,
  recoveryOrder,
  recoveryCardMove,
  cutSlotReading,
} from "../web/game/recovery-reading.ts";
import { draftDecision, confirmDecision } from "../web/game/decision-order.ts";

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

const lockerHistory =
  "spar course-wreck swim-0 lantern-0 anchor-1 patch-2 hull swim-1 mitts-0 float-1 patch-2 dive swim-0 craftmara-0 feed-1-0 lull-2 dive swim-2 glass-0 hook-1 float-2 dive swim-0 line-0 seam-1 feed-2-0 haul-locker".split(
    " ",
  );
const locker = lockerHistory.reduce(play, start(3668339987, 31));

const cutHistory =
  "spar course-wreck swim-0 lantern-0 line-1 line-2 dive swim-1 feed-0-0 patch-1 lull-2 dive swim-2 feed-0-1 kettle-1 iron-2 haul-locker rig-basket swim-0 anchor-0 hook-1 patch-2 cut-gear".split(
    " ",
  );
const cut = cutHistory.reduce(play, start(0, 31));

await test("all locker choices preview the same actual hand and ration transitions as the rules", () => {
  const v = view(locker);
  const reading = recoveryReading(v);
  assert.ok(reading?.found && reading.active);
  assert.deepEqual(
    reading.hand.map((c) => c.name),
    handPreview(locker.deck, 0).map((c) => c.name),
  );
  for (const card of [...reading.hand, reading.found]) {
    assert.ok(card.positions?.raft);
    assert.ok(card.positions?.water);
  }
  for (const move of v.moves) {
    const draft = draftDecision(v, move.id);
    const order = recoveryOrder(v, confirmDecision(v, draft));
    assert.ok(order);
    const next = play(locker, move.id);
    assert.deepEqual(
      order.after,
      handPreview(next.deck, 0).map((c) => c.name),
    );
    assert.equal(order.rationAfter, next.crew[0]?.food);
    assert.equal(order.cost, Number(move.id.startsWith("rig-")));
    assert.equal(confirmDecision(view(next), draft), undefined);
  }
  const wrongSeat = structuredClone(locker);
  wrongSeat.swimmer = 1;
  const wait = recoveryReading(view(wrongSeat));
  assert.ok(wait?.found);
  assert.equal(wait.active, false);
  assert.deepEqual(wait.hand, []);
});

await test("blocked fittings and an identical item preserve the actual hand and never invent a move", () => {
  const none = structuredClone(locker);
  assert.ok(none.crew[0]);
  none.crew[0].food = 0;
  const v = view(none);
  assert.equal(recoveryReading(v)?.fittingReason, "Need 1 held ration");
  assert.equal(v.rigMoves.length, 0);
  assert.equal(
    recoveryOrder(v, { id: "rig-ribs", name: "", detail: "" }),
    undefined,
  );
  const installed = { ...locker, rig: "screen" as const };
  assert.match(
    recoveryReading(view(installed))?.fittingReason ?? "",
    /Lee screen already fitted/,
  );
  assert.deepEqual(view(installed).rigMoves, []);
  assert.ok(none.deck && none.lockerCard);
  none.deck.hands[0] = [none.lockerCard];
  const one = view(none);
  const reading = recoveryReading(one);
  assert.equal(reading?.hand.length, 1);
  assert.equal(reading?.hand[0]?.moves.length, 0);
  assert.equal(recoveryCardMove(reading?.hand ?? [], 0), undefined);
  assert.deepEqual(
    one.moves.map((m) => m.id),
    ["keep-hand"],
  );
  const leave = recoveryOrder(one, one.moves[0]);
  assert.deepEqual(leave?.after, leave?.before);
});

await test("sacrifices permanently remove one of two slots and keep identical copies truthful", () => {
  const v = view(cut);
  assert.equal(recoveryReading(v)?.cut, true);
  assert.ok(v.moves.every((m) => m.id.startsWith("sever-")));
  for (const move of v.moves) {
    const order = recoveryOrder(v, move);
    assert.ok(order);
    assert.equal(order.before.length, 2);
    assert.equal(order.after.length, 1);
    assert.equal(order.rationAfter, order.rationBefore);
    assert.deepEqual(
      order.after,
      handPreview(play(cut, move.id).deck, 0).map((c) => c.name),
    );
  }
  const duplicate = structuredClone(cut);
  assert.ok(duplicate.deck);
  duplicate.deck.hands[0] = ["hook", "hook"];
  const d = view(duplicate);
  const hand = recoveryReading(d)?.hand ?? [];
  assert.equal(hand.length, 2);
  assert.equal(recoveryCardMove(hand, 0)?.id, "sever-hook");
  assert.equal(recoveryCardMove(hand, 1), undefined);
  assert.equal(recoveryOrder(d, d.moves[0])?.after.length, 1);
  assert.match(cutSlotReading("closing"), /diverts creature/);
  assert.match(cutSlotReading(""), /for the voyage/);
  const previous = cutHistory.slice(0, -1).reduce(play, start(0, 31));
  assert.ok(previous.deck);
  previous.deck.hands[0] = ["hook"];
  assert.ok(!moves(previous).some((m) => m.id === "cut-gear"));
});

await test("a later locker swap cannot restore a hand slot lost earlier in the same voyage", () => {
  const history =
    "locker course-wreck swim-0 kettle-0 hook-1 iron-2 cut-gear sever-hook swim-0 tin-0 bell-1 tin-2-0 dive swim-2 feed-0-1 feed-1-0 belt-2 dive swim-1 net-0 patch-1 lantern-2 chain swim-0 craftmara-0 feed-1-1 lull-2 haul-locker".split(
      " ",
    );
  const state = history.reduce(play, start(3428989595, 31));
  const v = view(state);
  assert.equal(recoveryReading(v)?.hand.length, 1);
  for (const move of v.moves) {
    const order = recoveryOrder(v, move);
    assert.ok(order);
    assert.equal(order.before.length, 1);
    assert.equal(order.after.length, 1);
    assert.deepEqual(
      order.after,
      handPreview(play(state, move.id).deck, 0).map((c) => c.name),
    );
  }
});

await test("recovery faces distinguish the public find, held copies and the pending cost", () => {
  const v = view(locker);
  const reading = recoveryReading(v);
  assert.ok(reading?.found);
  const faces = recoveryFaces(reading);
  assert.deepEqual(
    faces.map((f) => f.label),
    ["RECOVERED", "HELD", "HELD"],
  );
  assert.equal(faces[0]?.move, undefined);
  for (const move of v.moves) {
    const order = recoveryOrder(v, move);
    assert.ok(order);
    const preview = recoveryFaces(reading, order);
    if (order.removed) {
      assert.deepEqual(
        preview.filter((f) => f.active).map((f) => [f.move?.id, f.label]),
        [[move.id, "REPLACE"]],
      );
    } else {
      assert.equal(
        preview[0]?.label,
        order.cost ? "USE FOR RIG" : "LEAVE BEHIND",
      );
      assert.ok(preview.every((f) => !f.active));
    }
  }
  for (const state of [locker, cut]) {
    const guest = { ...view(state), me: 1 };
    const waiting = recoveryReading(guest);
    assert.ok(waiting);
    assert.deepEqual(
      recoveryFaces(waiting).map((f) => f.label),
      state === locker ? ["RECOVERED"] : [],
    );
    assert.equal(recoveryOrder(guest, guest.moves[0]), undefined);
  }
  const twin = structuredClone(cut);
  assert.ok(twin.deck);
  twin.deck.hands[0] = ["hook", "hook"];
  const duplicate = view(twin);
  const d = recoveryReading(duplicate);
  assert.ok(d);
  const cards = recoveryFaces(d, recoveryOrder(duplicate, duplicate.moves[0]));
  assert.deepEqual(
    cards.map((f) => [f.label, f.move?.id]),
    [
      ["CUT LOOSE", "sever-hook"],
      ["SECOND COPY", undefined],
    ],
  );
});
