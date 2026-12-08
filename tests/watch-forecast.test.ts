import assert from "node:assert/strict";
import test from "node:test";
import {
  start,
  play,
  moves,
  watchForecast,
  previewWatchActions,
  previewRoutes,
  type Voyage,
} from "@seventh-tide/rules";
import { watchDangerReading } from "../web/watch-reading.ts";
import { watchReplays } from "./fixtures/watch-forecast.ts";
import { projectGame } from "../web/game/model.ts";
import { seatMoves } from "@seventh-tide/rules/crew";

function replay(key: keyof typeof watchReplays) {
  return watchReplays[key].reduce(play, start(0, 31));
}

function read(state: Voyage) {
  const watch = watchForecast(state);
  assert.ok(watch);
  return watch;
}

await test("public card readings agree with legal watch settlement when known plays are complete", () => {
  for (const key of [
    "journey-cards-1",
    "journey-cards-5",
    "journey-cards-7",
    "journey-cards-8",
  ] as const) {
    let state = replay(key);
    assert.equal(read(state).certainty, "pending");
    assert.deepEqual(read(state).pending, [0, 1, 2]);
    while (state.phase === "cards") {
      const choice = moves(state)[0];
      assert.ok(choice);
      const before = structuredClone(state);
      const projected = previewWatchActions(state, [choice])[choice.id];
      assert.deepEqual(state, before);
      state = play(state, choice.id);
      assert.deepEqual(projected, read(state));
    }
    const reference = previewRoutes(state).find(({ id }) => id === "hull");
    assert.ok(reference);
    const watch = read(state);
    assert.equal(watch.certainty, "confirmed");
    assert.deepEqual(watch.pending, []);
    assert.equal(watch.hullAfter, reference.forecast.hull);
    assert.deepEqual(watch.coldAfter, reference.forecast.cold);
    assert.equal(watch.raftCold, reference.forecast.raftCold);
  }
});

await test("pending cold and hull are threshold readings, not terminal outcomes", () => {
  const state = replay("cold-card-event");
  const watch = read(state);
  assert.equal(state.crew[0]?.cold, 5);
  assert.deepEqual(watch.warmthNeeded, [1, 0, 0]);
  assert.equal(watch.pressure?.blocked, 2);
  assert.equal(watch.shelterTarget, 4);
  assert.equal(watch.raftCold, 1);
  assert.equal(watch.coldAfter?.[0], 6);
  assert.equal(play(state, "hull").phase, "lost");
  const safe = play(state, "dive");
  assert.equal(safe.phase, "board");
  assert.equal(safe.crew[0]?.cold, 4);
  const repairable =
    "canvas course-refuge swim-2 lash-1 iron-2 hook-0 hull swim-1 anchor-2 line-1 lantern-0 hull swim-0 float-0 wrap-2-0"
      .split(" ")
      .reduce(play, start(0, 31));
  assert.equal(repairable.hull, 0);
  assert.equal(repairable.phase, "cards");
  assert.equal(read(repairable).hullNeeded, 1);
  const repair = moves(repairable).find(({ id }) => id === "lash-1");
  assert.ok(repair);
  assert.equal(
    previewWatchActions(repairable, [repair])[repair.id]?.hullNeeded,
    0,
  );
  assert.equal(play(repairable, repair.id).hull, 1);
  assert.equal(watchForecast({ ...state, phase: "lost" }), null);
});

await test("provisional readings cannot disclose a private hand or locker find", () => {
  for (const key of [
    "journey-cards-1",
    "journey-cards-3",
    "journey-cards-4",
  ] as const) {
    const state = replay(key);
    const changed = structuredClone(state);
    delete changed.lockerCard;
    delete changed.deck;
    assert.deepEqual(watchForecast(changed), watchForecast(state));
    if (key !== "journey-cards-1") {
      assert.equal(read(state).pressure, null);
      assert.equal(read(state).hullAfter, null);
    }
  }
});

await test("the solo view uses the same public readings and only previews authorized choices", () => {
  const state = replay("journey-cards-5");
  const view = projectGame({
    state,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });
  assert.deepEqual(view.watch, watchForecast(state));
  assert.deepEqual(
    view.watchActions,
    previewWatchActions(state, seatMoves(state, 0, 1)),
  );
  assert.equal(read({ ...state, phase: "board" }).certainty, "boarding");
});

await test("an exact final play can remove all surviving courses, with a legal alternative", () => {
  const state = ["spar", "course-wreck", "swim-0", "comb-2", "hook-1"].reduce(
    play,
    start(1013904226, 31),
  );
  const forecasts = previewWatchActions(state, seatMoves(state, 0, 3));
  const fatal = forecasts["net-0"];
  const safe = forecasts["float-0"];
  assert.ok(fatal && safe);
  assert.deepEqual(fatal.courses, { total: 2, surviving: 0 });
  assert.equal(fatal.pending.length, 0);
  assert.equal(
    watchDangerReading(fatal, true, Object.values(forecasts))?.alternative,
    "Another play can save the watch.",
  );
  assert.match(watchDangerReading(fatal, true)?.title ?? "", /fatal if played/);
  assert.ok((safe.courses?.surviving ?? 0) > 0);
  assert.equal(state.phase, "cards");
  assert.deepEqual(fatal, read(play(state, "net-0")));
  assert.ok(
    previewRoutes(play(state, "net-0")).every(
      ({ forecast }) => forecast.outcome === "lost",
    ),
  );
  assert.ok(
    previewRoutes(play(state, "float-0")).some(
      ({ forecast }) => forecast.outcome !== "lost",
    ),
  );
});

await test("a provisional losing reading does not treat two unknown plays as committed", () => {
  const state = [
    "spar",
    "course-wreck",
    "swim-0",
    "lantern-0",
    "line-1",
    "line-2",
    "dive",
    "swim-1",
  ].reduce(play, start(0, 31));
  const forecasts = previewWatchActions(state, seatMoves(state, 0, 3));
  const fatal = forecasts["lash-0"];
  assert.ok(fatal && forecasts["anchor-0"]);
  assert.equal(fatal.courses?.surviving, 0);
  assert.equal(fatal.pending.length, 2);
  assert.equal(watchDangerReading(fatal, true)?.detail, "2 plays remain.");
  assert.equal(fatal.certainty, "pending");
  assert.equal(play(state, "lash-0").phase, "cards");
});

await test("hypothetical final plays do not disclose private special-event eligibility", () => {
  for (const key of ["journey-cards-3", "journey-cards-4"] as const) {
    let state = replay(key);
    while (state.acted.length < 2) {
      const choice = moves(state)[0];
      assert.ok(choice);
      state = play(state, choice.id);
    }
    const choice = moves(state)[0];
    assert.ok(choice);
    const forecast = previewWatchActions(state, [choice])[choice.id];
    assert.equal(forecast?.courses, null);
    const event = play(state, choice.id);
    assert.equal(event.phase, "event");
    assert.ok(read(event).courses);
  }
});
