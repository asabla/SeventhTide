import assert from "node:assert/strict";
import test from "node:test";
import {
  creatureIn,
  creaturePressure,
  courseCreature,
  play,
  start,
  moves,
  previewRoutes,
  seaPursuit,
  reefPursuit,
  type CourseId,
  type Voyage,
} from "@seventh-tide/rules";
import { projectGame } from "../web/game/model.ts";
import { voyageCues } from "../web/game/audio-plan.ts";

const setup = (course: CourseId, version = 28) => {
  const opening = start(11, version);
  const salvage = opening.salvage[0];
  assert.ok(salvage);
  const state = [salvage.id, course, "swim-0"].reduce(play, opening);
  state.tide = 2;
  state.creatureFollowing = true;
  state.creatureClosing = true;
  state.crew.forEach((s) => {
    s.cold = 0;
    s.food = 1;
  });
  state.hull = 4;
  state.guard = 0;
  return state;
};
const project = (state: Voyage) =>
  projectGame({
    state,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });
const settle = (s: Voyage) => {
  s.phase = "event";
  s.acted = [0, 1, 2];
  const route = previewRoutes(s).find((r) => r.id === "hull");
  assert.ok(route);
  const next = play(s, route.id);
  assert.equal(next.hull, route.forecast.hull);
  assert.deepEqual(
    next.crew.map((p) => p.cold),
    route.forecast.cold,
  );
  assert.equal(
    next.crew[0]?.food,
    (s.crew[0]?.food ?? 0) +
      route.forecast.ration -
      (route.forecast.pursuitRation ?? 0),
  );
  assert.equal(next.phase, route.forecast.outcome);
  return next;
};

await test("the Iron Maw is not held back by one brace and inflicts separate hull damage", () => {
  const state = setup("course-wreck");
  state.guard = 1;
  const next = settle(state);
  assert.equal(next.tideResult?.pursuitHull, 1);
  assert.equal(next.tideResult?.pursuitCold, undefined);
  assert.equal(next.creatureClosing, true);
  const braced = setup("course-wreck");
  braced.guard = 2;
  const safe = settle(braced);
  assert.equal(safe.tideResult?.pursuitHull, undefined);
  assert.equal(safe.creatureClosing, undefined);
});

await test("the Mimic steals held stock, not newly recovered supplies, and charges cold only when empty", () => {
  const state = setup("course-refuge");
  const next = settle(state);
  assert.equal(next.tideResult?.pursuitRation, 1);
  assert.equal(next.crew[0]?.food, 0);
  const empty = setup("course-refuge");
  const swimmer = empty.crew[0];
  assert.ok(swimmer);
  swimmer.food = 0;
  const exposed = settle(empty);
  assert.equal(exposed.tideResult?.pursuitRation, undefined);
  assert.equal(exposed.tideResult?.pursuitCold, 1);
});

await test("all three creatures have a separate counter and cannot be diverted from the water", () => {
  for (const course of [
    "course-wreck",
    "course-refuge",
    "course-open",
  ] as const) {
    const creature = courseCreature(course);
    assert.ok(creature);
    for (const [seat, lured] of [
      [0, false],
      [1, true],
    ] as const) {
      const state = setup(course);
      assert.ok(state.deck);
      state.deck.hands[seat] = [creature.counter, "line"];
      const move = creature.counter + "-" + seat;
      assert.ok(moves(state).some((m) => m.id === move));
      const next = play(state, move);
      assert.equal(Boolean(next.plays.at(-1)?.luredCreature), lured);
      assert.equal(seaPursuit(next), lured ? "drawn-off" : "closing");
      if (lured) assert.equal(next.guard, 0);
    }
  }
});

await test("the Choir keeps exposure pressure and legacy course creatures keep bell pursuit", () => {
  const next = settle(setup("course-open"));
  assert.equal(next.tideResult?.pursuitCold, 1);
  const archived = setup("course-wreck", 27);
  assert.equal(creatureIn(archived), undefined);
  assert.ok(archived.deck);
  archived.deck.hands[1] = ["bell", "line"];
  assert.equal(seaPursuit(play(archived, "bell-1")), "drawn-off");
  assert.deepEqual(creaturePressure("mimic", true, 2, 0), {
    hull: 0,
    ration: 0,
    cold: 0,
  });
});

await test("each counter opens a reef crossing and an undertow gear cut avoids all creature pressure", () => {
  for (const course of [
    "course-wreck",
    "course-refuge",
    "course-open",
  ] as const) {
    const state = setup(course),
      creature = courseCreature(course);
    assert.ok(creature && state.deck);
    state.tide = 8;
    state.deck.hands[1] = [creature.counter, "line"];
    const after = play(state, creature.counter + "-1");
    assert.equal(reefPursuit(after), "drawn-off");
    const undertow = setup(course);
    const index = undertow.events.findIndex((e) => e[0] === "The undertow");
    assert.ok(index >= 0);
    undertow.tide = index + 1;
    undertow.phase = "event";
    undertow.acted = [0, 1, 2];
    const cut = play(undertow, "cut-gear");
    assert.equal(cut.tideResult?.pursuitHull, undefined);
    assert.equal(cut.tideResult?.pursuitRation, undefined);
    assert.equal(cut.tideResult?.pursuitCold, undefined);
    assert.equal(cut.creatureFollowing, false);
  }
});

await test("creature-specific art and calls follow public state without replaying on polls", () => {
  for (const [course, cue, id] of [
    ["course-wreck", "iron-maw", "maw"],
    ["course-refuge", "lantern-mimic", "mimic"],
    ["course-open", "drowned-choir", "choir"],
  ] as const) {
    const state = setup(course);
    const distant = { ...state };
    delete distant.creatureClosing;
    const prior = project(distant);
    const view = project(state);
    assert.equal(view.art, `creature-${id}.webp`);
    assert.ok(voyageCues(prior, view).some((c) => c.cue === cue));
    assert.deepEqual(voyageCues(view, view), []);
  }
});
