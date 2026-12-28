import { flame, mimicMotion } from "../web/game/raft/mimic-motion.ts";
import {
  mimicCourse,
  commonMimicCourse,
  mimicWarning,
  mimicResult,
} from "../web/game/mimic-reading.ts";
import { courseReading } from "../web/game/raft/course-reading.ts";
import { handReading } from "../web/game/hand-reading.ts";
import { mawMotion } from "../web/game/raft/maw-motion.ts";
import assert from "node:assert/strict";
import test from "node:test";
import {
  creatureIn,
  creaturePressure,
  encounterNarrative,
  currentEvent,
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
import {
  creatureSighting,
  newSighting,
  confirmedCreatureImpact,
  creatureReaction,
  creatureReceiptReading,
} from "../web/game/encounter-view.ts";
import { lastWatchReceipt } from "../web/game/survival-view.ts";
import { voyageCues } from "../web/game/audio-plan.ts";
import { creatureReactionReplays } from "./fixtures/creature-reactions.ts";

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
  assert.equal(route.breakdown.creatureHull, next.tideResult?.pursuitHull ?? 0);
  assert.equal(
    route.breakdown.water.creature,
    next.tideResult?.pursuitCold ?? 0,
  );
  assert.equal(
    route.breakdown.supply.stolen,
    next.tideResult?.pursuitRation ?? 0,
  );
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

await test("sighting readings use public creature pressure, distinguish the ward, and preserve the narrative", () => {
  for (const course of [
    "course-wreck",
    "course-refuge",
    "course-open",
  ] as const) {
    const s = setup(course);
    const creature = creatureIn(s);
    assert.ok(creature);
    const exposed = project(s);
    assert.equal(exposed.forecast, encounterNarrative(s)[1]);
    assert.ok(currentEvent(s)[1].includes(creature.name));
    assert.equal(exposed.sighting?.state, "closing");
    assert.deepEqual(exposed.sighting?.ward, {
      brace: 0,
      required: creature.brace,
    });
    assert.equal(exposed.sighting?.counter, creature.counterName);
    assert.equal(exposed.sighting?.adverse, true);
    s.guard = creature.brace;
    const warded = project(s);
    assert.equal(warded.sighting?.state, "held");
    assert.equal(warded.sighting?.adverse, false);
    assert.ok(newSighting(exposed, warded));
    assert.ok(voyageCues(exposed, warded).some((c) => c.cue === "blocked"));
    assert.equal(newSighting(warded, warded), undefined);
    assert.equal(newSighting(undefined, warded), undefined);
    assert.equal(newSighting({ ...warded, mode: "join" }, warded), undefined);
    assert.deepEqual(voyageCues(warded, warded), []);
    assert.ok(s.deck);
    s.deck.hands[1] = [creature.counter, "line"];
    const diverted = project(play(s, creature.counter + "-1"));
    assert.equal(diverted.sighting?.state, "diverted");
    assert.equal(diverted.sighting?.ward, undefined);
    assert.equal(
      creatureSighting({
        id: creature.id,
        phase: "board",
        reef: "following",
        brace: 5,
      })?.state,
      "crossing",
    );
    assert.match(
      creatureSighting({
        id: creature.id,
        phase: "event",
        reef: "drawn-off",
        brace: 0,
      })?.detail ?? "",
      /echo crossing opens/,
    );
    assert.equal(
      creatureSighting({
        id: creature.id,
        phase: "board",
        grip: true,
        brace: 0,
      })?.state,
      "gripping",
    );
    assert.equal(
      creatureSighting({
        id: creature.id,
        phase: "lost",
        pursuit: "closing",
        brace: 0,
      }),
      undefined,
    );
  }
  const mimic = {
    id: "mimic" as const,
    phase: "event" as const,
    pursuit: "closing",
    brace: 0,
  };
  assert.match(
    creatureSighting({ ...mimic, swimmerRations: 1 })?.detail ?? "",
    /held ration/,
  );
  assert.match(
    creatureSighting({ ...mimic, swimmerRations: 0 })?.detail ?? "",
    /swimmer cold/,
  );
  assert.match(
    creatureSighting({ ...mimic, phase: "board" })?.detail ?? "",
    /held ration or/,
  );
});

await test("the last-watch receipt and creature impact report actual separate losses", () => {
  for (const course of [
    "course-wreck",
    "course-refuge",
    "course-open",
  ] as const) {
    const s = setup(course);
    if (course === "course-wreck") s.guard = 1;
    s.phase = "event";
    s.acted = [0, 1, 2];
    const before = project(s);
    const after = project(settle(s));
    assert.ok(after.result);
    const impact = confirmedCreatureImpact(after.result);
    assert.deepEqual(
      impact,
      course === "course-wreck"
        ? { resource: "hull", sailor: null, amount: -1 }
        : course === "course-refuge"
          ? { resource: "ration", sailor: 0, amount: -1 }
          : { resource: "cold", sailor: 0, amount: 1 },
    );
    const receipt = lastWatchReceipt({
      ...after,
      mode: "board",
      tide: after.result.tide + 1,
    });
    assert.equal(receipt?.pursuit?.marker, impact?.resource);
    assert.ok(
      voyageCues(before, after).some(
        (c) =>
          c.cue ===
          (impact?.resource === "hull"
            ? "hull-hit"
            : impact?.resource === "ration"
              ? "ration-spent"
              : "cold"),
      ),
    );
  }
});

await test("real counter and attack histories emit their own confirmed reaction once", () => {
  for (const [key, f] of Object.entries(creatureReactionReplays)) {
    const before = f.history.reduce(play, start(f.seed, f.version));
    const after = play(before, f.choice);
    const current = project(after),
      prior = project(before);
    const reaction = creatureReaction(prior, current);
    assert.ok(reaction, key);
    const expected =
      key === "grip-prepare"
        ? "prepare"
        : key.endsWith("-attack")
          ? "attack"
          : "release";
    assert.equal(reaction.kind, expected, key);
    const audio = voyageCues(prior, current).filter(
      (c) => c.cue === reaction.cue,
    );
    assert.equal(audio.length, 1, key);
    assert.equal(audio[0]?.delay, reaction.delay / 1000, key);
    assert.equal(audio[0]?.pan, reaction.id === "mimic" ? 0.55 : 0, key);
    assert.equal(creatureReaction(current, current), undefined, key);
    assert.equal(creatureReaction(undefined, current), undefined, key);
    assert.equal(
      creatureReaction({ ...prior, mode: "join" }, current),
      undefined,
      key,
    );
    if (expected === "attack") {
      const reading = creatureReceiptReading(current);
      assert.equal(reading?.kind, "attack", key);
      assert.ok(
        reading?.caption.includes(
          current.creature === "maw"
            ? "−1 hull"
            : current.creature === "mimic"
              ? "−1 held ration"
              : "+1 swimmer cold",
        ),
        key,
      );
    }
    if (key === "grip-ready")
      assert.equal(creatureReceiptReading(current)?.caption, "Grip released");
  }
});

await test("missed coordination warns once without predicting an attack; warding is a separate reaction", () => {
  const f = creatureReactionReplays["maw-attack"];
  const before = f.history.slice(0, -1).reduce(play, start(f.seed, f.version));
  const choice = f.history.at(-1);
  assert.ok(choice);
  const after = play(before, choice);
  const previous = project(before),
    current = project(after);
  assert.equal(creatureReaction(previous, current)?.kind, "miss");
  assert.equal(creatureReaction(current, current), undefined);
  assert.equal(creatureReceiptReading(current)?.kind, undefined);
  const state = setup("course-wreck", 34);
  const exposed = project(state);
  state.guard = 2;
  const warded = project(state);
  assert.equal(creatureReaction(exposed, warded)?.kind, "ward");
});

await test("the Maw keeps its grip until release and withdraws with the confirmed cue", () => {
  const cue = {
    id: "maw",
    kind: "release",
    cue: "maw-release",
    delay: 140,
    duration: 900,
  } as const;
  const resting = mawMotion("gripping", undefined, 0, false);
  assert.deepEqual(mawMotion("diverted", cue, 139, false), resting);
  const mid = mawMotion("diverted", cue, 590, false);
  assert.ok(mid.reach > resting.reach);
  assert.equal(mid.light, 0.5);
  const gone = mawMotion("diverted", cue, 1040, false);
  assert.equal(gone.light, 0);
  assert.deepEqual(mawMotion("diverted", cue, 0, true), gone);
  for (const kind of ["prepare", "miss", "attack"] as const) {
    const reaction = { ...cue, kind };
    const movement = mawMotion("gripping", reaction, 590, false);
    assert.notEqual(movement.twist, 0);
    assert.equal(movement.light, 1);
    assert.deepEqual(mawMotion("gripping", reaction, 1040, false), resting);
    assert.deepEqual(mawMotion("gripping", reaction, 590, true), resting);
    assert.deepEqual(
      mawMotion("gripping", { ...reaction, id: "choir" }, 590, false),
      resting,
    );
  }
  const closing = mawMotion("closing", undefined, 0, false);
  const held = mawMotion("held", undefined, 0, false);
  assert.ok(closing.reach > resting.reach && held.reach > closing.reach);
  const ward = { ...cue, kind: "ward" } as const;
  assert.equal(mawMotion("held", ward, 0, false).reach, closing.reach);
  assert.deepEqual(mawMotion("held", ward, 1040, false), held);
});

await test("the Mimic copies the lamp, falls back under brace and disappears on release", () => {
  const resting = mimicMotion("gripping", undefined, 0, 900);
  const distant = mimicMotion("following", undefined, 0, 900);
  const held = mimicMotion("held", undefined, 0, 900);
  assert.ok(resting.scale > distant.scale && distant.scale > held.scale);
  assert.equal(resting.light, flame(540));
  const f = creatureReactionReplays["mimic-counter"];
  const before = f.history.reduce(play, start(f.seed, f.version));
  const release = creatureReaction(
    project(before),
    project(play(before, f.choice)),
  );
  assert.equal(release?.from, "following");
  assert.deepEqual(mimicMotion("diverted", release, 900, 900), distant);
  const cue = {
    id: "mimic",
    kind: "release",
    delay: 100,
    duration: 800,
    cue: "mimic-release",
  } as const;
  assert.equal(mimicMotion("diverted", cue, 800, 900).opacity, 1);
  assert.equal(mimicMotion("diverted", cue, 400, 900).opacity, 0.5);
  assert.equal(mimicMotion("diverted", cue, 0, 900).light, 0);
  assert.equal(mimicMotion("diverted", cue, 800, 0).opacity, 0);
  const strike = { ...cue, kind: "attack", cue: "mimic-attack" } as const;
  const still = mimicMotion("closing", undefined, 0, 0);
  assert.deepEqual(mimicMotion("closing", strike, 700, 0), still);
  assert.ok(mimicMotion("closing", strike, 400, 900).x < still.x);
});

await test("the Mimic names the held ration before and after the order", () => {
  const f = creatureReactionReplays["mimic-attack"];
  const s = f.history.reduce(play, start(f.seed, f.version));
  const event = project(s);
  assert.match(commonMimicCourse(event), /Nell’s ration/);
  const chain = event.routes.find((r) => r.id === "chain");
  assert.ok(chain);
  assert.match(courseReading(event, chain).price, /Nell \+2 rations/);
  assert.match(courseReading(event, chain).mimic, /steals Nell’s ration/);
  assert.doesNotMatch(courseReading(event, chain).price, /−1 ration/);
  assert.match(mimicResult(project(play(s, f.choice))), /stole Nell’s ration/);
  const board = project(
    f.history.slice(0, -4).reduce(play, start(f.seed, f.version)),
  );
  assert.match(mimicWarning(board, board.crew[0]), /Mara risks 1 extra cold/);
  assert.match(mimicWarning(board, board.crew[2]), /Nell risks 1 held ration/);
});

await test("the grip prints belong to the Mimic and only the raft can draw it away", () => {
  const f = creatureReactionReplays["grip-ready"];
  const grip = project(f.history.reduce(play, start(f.seed, f.version)));
  assert.deepEqual(
    grip.routes.map((r) => courseReading(grip, r).art),
    ["watch-mimic-pry.webp", "watch-mimic-cut.webp", "watch-mimic-haul.webp"],
  );
  assert.deepEqual(
    grip.routes.map((r) => mimicCourse(grip, r)),
    ["Mimic lets go", "Mimic follows", "Mimic follows"],
  );
  const counter = creatureReactionReplays["mimic-counter"];
  const before = counter.history
    .slice(0, -1)
    .reduce(play, start(counter.seed, counter.version));
  for (const seat of [0, 2]) {
    const hand = project(play(before, "swim-" + seat));
    const lantern = hand.hand.find((c) =>
      c.moves.some((m) => m.id === counter.choice),
    );
    assert.ok(lantern);
    assert.equal(
      handReading(hand, lantern).detail.includes("Draw the Mimic away"),
      seat === 2,
    );
  }
});

await test("an empty swimmer pays cold before recovery", () => {
  const s = setup("course-refuge", 34);
  assert.ok(s.crew[0]);
  s.crew[0].food = 0;
  s.phase = "event";
  s.acted = [0, 1, 2];
  const event = project(s);
  const route = event.routes.find((r) => r.breakdown.water.creature);
  assert.ok(route);
  assert.match(mimicCourse(event, route), /Mara \+1 cold/);
  const after = project(play(s, route.id));
  assert.match(mimicResult(after), /Mara \+1 cold/);
});
