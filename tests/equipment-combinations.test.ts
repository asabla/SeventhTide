import assert from "node:assert/strict";
import test from "node:test";
import {
  equipmentRulesVersion,
  moves,
  play,
  previewActions,
  start,
  type Voyage,
} from "@seventh-tide/rules";
import { projectGame } from "../web/game/model.ts";

function toolState(version = equipmentRulesVersion): Voyage {
  const board = ["locker", "course-wreck"].reduce(play, start(318, version));
  const cards = play(board, "swim-0");
  assert.ok(cards.deck);
  cards.deck.hands = [
    ["line", "hook"],
    ["lantern", "iron"],
    ["block", "tin"],
  ];
  cards.hull = 2;
  cards.crew.forEach((sailor) => {
    sailor.cold = 1;
    sailor.food = 2;
  });
  return cards;
}

await test("refitting a tool uses the printed effect, costs one extra ration, and keeps the actual card and deck", () => {
  const state = toolState();
  assert.ok(state.deck);
  const use = moves(state).find((m) => m.id === "line-0");
  const refit = moves(state).find((m) => m.id === "line-0-keep");
  assert.ok(use && refit?.retain);
  assert.ok(refit.detail.includes("1 additional ration"));
  const drawn = play(state, use.id);
  const kept = play(state, refit.id);
  assert.deepEqual(kept.deck, state.deck);
  assert.notDeepEqual(drawn.deck, state.deck);
  assert.equal(kept.guard, drawn.guard);
  assert.equal(kept.crew[0]?.cold, drawn.crew[0]?.cold);
  assert.equal(kept.crew[0]?.food, (drawn.crew[0]?.food ?? 0) - 1);
  assert.equal(kept.plays[0]?.retained, true);
  assert.equal(drawn.plays[0]?.retained, undefined);
  assert.equal(
    moves(kept).some((m) => m.actor === 0),
    false,
  );
  assert.equal(
    moves(state).some((m) => m.id === "tin-2-keep"),
    false,
  );
  assert.equal(state.crew[0]?.food, 2);
  assert.throws(() => play(kept, refit.id), /unavailable/);
});

await test("a tool's additional cost is legal only when both the printed cost and refit can be paid", () => {
  const state = toolState();
  const member = state.crew[1];
  assert.ok(member);
  member.food = 1;
  assert.ok(moves(state).some((m) => m.id === "iron-1"));
  assert.ok(!moves(state).some((m) => m.id === "iron-1-keep"));
  member.food = 0;
  assert.ok(!moves(state).some((m) => m.id === "lantern-1-keep"));
  assert.throws(() => play(state, "lantern-1-keep"), /unavailable/);
  const swimmer = { ...state, swimmer: 1 };
  assert.ok(moves(swimmer).some((m) => m.id === "lantern-1"));
  assert.ok(!moves(swimmer).some((m) => m.id === "lantern-1-keep"));
  const retired = toolState(24);
  assert.ok(!moves(retired).some((m) => m.retain));
});

await test("the guided line is earned once, regardless of which sailor commits first", () => {
  const state = toolState();
  for (const history of [
    ["line-0-keep", "lantern-1"],
    ["lantern-1", "line-0"],
  ]) {
    const first = play(state, history[0] ?? "");
    assert.equal(first.plays[0]?.pair, undefined);
    const second = moves(first).find((m) => m.id === history[1]);
    assert.equal(second?.pair, "guided-line");
    const paired = play(first, history[1] ?? "");
    assert.equal(paired.guard, 3);
    assert.equal(
      paired.plays.filter((p) => p.pair === "guided-line").length,
      1,
    );
    assert.deepEqual(history.reduce(play, state), paired);
  }
  const old = ["line-0", "lantern-1"].reduce(play, toolState(24));
  assert.equal(old.guard, 2);
  assert.ok(old.plays.every((p) => !p.pair));
});

await test("salvage rig repairs only one additional hull, respects the hull cap and requires opposite positions", () => {
  const initial = toolState();
  assert.ok(initial.deck);
  initial.hull = 1;
  const paired = ["hook-0", "block-2"].reduce(play, initial);
  assert.equal(paired.hull, 4);
  assert.equal(paired.plays[1]?.pair, "salvage-rig");
  const capped = ["hook-0", "block-2"].reduce(play, { ...initial, hull: 4 });
  assert.equal(capped.hull, 5);
  const raft = { ...initial, swimmer: 1 };
  const unpaired = ["hook-0", "block-2"].reduce(play, raft);
  assert.ok(unpaired.plays.every((p) => !p.pair));
});

await test("the desktop hand exposes a tool choice but does not invent a target", () => {
  const state = toolState();
  const view = projectGame({
    state,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    notice: "",
    error: "",
  });
  const line = view.hand.find((card) => card.key.startsWith("line"));
  assert.ok(line?.tool);
  assert.equal(line.pairHint, "Raft Storm lantern: +1 brace");
  assert.deepEqual(
    line.moves.map(({ id }) => id),
    ["line-0", "line-0-keep"],
  );
  const after = play(state, "lantern-1");
  const paired = projectGame({
    state: after,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    notice: "",
    error: "",
  }).hand.find((card) => card.key.startsWith("line"));
  assert.ok(paired?.effect.includes("Guided line"));
  assert.equal(paired?.pairHint, undefined);
});

await test("target and tool forecasts show clamped public costs without revealing replacement cards", () => {
  const state = toolState();
  assert.ok(state.deck);
  state.deck.hands[1] = ["wrap", "tin"];
  const target = state.crew[2];
  assert.ok(target);
  target.cold = 0;
  const available = moves(state).filter((move) => move.actor === 1);
  const forecasts = previewActions(state, available);
  const wrap = forecasts["wrap-1-2"];
  assert.deepEqual(wrap, [{ sailor: null, resource: "hull", amount: -1 }]);
  assert.equal(forecasts["line-0-keep"], undefined);
  const tin = forecasts["tin-1-2"];
  assert.deepEqual(tin, [{ sailor: 1, resource: "cold", amount: 1 }]);
});
