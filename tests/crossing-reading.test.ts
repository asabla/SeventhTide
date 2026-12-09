import assert from "node:assert/strict";
import test from "node:test";
import {
  encounterRequirements,
  moves,
  play,
  start,
  previewRoutes,
  type CourseId,
  type Voyage,
} from "@seventh-tide/rules";
import {
  crossingPaymentPreview,
  crossingReadings,
} from "../web/crossing-reading.ts";
import { settlementReplays } from "./fixtures/settlement.ts";

function crossing(course: CourseId) {
  const replay = settlementReplays[`win-${course}-prepared`];
  return replay.history
    .slice(0, -1)
    .reduce(play, start(replay.seed, replay.rulesVersion));
}

function reading(state: Voyage, id = "finale") {
  const r = crossingReadings(state, encounterRequirements(state)).find(
    (candidate) => candidate.id === id,
  );
  assert.ok(r);
  return r;
}

await test("prepared crossings explain the actual requirement, never grant a course", () => {
  for (const course of [
    "course-wreck",
    "course-refuge",
    "course-open",
  ] as const) {
    const s = crossing(course);
    assert.equal(s.tide, 8);
    assert.equal(s.phase, "event");
    assert.equal(reading(s).status, "AVAILABLE");
    assert.ok(moves(s).some((m) => m.id === "finale"));
    const after = play(s, "finale");
    assert.equal(after.phase, "won");
    const unprepared = structuredClone(s);
    delete unprepared.finalePrepared;
    assert.equal(reading(unprepared).status, "APPROACH MISSED");
    assert.ok(!moves(unprepared).some((m) => m.id === "finale"));
    // The route remains an actual choice even at critical hull. Availability is not survival.
    if (course === "course-wreck") {
      s.hull = 1;
      assert.equal(reading(s).state, "ready");
      assert.equal(
        previewRoutes(s).find((r) => r.id === "finale")?.forecast.outcome,
        "lost",
      );
    }
  }
});

await test("held ration must belong to the assigned swimmer, not the crew", () => {
  const s = crossing("course-refuge");
  const swimmer = s.swimmer;
  assert.notEqual(swimmer, null);
  assert.ok(swimmer !== null);
  s.crew.forEach((p, i) => (p.food = i === swimmer ? 0 : 3));
  const locked = reading(s);
  assert.equal(locked.status, "NEED 1 RATION");
  assert.equal(locked.state, "locked");
  assert.match(locked.detail, /0\/1 held ration/);
  assert.ok(!moves(s).some((m) => m.id === "finale"));
  s.phase = "cards";
  s.acted = [];
  assert.equal(reading(s).state, "pending");
  const projected = crossingPaymentPreview(s, [
    { resource: "ration", sailor: swimmer, amount: 1 },
  ]);
  assert.match(projected?.text ?? "", /1\/1 held ration · payment met/);
  assert.equal(reading(s).state, "pending");
  assert.equal(
    crossingPaymentPreview(s, [
      { resource: "ration", sailor: (swimmer + 1) % 3, amount: 1 },
    ]),
    undefined,
  );
  const sailor = s.crew[swimmer];
  assert.ok(sailor);
  sailor.food = 1;
  assert.match(
    crossingPaymentPreview(s, [
      { resource: "ration", sailor: swimmer, amount: -1 },
    ])?.text ?? "",
    /0\/1 held ration · need 1/,
  );
  s.phase = "board";
  s.swimmer = null;
  assert.equal(reading(s).status, "ASSIGN SWIMMER");
  assert.match(reading(s).detail, /Swimmer needs 1 held ration/);
});

await test("brace is earned in the crossing, not carried from the breakers", () => {
  const s = crossing("course-open");
  for (const brace of [0, 1, 2, 3]) {
    s.guard = brace;
    assert.equal(reading(s).detail, `Brace ${brace}/2`);
    assert.equal(reading(s).state, brace >= 2 ? "ready" : "locked");
    assert.equal(
      reading(s).status,
      brace >= 2 ? "AVAILABLE" : `NEED ${2 - brace} BRACE`,
    );
    assert.equal(
      moves(s).some((m) => m.id === "finale"),
      brace >= 2,
    );
  }
  s.phase = "cards";
  s.guard = 1;
  s.acted = [];
  assert.equal(reading(s).state, "pending");
  assert.deepEqual(
    crossingPaymentPreview(s, [{ resource: "brace", sailor: null, amount: 1 }]),
    { text: "Brace 2/2 · payment met", met: true },
  );
  assert.equal(s.guard, 1);
  s.phase = "board";
  s.swimmer = null;
  s.guard = 4;
  assert.equal(reading(s).detail, "Brace 0/2");
  assert.equal(reading(s).status, "NEED 2 BRACE");
});

await test("channel and creature crossing use independent public requirements", () => {
  const s = crossing("course-open");
  const readings = crossingReadings(s, encounterRequirements(s));
  assert.equal(readings.length, 3);
  for (const r of readings)
    assert.equal(
      r.state === "ready",
      moves(s).some((m) => m.id === r.id),
    );
  assert.equal(reading(s, "channel").marker, "anchor");
  assert.equal(reading(s, "echo-crossing").marker, "water");
  assert.equal(reading(s, "finale").marker, "brace");
  s.channelMarked = false;
  s.creatureFollowing = true;
  s.plays = [];
  const channel = reading(s, "channel");
  const echo = reading(s, "echo-crossing");
  assert.equal(channel.status, "EARLIER MARK MISSED");
  assert.equal(echo.status, "RAFT COUNTER MISSED");
  assert.match(echo.detail, /Wreck bell from the raft/);
  s.phase = "cards";
  s.acted = [];
  assert.equal(reading(s, "echo-crossing").status, "COUNTER THIS WATCH");
  assert.equal(reading(s, "channel").state, "locked");
  assert.equal(reading(s).state, "ready");
  const privateChanged = structuredClone(s);
  if (privateChanged.deck) privateChanged.deck.hands = [[], [], []];
  assert.deepEqual(
    crossingReadings(privateChanged, encounterRequirements(privateChanged)),
    crossingReadings(s, encounterRequirements(s)),
  );
  assert.deepEqual(
    crossingReadings({ ...s, tide: 7 }, encounterRequirements(s)),
    [],
  );
});
