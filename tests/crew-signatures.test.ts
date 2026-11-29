import assert from "node:assert/strict";
import test from "node:test";
import {
  crewMember,
  moves,
  play,
  previewRoutes,
  start,
  swimmerExposure,
} from "@seventh-tide/rules";
import { seatMoves } from "@seventh-tide/rules/crew";
import { undertowSeed } from "./fixtures/undertow.ts";

const signatures = ["rig-0", "seam-1", "lull-2"];
const offered = (state: ReturnType<typeof start>) =>
  moves(state)
    .map(({ id }) => id)
    .filter((id) => signatures.includes(id));

await test("only the assigned sailor can spend a signature, during their normal turn", () => {
  const board = play(start(undertowSeed, 19), "spar");
  const water = play(board, "swim-0");
  assert.deepEqual(offered(water), signatures);
  assert.deepEqual(offered({ ...water, hull: 5 }), ["rig-0", "lull-2"]);
  assert.deepEqual(offered(play(board, "swim-1")), ["lull-2"]);
  assert.deepEqual(offered(play(board, "swim-2")), ["seam-1"]);
  assert.deepEqual(offered(board), []);
  assert.equal(
    seatMoves(water, 0, 3).some(({ id }) => id === "seam-1"),
    false,
  );

  const rigged = play(water, "rig-0");
  assert.equal(rigged.guard, water.guard + 2);
  assert.equal(crewMember(rigged, 0).cold, crewMember(water, 0).cold + 1);
  const repaired = play(rigged, "seam-1");
  assert.equal(repaired.hull, water.hull + 1);
  assert.deepEqual(repaired.crew, rigged.crew);
  const ready = play(repaired, "lull-2");
  assert.deepEqual(ready.acted, [0, 1, 2]);
  assert.deepEqual(ready.signaturesUsed, [0, 1, 2]);
  assert.deepEqual(ready.deck, water.deck);
  assert.equal(ready.phase, "event");
  assert.equal(ready.plays.at(-1)?.swimmerSheltered, true);
  assert.deepEqual(offered(ready), []);

  const following = play(ready, "keep-gear");
  assert.equal(following.phase, "board");
  assert.equal(following.tide, 2);
  assert.equal(swimmerExposure(following), 2);
  const next = play(following, "swim-0");
  assert.deepEqual(offered(next), []);
  assert.equal(swimmerExposure(next), 2);
  for (const id of signatures)
    assert.throws(() => play(next, id), /unavailable/);
  assert.deepEqual(
    ["spar", "swim-0", ...signatures, "keep-gear", "swim-0"].reduce(
      play,
      start(undertowSeed, 19),
    ),
    next,
  );
  assert.deepEqual(
    offered(["spar", "swim-0"].reduce(play, start(undertowSeed, 18))),
    [],
  );
});

await test("Nell reduces exposure even at zero cold, and the echo can remove the rest", () => {
  const before = ["locker", "swim-1", "bell-0", "float-1"].reduce(
    play,
    start(456, 19),
  );
  assert.equal(crewMember(before, 1).cold, 0);
  const sheltered = play(before, "lull-2");
  const plain = play(before, "lash-2");
  for (const { id, forecast } of previewRoutes(sheltered)) {
    const result = play(sheltered, id);
    const other = play(plain, id);
    assert.equal(forecast.cold[1], crewMember(result, 1).cold);
    assert.equal(crewMember(result, 1).cold, crewMember(other, 1).cold - 1);
    assert.equal(result.tideResult?.swimmerSheltered, true);
    assert.equal(crewMember(result, 1).food, crewMember(other, 1).food);
  }
  assert.equal(play(sheltered, "decoy").tideResult?.exposure[1], 0);
});
