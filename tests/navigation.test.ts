import assert from "node:assert/strict";
import test from "node:test";
import {
  courses,
  currentEvent,
  moves,
  play,
  previewRoutes,
  rulesVersion,
  start,
  type Voyage,
} from "@seventh-tide/rules";
import { seatMoves, channelScouts } from "@seventh-tide/rules/crew";
import { profiles, sail } from "../verification/voyage/sail.ts";
import { projectGame } from "../web/game/model.ts";

const protectedEncounters = [
  "Something under the raft",
  "The drifting locker",
  "The undertow",
];

function chart(seed: number, version = rulesVersion) {
  const initial = start(seed, version);
  const first = initial.salvage[0];
  assert.ok(first);
  return play(initial, first.id);
}

await test("every chart bearing changes two encounters without changing the sealed hand or adding another recovery", () => {
  for (let seed = 0; seed < 64; seed++) {
    const state = chart(seed, 29);
    assert.equal(state.phase, "chart");
    assert.deepEqual(
      moves(state).map((m) => m.id),
      courses.map((c) => c.id),
    );
    assert.throws(() => play(state, "swim-0"), /unavailable/);
    for (const course of courses) {
      const board = play(state, course.id);
      assert.equal(board.phase, "board");
      assert.equal(board.course, course.id);
      assert.equal(board.tide, 1);
      assert.deepEqual(board.deck, state.deck);
      assert.deepEqual(board.crew, state.crew);
      assert.equal(board.hull, state.hull);
      assert.equal(board.events.length, state.events.length);
      assert.equal(
        board.events.filter(([name], i) => name !== state.events[i]?.[0])
          .length,
        2,
      );
      for (const title of protectedEncounters)
        assert.equal(
          board.events.findIndex(([name]) => name === title),
          state.events.findIndex(([name]) => name === title),
        );
      assert.deepEqual(board.events.slice(6), state.events.slice(6));
      for (const hazard of course.encounters)
        assert.ok(board.events.some(([name]) => name === hazard[0]));
      assert.throws(() => play(board, course.id), /unavailable/);
      assert.equal(state.course, undefined);
    }
  }
});

const view = (position: Voyage) =>
  projectGame({
    state: position,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });

await test("only the helm commits the immutable chart course and the public table projects it", () => {
  const state = chart(0);
  for (const helm of [0, 1, 2]) {
    for (const seat of [0, 1, 2])
      assert.deepEqual(
        seatMoves(state, seat, 3, [], helm),
        seat === helm ? moves(state) : [],
      );
  }
  assert.equal(view(state).mode, "chart");
  assert.equal(view(state).title, "Chart the voyage");
  const board = play(state, "course-refuge");
  assert.equal(view(board).course, "course-refuge");
});

function encounter(course: (typeof courses)[number], index: 0 | 1) {
  const state = play(chart(0), course.id);
  const title = course.encounters[index][0];
  const tide = state.events.findIndex(([name]) => name === title) + 1;
  const cards = play({ ...state, tide }, "swim-0");
  return ["float-0", "lash-1", "lash-2"].reduce(play, cards);
}

await test("the hulk and shoal have distinct risk and supply consequences and exact previews", () => {
  const hulk = { ...encounter(courses[0], 0), guard: 0, hull: 5 };
  const shoal = { ...encounter(courses[1], 0), guard: 0, hull: 5 };
  const squall = { ...encounter(courses[2], 1), guard: 0, hull: 5 };
  for (const state of [hulk, shoal, squall]) {
    state.crew = state.crew.map((p) => ({ ...p, cold: 1, food: 0 }));
    for (const route of previewRoutes(state)) {
      const next = play(state, route.id);
      assert.deepEqual(
        route.forecast.cold,
        next.crew.map((p) => p.cold),
      );
      assert.equal(route.forecast.hull, next.hull);
      assert.equal(route.forecast.ration, next.crew[0]?.food);
      assert.equal(route.forecast.outcome, next.phase);
    }
  }
  assert.equal(play(hulk, "dive").tideResult?.ration, 2);
  assert.equal(play(squall, "dive").tideResult?.ration, 0);
  assert.equal(play(shoal, "dive").tideResult?.ration, 0);
  assert.equal(play(shoal, "hull").tideResult?.leeShelter, true);
  assert.deepEqual(
    play(shoal, "hull")
      .crew.slice(1)
      .map((p) => p.cold),
    [0, 0],
  );
});

await test("the glass sea allows the swimmer to mark the channel early, not a raft sailor", () => {
  for (let seed = 0; seed < 64; seed++) {
    const board = play(chart(seed), "course-open");
    const tide =
      board.events.findIndex(([title]) => title === "The glass sea") + 1;
    if (tide >= 6) continue;
    const scouts = channelScouts({ ...board, tide });
    if (!scouts.length) continue;
    const scout = scouts[0];
    assert.ok(scout !== undefined);
    const water = play({ ...board, tide }, "swim-" + scout);
    const clue = currentEvent(water)[1];
    assert.match(clue, /final crossing/);
    assert.equal(clue.match(/Sounding line/g)?.length, 1);
    const marked = play(water, "line-" + scout);
    assert.equal(marked.channelMarked, true);
    const markedView = projectGame({
      state: marked,
      setup: false,
      online: false,
      resume: false,
      busy: false,
      notice: "",
      error: "",
    });
    assert.equal(markedView.clue, "Safe channel marked");
    assert.match(markedView.forecast, /final crossing/);
    assert.doesNotMatch(currentEvent(marked)[1], /Sounding line/);
    const raft = play({ ...board, tide }, "swim-" + ((scout + 1) % 3));
    assert.equal(play(raft, "line-" + scout).channelMarked, false);
    return;
  }
  assert.fail("No early channel fixture");
});

await test("all courses finish and replay on every seat profile; historical voyages retain direct boarding", () => {
  assert.equal(play(start(0, 23), "spar").phase, "board");
  for (const course of courses) {
    for (const profile of profiles) {
      const voyages = Array.from({ length: 32 }, (_, seed) =>
        sail(Math.imul(seed, 2654435761) >>> 0, profile, "cautious", {
          course: course.id,
        }),
      );
      assert.ok(
        voyages.every(
          ({ state, history }) =>
            state.rulesVersion === rulesVersion &&
            state.course === course.id &&
            (state.phase === "won" || state.phase === "lost") &&
            history.filter((id) => id.startsWith("course-")).length === 1,
        ),
      );
      assert.ok(
        voyages.some(({ state }) => state.phase === "won"),
        course.id + " / " + profile.name,
      );
    }
  }
});
