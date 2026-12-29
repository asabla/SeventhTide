import assert from "node:assert/strict";
import test from "node:test";
import { play, start, coldLimit, type Voyage } from "@seventh-tide/rules";
import {
  botMove,
  botPlan,
  botRolePlans,
  playWithBots,
} from "@seventh-tide/rules/crew";
import {
  readCrewIntent,
  visibleIntent,
  isCrewIntent,
  intentLabel,
} from "../shared/crew-signals.ts";
import { swimmerSuitability, botPlanLabel } from "../web/game/crew-planning.ts";
import { settlementReplays } from "./fixtures/settlement.ts";

await test("swimmer preparation is a baseline, with exact warmth to reach four before course effects", () => {
  for (const [tide, exposure] of [
    [1, 2],
    [4, 3],
    [7, 3],
    [8, 4],
  ] as const) {
    for (let cold = 0; cold <= 5; cold++) {
      const reading = swimmerSuitability({ rulesVersion: 31, tide }, cold);
      assert.equal(reading.exposure, exposure);
      assert.equal(reading.projected, cold + exposure);
      assert.equal(reading.warmth, Math.max(0, cold + exposure - 4));
      assert.ok(reading.projected - reading.warmth < coldLimit);
    }
  }
  assert.equal(
    swimmerSuitability({ rulesVersion: 23, tide: 4 }, 2).exposure,
    2,
  );
});

await test("intention flags are independent from volunteer and play state, and hide after incompatible assignment or confirmed action", () => {
  const crew = [{ name: "Mara" }, { name: "Ivo" }, { name: "Nell" }];
  const intent = readCrewIntent({
    signal: "warm",
    position: "raft",
    target: 2,
  });
  assert.ok(intent);
  assert.equal(intentLabel(intent, crew), "Plan warmth for Nell from the raft");
  assert.deepEqual(visibleIntent(intent, "board", null, [], 1), intent);
  assert.deepEqual(visibleIntent(intent, "board", null, [0, 1, 2], 1), intent);
  assert.deepEqual(visibleIntent(intent, "cards", 2, [], 1), intent);
  assert.equal(visibleIntent(intent, "cards", 1, [], 1), null);
  assert.equal(visibleIntent(intent, "cards", 2, [1], 1), null);
  assert.equal(visibleIntent(intent, "recover", 2, [], 1), null);
  assert.deepEqual(readCrewIntent("brace"), {
    signal: "brace",
    position: "either",
    target: null,
  });
  assert.equal(
    isCrewIntent({ signal: "guard", position: "raft", target: 1 }),
    false,
  );
  assert.equal(
    isCrewIntent({ signal: "warm", position: "raft", target: 3 }),
    false,
  );
  assert.ok(isCrewIntent({ signal: "warm", position: "raft", target: 3 }, 4));
  assert.equal(
    isCrewIntent({ signal: "warm", position: "bridge", target: 0 }),
    false,
  );
  assert.equal(readCrewIntent({ signal: "bad" }), null);
});

function comparePlan(state: Voyage, seat: number) {
  const plan = botPlan(state, seat);
  const move = botMove(state, seat);
  if (state.phase !== "cards" || state.acted.includes(seat)) {
    assert.equal(plan, null);
    return;
  }
  assert.ok(plan && move);
  const next = play(state, move.id);
  const warmed = next.crew.flatMap((s, i) =>
    s.cold < (state.crew[i]?.cold ?? 0) ? [i] : [],
  );
  const hullRisk = next.hull < state.hull;
  const coldRisk = next.crew.some(
    (s, i) => s.cold > (state.crew[i]?.cold ?? 0),
  );
  assert.equal(
    plan.risk,
    hullRisk ? (coldRisk ? "both" : "hull") : coldRisk ? "cold" : null,
  );
  if (plan.goal === "warm")
    assert.equal(plan.target, warmed.length === 1 ? warmed[0] : null);
  if (plan.goal === "repair") assert.ok(next.hull > state.hull);
  if (plan.goal === "guard") assert.ok(next.guard > state.guard);
  if (plan.goal === "counter")
    assert.ok(
      next.plays.at(-1)?.markedChannel || next.plays.at(-1)?.luredCreature,
    );
  if (plan.goal === "supply")
    assert.ok(next.crew.some((s, i) => s.food > (state.crew[i]?.food ?? 0)));
  assert.ok(botPlanLabel(plan, state.crew));
  assert.ok(!Object.hasOwn(plan, "card") && !Object.hasOwn(plan, "id"));
}

await test("bot role estimates and actual planned costs near every audited storm and crossing do not alter accepted moves", () => {
  let severe = 0;
  for (const f of Object.values(settlementReplays)) {
    let s = start(f.seed, f.rulesVersion);
    for (const id of f.history) {
      if (s.phase === "board") {
        const before = JSON.stringify(s);
        for (const seat of [1, 2]) {
          const roles = botRolePlans(s, seat);
          assert.ok(roles);
          assert.deepEqual(roles.water, botPlan(play(s, `swim-${seat}`), seat));
          assert.ok(roles.raft);
          assert.equal(JSON.stringify(s), before);
        }
      }
      if (s.phase === "cards") {
        for (const seat of [0, 1, 2]) comparePlan(s, seat);
        if (s.hull <= 2 || s.crew.some(({ cold }) => cold >= 4)) severe++;
      }
      s = play(s, id);
    }
    if (s.phase !== "board") assert.equal(botRolePlans(s, 1), null);
  }
  assert.ok(severe > 10);
  const state = ["spar", "course-wreck", "swim-1"].reduce(play, start(0, 31));
  for (const players of [1, 2]) {
    const first = botMove(state, 0);
    assert.ok(first);
    let next = playWithBots(state, first.id, players);
    if (players === 2) {
      const second = botMove(next.state, 1);
      assert.ok(second);
      const covered = playWithBots(next.state, second.id, players);
      next = {
        state: covered.state,
        history: [...next.history, ...covered.history],
      };
    }
    assert.equal(next.state.phase, "event");
    assert.deepEqual(next.history.reduce(play, state), next.state);
  }
});
