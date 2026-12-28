import { cordTurn } from "../web/game/deal.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { equipmentKey } from "../web/game/model.ts";
import { tagLayout } from "../web/game/deck/tag.ts";
import { blood, bone, coal, toolPrint } from "../web/game/deck/tool-prints.ts";

await test("each tool keeps its print in the water and has a distinct silhouette", () => {
  const keys = [
    "iron",
    "block",
    "kettle",
    "mitts",
    "cask",
    "lantern",
    "glass",
    "bell",
    "hatch",
    "comb",
    "belt",
    "anchor",
    "net",
    "line",
    "hook",
    "patch",
    "tin",
    "wrap",
  ];
  for (const id of keys) {
    assert.equal(
      toolPrint(equipmentKey(id, true)),
      toolPrint(equipmentKey(id)),
      id,
    );
  }
  const stamps = [
    ...keys.map((id) => equipmentKey(id)),
    "supply:locker",
    "supply:canvas",
    "supply:spar",
  ];
  const outlines = stamps.map((key) => {
    const cuts = toolPrint(key);
    assert.ok(cuts, key);
    assert.ok(cuts.every((c) => [blood, bone, coal].includes(c.ink)));
    assert.ok(
      cuts.some((c) => c.ink === blood),
      key,
    );
    return cuts
      .filter((c) => c.ink === coal)
      .map((c) => c.d)
      .join("");
  });
  assert.equal(new Set(outlines).size, stamps.length);
  assert.equal(toolPrint("ivo.webp"), undefined);
  assert.equal(toolPrint("first-water.jpg"), undefined);
});

await test("the hanging tag reserves a separate area for the eye, art, live name and role text", () => {
  const hand = tagLayout(221, 348, 100);
  assert.equal(hand.rule, 184);
  assert.equal(hand.eyelet, 25);
  for (const [w, h, foot] of [
    [221, 348, 100],
    [226, 282, 112],
    [286, 362, 180],
    [324, 430, 181],
    [344, 447, 138],
  ] as const) {
    const { base, title, rule, top, scale, eyelet, rim } = tagLayout(
      w,
      h,
      foot,
    );
    assert.equal(base, h - foot);
    assert.ok(top > eyelet + 11 * scale);
    assert.ok(rule - top >= 85);
    assert.ok(base - rule > title + rim);
  }
});

await test("opposite cords turn in opposite directions, settle and respect reduced motion", () => {
  assert.equal(cordTurn(0, 1, false), 0);
  assert.ok(cordTurn(90, 1, false) > 0);
  assert.equal(cordTurn(90, 1, false), -cordTurn(90, -1, false));
  assert.ok(
    Math.abs(cordTurn(290, 1, false)) < Math.abs(cordTurn(90, 1, false)),
  );
  for (let age = 0; age < 800; age += 8) {
    assert.equal(cordTurn(age, 1, true), 0);
    assert.ok(Math.abs(cordTurn(age, 1, false)) < 0.05);
  }
  assert.equal(cordTurn(720, -1, false), 0);
});
