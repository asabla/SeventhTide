import assert from "node:assert/strict";
import test from "node:test";
import {
  currentEvent,
  moves,
  play,
  previewRoutes,
  seaPursuit,
  reefPursuit,
  start,
} from "@seventh-tide/rules";

const seed = 1126909542;
const opening = [
  "locker",
  "swim-0 lash-2 cask-1 feed-0-1 hull",
  "swim-1 hook-0 feed-2-0 feed-1-2 dive",
  "swim-2 lash-0 feed-1-1 float-2 haul-locker stow-net",
];
const exposed = "swim-2 feed-2-2 feed-0-2 patch-1 dive";
const bell = "swim-1 feed-1-2 bell-2 lash-0 hull";
const last = "swim-0 feed-2-1 mitts-0 feed-1-2 cut-gear sever-wrap";
function replay(groups: string[], version = 22) {
  return groups.join(" ").split(" ").reduce(play, start(seed, version));
}

await test("the creature follows a failed grip and closes after an unbraced tide", () => {
  assert.equal(seaPursuit(replay(opening.slice(0, 2))), "following");
  assert.equal(seaPursuit(replay(opening.slice(0, 3))), "following");
  const closing = replay(opening);
  assert.equal(seaPursuit(closing), "closing");
  assert.match(currentEvent(closing)[1], /creature closes in/);
  const ready = replay([...opening, exposed.replace(/ dive$/, "")]);
  const forecast = previewRoutes(ready).find(({ id }) => id === "dive");
  const next = play(ready, "dive");
  assert.equal(next.tideResult?.pursuitCold, 1);
  assert.deepEqual(
    next.crew.map((sailor) => sailor.cold),
    forecast?.forecast.cold,
  );
  assert.equal(seaPursuit(next), "closing");
});

await test("one brace keeps the creature back and a raft bell ends pursuit", () => {
  const braced = replay([...opening, "swim-2 mitts-0 feed-2-2 patch-1"]);
  assert.equal(braced.guard, 1);
  const next = play(braced, "hull");
  assert.equal(next.tideResult?.pursuitCold, undefined);
  assert.equal(seaPursuit(next), "following");

  const ringing = replay([...opening, exposed, "swim-1 feed-1-2"]);
  assert.match(
    moves(ringing).find(({ id }) => id === "bell-2")?.detail ?? "",
    /Draw the creature away/,
  );
  const drawn = play(ringing, "bell-2");
  assert.equal(drawn.guard, ringing.guard);
  assert.equal(seaPursuit(drawn), "drawn-off");
  assert.equal(drawn.plays.at(-1)?.luredCreature, true);
  const after = ["lash-0", "hull"].reduce(play, drawn);
  assert.equal(after.creatureFollowing, false);
  assert.equal(seaPursuit(after), undefined);
  assert.equal(after.tideResult?.pursuitCold, undefined);
});

await test("an underwater bell cannot divert pursuit, and the undertow sacrifice can", () => {
  const ready = replay([...opening, exposed, "swim-2 bell-2"]);
  assert.equal(seaPursuit(ready), "closing");
  assert.equal(ready.plays.at(-1)?.luredCreature, undefined);
  // Isolate each route at the same reachable undertow boundary.
  const undertow = replay([
    ...opening,
    exposed,
    bell,
    last.replace(/ cut-gear sever-wrap$/, ""),
  ]);
  undertow.creatureFollowing = true;
  undertow.creatureClosing = true;
  undertow.guard = 0;
  const cut = play(undertow, "cut-gear");
  assert.equal(cut.tideResult?.pursuitCold, undefined);
  assert.equal(cut.creatureFollowing, false);
  assert.equal(cut.phase, "recover");
  assert.equal(play(cut, "sever-wrap").deck?.hands[0]?.length, 1);
  const hold = play(undertow, "keep-gear");
  assert.equal(hold.tideResult?.pursuitCold, 1);
  assert.equal(hold.creatureFollowing, true);
});

await test("version 21 retains its recorded landfall, crew condition and equipment", () => {
  const archived = replay([...opening, exposed, bell, last], 21);
  assert.equal(archived.phase, "board");
  assert.equal(archived.tide, 7);
  assert.equal(archived.hull, 5);
  assert.deepEqual(archived.crew, [
    { name: "Mara", cold: 4, food: 2 },
    { name: "Ivo", cold: 0, food: 0 },
    { name: "Nell", cold: 0, food: 0 },
  ]);
  assert.deepEqual(archived.deck?.hands, [
    ["line"],
    ["tin", "block"],
    ["hook", "iron"],
  ]);
  assert.equal(reefPursuit(archived), "following");
  assert.equal(seaPursuit(archived), undefined);
});
