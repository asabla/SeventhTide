import assert from "node:assert/strict";
import test from "node:test";
import { play, start } from "@seventh-tide/rules";
import { profiles, sail } from "../verification/voyage/sail.ts";
import { projectGame, type GameView } from "../web/game/model.ts";
import {
  boardingForecast,
  endingReadings,
  lastWatchReceipt,
  raftForecast,
  stormStage,
  watchSeals,
  weatherIntensity,
} from "../web/game/survival-view.ts";
import { newTideResult, settlementChanges } from "../web/game/motion-plan.ts";
import { voyageCues } from "../web/game/audio-plan.ts";
import { endingPlan } from "../web/game/ending-plan.ts";
import {
  approachWeather,
  seaState,
  weatherProfile,
} from "../web/game/weather-plan.ts";

function view(state: ReturnType<typeof start>) {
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

function views(version: 22 | 23) {
  const { history } = sail(0, profiles[0], "cautious", { version });
  let state = start(0, version);
  const result = [view(state)];
  for (const id of history) {
    state = play(state, id);
    result.push(view(state));
  }
  return result;
}
const voyage = views(23);
function find(mode: GameView["mode"], tide: number) {
  const found = voyage.find((v) => v.mode === mode && v.tide === tide);
  assert.ok(found, `${mode}:${tide}`);
  return found;
}

await test("the finale displays two progress seals without changing archived voyages", () => {
  const breakers = watchSeals(find("event", 7));
  assert.equal(breakers.length, 8);
  assert.equal(breakers[6]?.current, true);
  assert.equal(breakers[7]?.crossing, true);
  assert.equal(breakers[7]?.done, false);
  const crossing = watchSeals(find("board", 8));
  assert.equal(crossing[6]?.done, true);
  assert.equal(crossing[7]?.current, true);
  assert.ok(watchSeals(find("won", 8)).every((s) => s.done));
  assert.equal(watchSeals(view(start(0, 22))).length, 7);
  assert.ok(watchSeals(view(start(0, 23))).every((s) => !s.done && !s.current));
});

await test("boarding shows conditional risk and weather rises through the storm and both final watches", () => {
  const open = find("board", 4),
    storm = find("board", 5),
    breakers = find("board", 7),
    crossing = find("board", 8);
  assert.deepEqual(boardingForecast(open, 2), {
    exposure: 2,
    warmth: 0,
    margin: 0,
    projected: 4,
    needsWarmth: false,
  });
  assert.deepEqual(boardingForecast(storm, 2), {
    exposure: 3,
    warmth: 1,
    margin: 0,
    projected: 5,
    needsWarmth: true,
  });
  assert.deepEqual([open, storm, breakers, crossing].map(stormStage), [
    "open",
    "storm",
    "breakers",
    "crossing",
  ]);
  // Isolate weather stage from creature pursuit.
  const forces = [open, storm, breakers, crossing].map((v) =>
    weatherIntensity({ ...v, pursuit: "" }),
  );
  assert.ok(forces.every((f, i) => i === 0 || f > (forces[i - 1] ?? 0)));
  assert.ok(weatherIntensity(find("won", 8)) < weatherIntensity(open));
});

await test("raft readings show every actual projected sailor value, including clamped recovery at zero", () => {
  for (const v of voyage.filter((position) => position.mode === "event")) {
    for (const route of v.routes) {
      const raft = raftForecast(v, route);
      assert.ok(raft);
      assert.equal(raft.sailors.length, 2);
      for (const s of raft.sailors) {
        const sailor = v.crew.find((p) => p.name === s.name);
        assert.ok(sailor);
        assert.equal(s.before, sailor.cold);
        assert.equal(s.after, route.forecast.cold[sailor.seat]);
      }
      assert.equal(
        raft.marker,
        route.forecast.raftCold === -1
          ? "shelter"
          : route.forecast.raftCold === 1
            ? "exposed"
            : "brace",
      );
    }
  }
  const archived = views(22).find((v) => v.mode === "event");
  assert.ok(archived && archived.routes[0]);
  assert.equal(raftForecast(archived, archived.routes[0]), undefined);
});

await test("settlement plays once per confirmed result and reports actual changes, not forecasts or room polls", () => {
  let resolutions = 0;
  const cues = new Set<string>();
  for (let i = 1; i < voyage.length; i++) {
    const prior = voyage[i - 1],
      now = voyage[i];
    assert.ok(prior && now);
    const result = newTideResult(prior, now);
    const sound = voyageCues(prior, now);
    sound.forEach((c) => cues.add(c.cue));
    assert.deepEqual(voyageCues(now, now), []);
    assert.equal(newTideResult(now, now), undefined);
    assert.equal(newTideResult(undefined, now), undefined);
    assert.deepEqual(settlementChanges(now, now), []);
    assert.deepEqual(settlementChanges(undefined, now), []);
    if (!result) continue;
    resolutions++;
    const changes = settlementChanges(prior, now);
    for (const change of changes) {
      const amount: number =
        change.resource === "hull"
          ? now.hull - prior.hull
          : change.resource === "brace"
            ? now.brace - prior.brace
            : change.resource === "cold"
              ? (now.crew[change.sailor ?? 0]?.cold ?? 0) -
                (prior.crew[change.sailor ?? 0]?.cold ?? 0)
              : (now.crew[change.sailor ?? 0]?.ration ?? 0) -
                (prior.crew[change.sailor ?? 0]?.ration ?? 0);
      assert.equal(amount, change.amount);
      assert.notEqual(amount, 0);
    }
    if (result.raftCold === -1)
      assert.ok(sound.some((p) => p.cue === "shelter"));
    if (result.raftCold === 1)
      assert.ok(sound.some((p) => p.cue === "exposed"));
    if (now.mode === "board") assert.ok(lastWatchReceipt(now));
  }
  assert.equal(resolutions, 8);
  const victory = find("won", 8);
  for (const cue of [
    "storm-rise",
    "breaker-swell",
    "crossing-bell",
    "blocked",
    "ration-gain",
    "ration-spent",
    endingPlan(
      true,
      victory.hull,
      victory.crew.map((p) => p.cold),
    ).cue,
  ])
    assert.ok(cues.has(cue), cue);
  assert.equal(lastWatchReceipt(find("event", 8)), undefined);
  assert.deepEqual(
    endingReadings(victory).map((r) => r.title),
    ["HULL DAMAGE", "SWIMMER EXPOSURE", "RAFT EXPOSURE", "SUPPLIES"],
  );
  assert.equal(endingReadings(views(22).at(-1) ?? victory).length, 0);
});

await test("the new storm and crossing announce the exact exposure thresholds", () => {
  const open = find("board", 4);
  const newStorm = { ...open, rulesVersion: 31 };
  assert.equal(stormStage(newStorm), "storm");
  assert.deepEqual(boardingForecast(newStorm, 2), {
    exposure: 3,
    warmth: 1,
    margin: 0,
    projected: 5,
    needsWarmth: true,
  });
  assert.equal(stormStage({ ...newStorm, tide: 3 }), "open");
  assert.deepEqual(boardingForecast({ ...newStorm, tide: 8 }, 1), {
    exposure: 4,
    warmth: 1,
    margin: 0,
    projected: 5,
    needsWarmth: true,
  });
  assert.ok(
    voyageCues({ ...newStorm, tide: 3 }, newStorm).some(
      (c) => c.cue === "storm-rise",
    ),
  );
});

await test("weather and sound follow the same public watch, independent of private plays", () => {
  const open = find("board", 4);
  const storm = find("board", 5);
  const breakers = find("board", 7);
  const crossing = find("board", 8);
  const shore = find("won", 8);
  const lost = { ...crossing, mode: "lost" as const };
  assert.deepEqual(
    [undefined, open, storm, breakers, crossing, shore, lost].map(seaState),
    ["harbour", "open", "storm", "breakers", "crossing", "shore", "lost"],
  );
  assert.equal(
    seaState({ ...open, mode: "event", pursuit: "closing" }),
    "open",
  );
  assert.equal(seaState({ ...storm, mode: "chart" }), "harbour");
  const conditions = [open, storm, breakers, crossing].map((v) =>
    weatherProfile({ ...v, pursuit: "" }),
  );
  for (let i = 1; i < conditions.length; i++) {
    const before = conditions[i - 1],
      after = conditions[i];
    assert.ok(before && after);
    assert.ok(after.rain > before.rain);
    assert.ok(after.lantern < before.lantern);
    assert.ok(after.shadow > before.shadow);
    assert.ok(after.drift > before.drift);
  }
  assert.equal(weatherProfile(shore).rain, 0);
  assert.ok(weatherProfile(shore).dawn > 0);
  assert.equal(weatherProfile(lost).dawn, 0);
  assert.equal(weatherProfile(lost).lantern, 0);
});

await test("weather transitions converge without overshoot or frame-rate dependent jumps", () => {
  const open = weatherProfile(find("board", 4));
  const storm = weatherProfile(find("board", 5));
  const once = approachWeather(open, storm, 1);
  let frames = open;
  for (let i = 0; i < 60; i++) frames = approachWeather(frames, storm, 1 / 60);
  for (const key of [
    "rain",
    "mist",
    "surge",
    "drift",
    "lantern",
    "shadow",
    "dawn",
  ] as const) {
    assert.ok(Math.abs(once[key] - frames[key]) < 1e-10);
    assert.ok(once[key] >= Math.min(open[key], storm[key]));
    assert.ok(once[key] <= Math.max(open[key], storm[key]));
  }
  assert.deepEqual(approachWeather(open, storm, 0), open);
});
