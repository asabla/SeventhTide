import assert from "node:assert/strict";
import test from "node:test";
import {
  encounterRequirements,
  moves,
  play,
  start,
  type Voyage,
} from "@seventh-tide/rules";
import { unmarked, marked } from "./fixtures/landfall-pursuit.ts";
import { fourCourses } from "./fixtures/course-reading.ts";
import { undertowHistory, undertowSeed } from "./fixtures/undertow.ts";

function requirement(state: Voyage, id: string) {
  const item = encounterRequirements(state).find((r) => r.id === id);
  assert.ok(item, id);
  return item;
}

await test("grip tracks both distinct public plays and closes the missed opportunity", () => {
  const s = ["spar", "swim-0"].reduce(play, start(96, 22));
  assert.equal(requirement(s, "pry").state, "pending");
  const line = play(s, "line-0");
  assert.equal(requirement(line, "pry").state, "pending");
  assert.match(
    requirement(line, "pry").detail,
    /Sounding line set.*Boathook needed/,
  );
  const ready = ["hook-1", "line-2"].reduce(play, line);
  assert.equal(requirement(ready, "pry").state, "ready");
  assert.ok(moves(ready).some(({ id }) => id === "pry"));
  const missed = play(s, "float-0");
  assert.equal(requirement(missed, "pry").state, "locked");
  const locked = ["hook-1", "lash-2"].reduce(play, missed);
  assert.equal(requirement(locked, "pry").state, "locked");
  assert.ok(!moves(locked).some(({ id }) => id === "pry"));
});

await test("the bell has to be played from the raft, and an unlocked echo remains public", () => {
  const s = ["locker", "swim-1"].reduce(play, start(456, 22));
  assert.equal(requirement(s, "decoy").state, "pending");
  assert.equal(requirement(play(s, "bell-0"), "decoy").state, "ready");
  const missed = ["mitts-0", "float-1", "lash-2"].reduce(play, s);
  assert.equal(requirement(missed, "decoy").state, "locked");
  assert.equal(requirement(missed, "decoy").route, true);
});

await test("marked channel, diverted creature and preparation match actual crossing options", () => {
  const current = fourCourses.history.reduce(play, start(fourCourses.seed, 31));
  for (const r of encounterRequirements(current).filter(({ route }) => route)) {
    assert.equal(
      r.state === "ready",
      moves(current).some(({ id }) => id === r.id),
    );
  }
  for (const f of [marked, unmarked]) {
    const s = [...f.history, ...f.plays].reduce(play, start(f.seed, 10));
    for (const r of encounterRequirements(s).filter(({ route }) => route)) {
      assert.equal(
        r.state === "ready",
        moves(s).some(({ id }) => id === r.id),
      );
    }
  }
  const locked = { ...current, channelMarked: false };
  delete locked.finalePrepared;
  assert.equal(requirement(locked, "finale").state, "locked");
  assert.equal(requirement(locked, "channel").state, "locked");
  assert.ok(
    !moves(locked).some(({ id }) => id === "finale" || id === "channel"),
  );
});

await test("the undertow's equipment check stays private until event choices exist", () => {
  const s = undertowHistory.reduce(play, start(undertowSeed, 18));
  const prior = undertowHistory
    .slice(0, -1)
    .reduce(play, start(undertowSeed, 18));
  const changed = structuredClone(prior);
  if (changed.deck && changed.swimmer !== null)
    changed.deck.hands[changed.swimmer] = [];
  assert.equal(requirement(prior, "cut-gear").state, "pending");
  assert.deepEqual(
    encounterRequirements(prior),
    encounterRequirements(changed),
  );
  assert.equal(requirement(s, "cut-gear").state, "ready");
  assert.ok(s.deck && s.swimmer !== null);
  s.deck.hands[s.swimmer] = s.deck.hands[s.swimmer]?.slice(0, 1) ?? [];
  assert.equal(requirement(s, "cut-gear").state, "locked");
  assert.ok(!moves(s).some(({ id }) => id === "cut-gear"));
});

await test("the bell-buoy clue is conditional but never removes the legal chain option", () => {
  const cards = ["locker", "swim-1"].reduce(play, start(256, 22));
  assert.equal(requirement(cards, "chain").state, "pending");
  const ready = ["mitts-0", "float-1", "lash-2"].reduce(play, cards);
  assert.equal(requirement(ready, "chain").state, "ready");
  const missed = ["lash-0", "float-1", "lash-2"].reduce(play, cards);
  assert.equal(requirement(missed, "chain").state, "locked");
  assert.equal(requirement(missed, "chain").route, false);
  assert.ok(moves(missed).some(({ id }) => id === "chain"));
});
