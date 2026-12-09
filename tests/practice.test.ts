import assert from "node:assert/strict";
import test from "node:test";
import {
  defaultRoster,
  moves,
  play,
  rulesVersion,
  previewRoutes,
  encounterRequirements,
  challengeOutcome,
} from "@seventh-tide/rules";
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
  session.beginPractice("crossing");
  assert.equal(session.practiceScenario, "crossing");
  assert.deepEqual(session.state.roster, defaultRoster);
  const checkpoint = session.state;
  session.act("swim-0", session.state);
  session.act("rig-0", session.state);
  session.act("hull", session.state);
  assert.equal(session.state.phase, "won");
  assert.equal(
    practiceGuide(session.state, "crossing").verdict,
    "Rescued · charter met",
  );
  session.act("swim-0", session.state);
  assert.equal(session.state.phase, "won");
  session.retryPractice();
  assert.deepEqual(session.state, checkpoint);
  session.endPractice();
  assert.deepEqual(session.state, original);
  assert.equal(memory.get("seventh-tide-v1"), saved);
  assert.equal(memory.size, 1);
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

await test("every legal late-watch decision settles, and the drill demonstrates three distinct results", () => {
  const start = practiceStart(defaultRoster, "crossing");
  assert.equal(start.phase, "board");
  assert.equal(start.tide, 8);
  assert.equal(start.crew[1]?.cold, 4);
  assert.equal(start.hull, 5);
  assert.equal(practiceGuide(start, "crossing").step, 1);
  assert.ok(
    encounterRequirements(start).some(
      (r) => r.id === "channel" && r.state === "locked",
    ),
  );
  assert.ok(
    encounterRequirements(start).some(
      (r) => r.id === "finale" && r.state === "locked",
    ),
  );
  const outcomes = new Set<string>();
  let checked = 0,
    recovered = false;
  for (const swimmer of seatMoves(start, 0, 1)) {
    const cards = playWithBots(start, swimmer.id, 1).state;
    assert.equal(practiceGuide(cards, "crossing").step, 2);
    for (const card of seatMoves(cards, 0, 1)) {
      const event = playWithBots(cards, card.id, 1).state;
      assert.equal(event.phase, "event");
      assert.equal(practiceGuide(event, "crossing").step, 3);
      assert.ok(
        !moves(event).some((m) => m.id === "channel" || m.id === "finale"),
      );
      for (const route of previewRoutes(event)) {
        const result = play(event, route.id);
        assert.ok(result.phase === "won" || result.phase === "lost");
        const guide = practiceGuide(result, "crossing");
        assert.equal(guide.complete, true);
        assert.ok(guide.verdict);
        outcomes.add(
          result.phase === "won"
            ? challengeOutcome("ironbound", result)
            : "lost",
        );
        if (
          (event.crew[1]?.cold ?? 0) >= 5 &&
          (result.crew[1]?.cold ?? 5) < 5 &&
          route.forecast.raftCold === -1
        )
          recovered = true;
        const view = projectGame({
          state: result,
          practiceActive: true,
          practiceScenario: "crossing",
          setup: false,
          online: false,
          resume: false,
          busy: false,
          error: "",
          notice: "",
        });
        assert.deepEqual(view.moves, []);
        assert.equal(view.report, undefined);
        assert.equal(watchSeals(view).length, 3);
        assert.ok(watchSeals(view).every((s) => s.done));
        checked++;
      }
    }
  }
  assert.deepEqual([...outcomes].toSorted(), ["failed", "lost", "met"]);
  assert.ok(
    recovered,
    "spare brace rescues a sailor temporarily at fatal cold",
  );
  assert.ok(checked >= 20);
});
