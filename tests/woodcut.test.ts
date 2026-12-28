import { edgeProfile, thickness } from "../web/game/world/thickness.ts";
import { motif } from "../web/game/woodcut/watches.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { hinge } from "../web/game/woodcut/block.ts";
import { pulse } from "../web/game/woodcut/world.ts";
import type { CreatureReaction } from "../web/game/encounter-view.ts";

await test("a cropped jaw turns about the skull instead of the centre of its texture", () => {
  const joint = { x: 367, y: 653 };
  const image = { x: 552, y: 581, angle: 0 };
  hinge(image, joint.x, joint.y, Math.PI / 2);
  assert.equal(image.x, 439);
  assert.equal(image.y, 838);
  hinge(image, joint.x, joint.y, -Math.PI / 2);
  assert.equal(image.x, 552);
  assert.equal(image.y, 581);
  assert.equal(image.angle, 0);
});
await test("the creature strikes with the confirmed cue and stays still in reduced motion", () => {
  const reaction: CreatureReaction = {
    kind: "attack",
    id: "maw",
    cue: "maw-attack",
    duration: 800,
    delay: 120,
  };
  assert.equal(pulse(reaction, 5100, 5000), 0);
  assert.equal(pulse(reaction, 5520, 5000), 1);
  assert.equal(pulse(reaction, 5920, 5000), 0);
  assert.equal(pulse(reaction, 0, 5000), 0);
  assert.ok(pulse({ ...reaction, kind: "release" }, 5520, 5000) < 0);
});

await test("landmarks, tools and wreckage have distinct prints before any text is drawn", () => {
  const marked = [
    "bell-buoy",
    "drifting-locker",
    "broken-hulk",
    "sheltered-shoal",
    "glass-sea",
    "finale-breakwater",
    "finale-false-light",
    "finale-long-swell",
    "finale-tow-cable",
  ];
  assert.equal(
    new Set(marked.map((name) => motif("board", name + ".webp"))).size,
    marked.length,
  );
  assert.notEqual(
    motif("chart", "first-water.jpg"),
    motif("salvage", "first-water.jpg"),
  );
  assert.equal(
    motif("board", "bell-buoy.webp"),
    motif("event", "bell-buoy.webp"),
  );
});

await test("the cut stock clears both corners and keeps its thickness on edge", () => {
  const front = edgeProfile(221, 348, 0);
  const side = edgeProfile(221, 348, Math.PI / 2);
  assert.ok(front.every(([x, y]) => Math.abs(x) < 105 || y > -120));
  const xs = side.map(([x]) => x);
  assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - thickness) < 1e-10);
});
