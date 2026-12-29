import test from "node:test";
import assert from "node:assert/strict";
import { defaultRoster } from "@seventh-tide/rules";
import { createRoom, reduceRoom } from "../shared/room-engine.ts";
import { projectSeat, replay } from "../shared/authority.ts";
import { isSnapshot } from "../web/room.ts";
import { currentTerminalReplays } from "./fixtures/outcomes-v34.ts";

await test("each seat receives only its own hand and legal orders through all recorded endings", () => {
  for (const fixture of Object.values(currentTerminalReplays)) {
    let room = createRoom("voyage", 3, defaultRoster, fixture.seed);
    assert.throws(() => reduceRoom(room, 0, "launch"));
    for (const i of [1, 2]) room = reduceRoom(room, i, "seat");
    room = reduceRoom(room, 0, "launch");
    for (const moveId of fixture.history) {
      const state = replay(room);
      const views = [0, 1, 2].map((seat) =>
        projectSeat({ ...room, seat }, state, ["a", "b"]),
      );
      for (const view of views) {
        assert.ok(isSnapshot(JSON.parse(JSON.stringify(view))));
        assert.equal(view.invites.length, view.seat === 0 ? 2 : 0);
        assert.ok(
          view.hands.every((hand, i) => i === view.seat || !hand.length),
        );
        assert.ok(!("seed" in view));
      }
      const player = views.find((v) => v.choices.some((c) => c.id === moveId));
      assert.ok(player);
      const order = {
        moveId,
        expectedRevision: room.revision,
        expectedOfferRevision: room.offer_revision,
      };
      assert.throws(() => reduceRoom(room, (player.seat + 1) % 3, order));
      room = reduceRoom(room, player.seat, order);
      assert.throws(() => reduceRoom(room, player.seat, order));
    }
    assert.equal(replay(room).phase, fixture.expected.phase);
  }
});
