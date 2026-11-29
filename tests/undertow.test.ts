import assert from "node:assert/strict";
import test from "node:test";
import {
  crewMember,
  moves,
  play,
  previewRoutes,
  start,
  undertowTitle,
} from "@seventh-tide/rules";
import { assistSeats, playWithBots, seatMoves } from "@seventh-tide/rules/crew";
import { undertowHistory, undertowSeed } from "./fixtures/undertow.ts";

const decision = undertowHistory.reduce(play, start(undertowSeed, 18));

await test("the undertow replaces one encounter without moving the locker or changing hands", () => {
  let offered = 0;
  for (let i = 0; i < 64; i++) {
    const seed = Math.imul(i, 2654435761) >>> 0;
    const previous = start(seed, 17);
    const current = start(seed, 18);
    const next = current.events.map(([event]) => event);
    const replaced = next.indexOf(undertowTitle);
    if (replaced >= 0) {
      offered++;
      const original = previous.events[replaced]?.[0];
      assert.ok(original);
      assert.equal(next.lastIndexOf(undertowTitle), replaced);
      assert.ok(replaced < 6);
      assert.ok(
        !["The drifting locker", "Something under the raft"].includes(original),
      );
      next[replaced] = original;
    }
    assert.deepEqual(
      next,
      previous.events.map(([event]) => event),
    );
    const opening = current.salvage[0]?.id;
    assert.ok(opening);
    assert.deepEqual(play(current, opening).deck, play(previous, opening).deck);
  }
  assert.ok(offered > 0 && offered < 64);
});

await test("the swimmer cuts exactly one private card and no replacement enters the hand", () => {
  assert.deepEqual(
    previewRoutes(decision).map(({ forecast }) => forecast),
    [
      { hull: 5, cold: [2, 3, 2], ration: 1, outcome: "board" },
      { hull: 5, cold: [2, 2, 2], ration: 1, outcome: "recover" },
    ],
  );
  const keepsGear = play(decision, "keep-gear");
  assert.deepEqual(keepsGear.deck, decision.deck);
  assert.equal(keepsGear.phase, "board");
  const pending = play(decision, "cut-gear");
  assert.deepEqual(seatMoves(pending, 0, 2), []);
  assert.deepEqual(assistSeats(pending, 0, 2), [1]);
  assert.deepEqual(
    seatMoves(pending, 1, 2).map(({ id }) => id),
    ["sever-bell", "sever-hook"],
  );
  assert.throws(() => play(pending, "keep-hand"), /unavailable/);
  const settled = play(pending, "sever-bell");
  assert.equal(settled.phase, "board");
  assert.equal(settled.tide, 2);
  assert.deepEqual(settled.tideResult?.route, {
    kind: "cut-gear",
    severed: true,
  });
  assert.deepEqual(settled.crew, pending.crew);
  assert.deepEqual(settled.deck?.hands[1], ["hook"]);
  assert.deepEqual(settled.deck?.draw, pending.deck?.draw);
  assert.deepEqual(settled.deck?.discard, pending.deck?.discard);
  assert.throws(() => play(settled, "sever-hook"), /unavailable/);
  const nextPlay = ["swim-0", "hook-1"].reduce(play, settled);
  assert.equal(nextPlay.deck?.hands[1]?.length, 1);
  assert.deepEqual(
    [...undertowHistory, "cut-gear", "sever-bell"].reduce(
      play,
      start(undertowSeed, 18),
    ),
    settled,
  );
  assert.equal(playWithBots(decision, "cut-gear", 1).state.phase, "board");
});

await test("the cut rescues a swimmer at two cold, ends at fatal exposure, and handles duplicates", () => {
  const cold = structuredClone(decision);
  crewMember(cold, 1).cold = 2;
  assert.equal(play(cold, "keep-gear").phase, "lost");
  assert.equal(play(cold, "cut-gear").phase, "recover");
  crewMember(cold, 1).cold = 3;
  const lost = play(cold, "cut-gear");
  assert.equal(lost.phase, "lost");
  assert.deepEqual(moves(lost), []);
  assert.deepEqual(lost.deck, cold.deck);

  const duplicate = structuredClone(decision);
  assert.ok(duplicate.deck);
  duplicate.deck.hands[1] = ["hook", "hook"];
  const pending = play(duplicate, "cut-gear");
  assert.deepEqual(
    moves(pending).map(({ id }) => id),
    ["sever-hook"],
  );
  assert.deepEqual(play(pending, "sever-hook").deck?.hands[1], ["hook"]);
});
