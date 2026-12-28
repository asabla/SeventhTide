import test from "node:test";
import assert from "node:assert/strict";
import { shadowPose } from "../web/game/world/shadow.ts";

await test("lifting paper spreads its shadow away from the deck light", () => {
  const face = { w: 242, h: 332, lift: 0, tilt: 0, opacity: 1 };
  const rest = shadowPose(face);
  const held = shadowPose({ ...face, lift: 42 });
  assert.ok(held.x > rest.x && held.y > rest.y);
  assert.ok(held.w > rest.w && held.h > rest.h);
  assert.ok(held.opacity > 0 && held.opacity < rest.opacity);
  assert.ok(
    shadowPose({ ...face, lift: 46, tilt: Math.PI / 2 }).w < face.w / 8,
  );
  assert.equal(shadowPose({ ...face, opacity: 0 }).opacity, 0);
});
