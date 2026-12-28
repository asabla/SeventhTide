import assert from "node:assert/strict";
import test from "node:test";
import { dealPose, salvagePlaces } from "../web/game/deal.ts";

await test("the deal changes faces only at the narrowest point of the turn", () => {
  const start = dealPose(0, false);
  assert.deepEqual(dealPose(-54, false), start);
  assert.deepEqual(start, { back: true, tilt: 0, lift: 0 });
  assert.equal(dealPose(154, false).back, true);
  const edge = dealPose(155, false);
  assert.equal(edge.back, false);
  assert.equal(edge.tilt, Math.PI / 2);
  assert.ok(edge.lift > 0);
  assert.deepEqual(dealPose(310, false), { back: false, tilt: 0, lift: 0 });
});

await test("reduced motion and settled pieces show the playable face immediately", () => {
  for (const age of [-108, 0, 127, 155, 309, 400])
    assert.deepEqual(dealPose(age, true), dealPose(undefined, false));
});

await test("a single public supply and both choices fit clear of the order and one another", () => {
  for (const count of [1, 2]) {
    const places = salvagePlaces(count);
    assert.equal(places.length, count);
    let right = 0;
    for (const { x, y, w, h, angle } of places) {
      const extent = (w * Math.cos(angle) + h * Math.abs(Math.sin(angle))) / 2;
      assert.ok(x - extent > right);
      right = x + extent;
      assert.ok(right < 1030);
      assert.ok(
        y + (h * Math.cos(angle) + w * Math.abs(Math.sin(angle))) / 2 < 810,
      );
    }
  }
});
