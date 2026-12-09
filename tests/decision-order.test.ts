import assert from "node:assert/strict";
import test from "node:test";
import { start, play } from "@seventh-tide/rules";
import { projectGame } from "../web/game/model.ts";
import {
  draftDecision,
  retainDecision,
  confirmDecision,
  refitOptions,
} from "../web/game/decision-order.ts";
import type { Voyage } from "@seventh-tide/rules";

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
await test("salvage selection can change or cancel, and only an explicit current order commits", () => {
  for (const version of [1, 2, 24, 31]) {
    const state = start(0, version);
    const v = view(state);
    const [a, b] = v.decisions;
    assert.ok(a && b);
    const first = draftDecision(v, a.key);
    const second = draftDecision(v, b.key);
    assert.ok(first && second);
    assert.deepEqual(v.order, state);
    assert.equal(confirmDecision(v, first)?.id, a.key);
    assert.equal(confirmDecision(v, second)?.id, b.key);
    assert.equal(confirmDecision(v, undefined), undefined);
    assert.equal(confirmDecision({ ...v, busy: true }, first), undefined);
    assert.equal(retainDecision({ ...v, moves: [] }, first), undefined);
    assert.equal(confirmDecision(view(play(state, a.key)), first), undefined);
    assert.equal(Boolean(a.positions), version >= 2);
  }
});
await test("retention uses authorized moves, held stock, and net stock, not a future gain", () => {
  const cards = ["spar", "course-wreck", "swim-0"].reduce(play, start(0, 31));
  const lantern = view(cards).hand.find((c) => c.key.startsWith("lantern:"));
  assert.ok(lantern);
  const [draw, keep] = refitOptions(lantern);
  assert.equal(draw?.cost, 0);
  assert.equal(draw?.after, 1);
  assert.equal(keep?.cost, 1);
  assert.equal(keep?.after, undefined);
  assert.equal(keep?.reason, "Need 1 held ration");
  assert.equal(keep?.move, undefined);
  const later = ["lantern-0", "line-1", "line-2", "dive", "swim-1"].reduce(
    play,
    cards,
  );
  const hook = view(later).hand.find((c) => c.key.startsWith("hook:"));
  assert.ok(hook);
  const options = refitOptions(hook);
  assert.equal(options.length, 2);
  for (const option of options) {
    assert.ok(option.move);
    assert.equal(play(later, option.move.id).crew[0]?.food, option.after);
    assert.equal(option.cost, Number(option.retain));
  }
  assert.equal(options[1]?.after, 2);
  const old = ["spar", "course-wreck", "swim-0"].reduce(play, start(0, 24));
  for (const card of view(old).hand) assert.deepEqual(refitOptions(card), []);
});
