import assert from "node:assert/strict";
import test from "node:test";
import {
  characterIdAt,
  crewMember,
  isCrewRoster,
  rulesVersion,
  signatureCharacter,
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

await test("signature actions follow the sailor across seats", () => {
  const roster = ["signe", "ada", "bram"] as const;
  const board = play(start(undertowSeed, rulesVersion, roster), "spar");
  const water = play(board, "swim-2");
  assert.deepEqual(
    water.crew.map(({ name }) => name),
    ["Signe", "Ada", "Bram"],
  );
  assert.equal(signatureCharacter("plank-2"), "bram");
  assert.equal(signatureCharacter("lash-1"), undefined);
  assert.equal(characterIdAt(water.roster, 2), "bram");
  assert.throws(() => characterIdAt(roster, 3), /Unknown crew seat/);

  const braced = play(water, "double-1");
  assert.equal(braced.guard, 3);
  assert.equal(crewMember(braced, 1).cold, crewMember(water, 1).cold + 1);
  const warmed = play(braced, "pour-0");
  assert.deepEqual(
    warmed.crew.map(({ cold }) => cold),
    [
      Math.max(0, crewMember(water, 0).cold - 1),
      crewMember(water, 1).cold,
      crewMember(water, 2).cold,
    ],
  );
  const repaired = play(warmed, "plank-2");
  assert.equal(repaired.hull, 5);
  assert.equal(crewMember(repaired, 2).cold, crewMember(water, 2).cold + 1);
  assert.equal(repaired.phase, "event");
  assert.deepEqual(repaired.deck, water.deck);
  assert.deepEqual(repaired.signaturesUsed, [1, 0, 2]);
  assert.throws(() => play({ ...water, hull: 5 }, "plank-2"), /unavailable/);
  assert.throws(() => play(play(board, "swim-0"), "pour-0"), /unavailable/);

  const shuffled = play(
    play(start(undertowSeed, rulesVersion, ["ivo", "nell", "mara"]), "spar"),
    "swim-2",
  );
  assert.deepEqual(
    moves(shuffled)
      .filter(({ id }) => signatureCharacter(id))
      .map(({ id }) => id),
    ["seam-0", "lull-1", "rig-2"],
  );
});

await test("a voyage rejects duplicate and unknown sailors and keeps archived crews", () => {
  assert.equal(isCrewRoster(["ada", "ada", "nell"]), false);
  assert.equal(isCrewRoster(["ada", "bram", "toString"]), false);
  assert.equal(isCrewRoster(["ada", "bram"]), false);
  assert.equal(isCrewRoster(["ada", "bram", undefined]), false);
  assert.equal(isCrewRoster("mara,ivo,nell"), false);
  assert.throws(
    () => start(0, rulesVersion, ["ada", "ada", "nell"]),
    /Invalid voyage crew/,
  );
  assert.throws(
    () => start(0, 19, ["ada", "bram", "signe"]),
    /Invalid voyage crew/,
  );
  assert.equal(start(undertowSeed, 19).roster, undefined);
});

await test("Ruth can supply Tomas before he takes the strain, and Yara warms the swimmer", () => {
  const roster = ["ruth", "yara", "tomas"] as const;
  assert.throws(() => start(undertowSeed, 20, roster), /Invalid voyage crew/);
  const opening = ["spar", "swim-2"];
  const initial = start(undertowSeed, rulesVersion, roster);
  const before = opening.reduce(play, initial);
  assert.throws(() => play(before, "strain-2"), /unavailable/);

  const supplied = play(before, "stores-0");
  assert.equal(crewMember(supplied, 2).food, 1);
  assert.equal(crewMember(supplied, 0).cold, 0);
  assert.deepEqual(supplied.deck, before.deck);
  assert.equal(crewMember(supplied, 2).cold, 1);

  const sheltered = play(supplied, "oilskin-1");
  assert.equal(crewMember(sheltered, 2).cold, 0);
  assert.equal(crewMember(sheltered, 1).cold, 2);
  assert.equal(swimmerExposure(sheltered), 2);

  const after = play(sheltered, "strain-2");
  assert.equal(after.guard, 3);
  assert.equal(crewMember(after, 2).food, 0);
  assert.deepEqual(after.signaturesUsed, [0, 1, 2]);
  assert.deepEqual(after.deck, before.deck);
  assert.equal(after.phase, "event");
  assert.deepEqual(
    [...opening, "stores-0", "oilskin-1", "strain-2"].reduce(play, initial),
    after,
  );
});

await test("Leif and Ewan pay different costs to repair a damaged hull", () => {
  const roster = ["leif", "ewan", "tomas"] as const;
  const before = ["locker", "swim-2"].reduce(
    play,
    start(456, rulesVersion, roster),
  );
  assert.throws(() => play({ ...before, hull: 5 }, "stave-0"), /unavailable/);
  assert.throws(() => play(before, "reset-1"), /unavailable/);
  const raised = play(before, "stave-0");
  assert.equal(raised.guard, 1);
  assert.equal(raised.hull, 4);
  assert.equal(crewMember(raised, 0).food, 0);
  assert.throws(() => play(raised, "reset-1"), /unavailable/);

  const braced = play(raised, "strain-2");
  const repaired = play(braced, "reset-1");
  assert.equal(repaired.hull, 5);
  assert.equal(repaired.guard, 2);
  assert.equal(repaired.phase, "event");
  assert.deepEqual(repaired.deck, before.deck);
});

await test("Farah warms the whole crew while preserving the last hull", () => {
  const water = ["spar", "swim-1"].reduce(
    play,
    start(undertowSeed, rulesVersion, ["ruth", "farah", "ewan"]),
  );
  assert.throws(() => play({ ...water, hull: 1 }, "jettison-1"), /unavailable/);
  const before = { ...water, hull: 2 };
  const after = play(before, "jettison-1");
  assert.equal(after.hull, 1);
  assert.deepEqual(
    after.crew.map(({ cold }) => cold),
    [0, 0, 0],
  );
  assert.deepEqual(after.plays.at(-1)?.changes, [
    { sailor: null, resource: "hull", amount: -1 },
    { sailor: 0, resource: "cold", amount: -1 },
    { sailor: 1, resource: "cold", amount: -1 },
    { sailor: 2, resource: "cold", amount: -1 },
  ]);
});
