import assert from "node:assert/strict";
import test from "node:test";
import { defaultRoster, moves, play, rulesVersion } from "@seventh-tide/rules";
import { seatMoves, playWithBots, botMove } from "@seventh-tide/rules/crew";
import { practiceGuide, practiceStart } from "../web/game/practice.ts";
import { VoyageSession } from "../web/game/session.ts";
import { projectGame } from "../web/game/model.ts";
import { animationPrior } from "../web/game/motion-plan.ts";
import { watchSeals } from "../web/game/survival-view.ts";

await test("practice follows the shared opening and all five phases without inventing choices", () => {
  for (const opening of moves(practiceStart(defaultRoster))) {
    for (const course of ["course-wreck", "course-refuge", "course-open"]) {
      let state = practiceStart(defaultRoster);
      assert.equal(practiceGuide(state).step, 1);
      state = play(state, opening.id);
      assert.equal(practiceGuide(state).step, 2);
      state = play(state, course);
      assert.equal(practiceGuide(state).step, 3);
      state = play(state, "swim-0");
      assert.equal(practiceGuide(state).step, 4);
      const card = botMove(state, 0);
      assert.ok(card);
      state = playWithBots(state, card.id, 1).state;
      assert.equal(practiceGuide(state).step, 5);
      for (const move of moves(state)) {
        const result = play(state, move.id);
        assert.ok(practiceGuide(result).complete);
        const v = projectGame({
          state: result,
          practiceActive: true,
          setup: false,
          online: false,
          resume: false,
          busy: false,
          error: "",
          notice: "",
        });
        assert.deepEqual(v.moves, []);
        assert.ok(watchSeals(v).every((seal) => seal.done));
      }
    }
  }
});
await test("practice, retry and leaving never update the saved solo voyage or chosen crew", (t) => {
  const saved = JSON.stringify({
    rulesVersion,
    roster: ["farah", "ivo", "nell"],
    seed: 123,
    history: [],
  });
  const memory = new Map([["seventh-tide-v1", saved]]);
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => memory.set(key, value),
    },
  });
  Object.defineProperty(globalThis, "location", {
    configurable: true,
    value: { search: "", hash: "", href: "http://localhost/" },
  });
  t.after(() => {
    Reflect.deleteProperty(globalThis, "localStorage");
    Reflect.deleteProperty(globalThis, "location");
  });
  const session = new VoyageSession();
  const original = structuredClone(session.state);
  assert.equal(session.setup, true);
  session.beginPractice();
  assert.equal(session.practiceActive, true);
  assert.deepEqual(session.state.roster, original.roster);
  for (let i = 0; i < 6 && !practiceGuide(session.state).complete; i++) {
    const options = seatMoves(session.state, 0, 1);
    const move =
      session.state.phase === "cards" ? botMove(session.state, 0) : options[0];
    assert.ok(move);
    session.act(move.id, session.state);
  }
  assert.ok(practiceGuide(session.state).complete);
  const settled = structuredClone(session.state);
  const view = (state: typeof settled, practiceActive: boolean) =>
    projectGame({
      state,
      practiceActive,
      setup: false,
      online: false,
      resume: false,
      busy: false,
      error: "",
      notice: "",
    });
  const completedView = view(settled, true);
  const retryView = view(practiceStart(session.roster), true);
  assert.equal(animationPrior(completedView, retryView), undefined);
  assert.equal(animationPrior(completedView, view(original, false)), undefined);
  assert.equal(animationPrior(retryView, retryView), retryView);
  assert.equal(
    animationPrior({ ...retryView, mode: "join" }, retryView),
    undefined,
  );
  session.act("swim-0", session.state);
  assert.deepEqual(session.state, settled);
  assert.equal(memory.get("seventh-tide-v1"), saved);
  session.retryPractice();
  assert.equal(practiceGuide(session.state).step, 1);
  session.endPractice();
  assert.equal(session.practiceActive, false);
  assert.deepEqual(session.state, original);
  assert.equal(session.setup, true);
  assert.equal(memory.get("seventh-tide-v1"), saved);
});

await test("every legal solo practice decision finishes the drill, including unwise choices", () => {
  let completed = 0;
  let failures = 0;
  const rosters = [
    defaultRoster,
    ["farah", "ivo", "nell"],
    ["leif", "signe", "yara"],
  ] as const;
  for (const roster of rosters) {
    const explore = (
      state: ReturnType<typeof practiceStart>,
      count: number,
    ) => {
      if (practiceGuide(state).complete) {
        assert.ok(count <= 6);
        completed++;
        failures += Number(state.phase === "lost");
        return;
      }
      const choices = seatMoves(state, 0, 1);
      assert.ok(choices.length);
      for (const choice of choices)
        explore(playWithBots(state, choice.id, 1).state, count + 1);
    };
    explore(practiceStart(roster), 0);
  }
  assert.ok(completed >= 200);
  assert.ok(failures > 0);
});
