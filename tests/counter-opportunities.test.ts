import assert from "node:assert/strict";
import test from "node:test";
import {
  counterRulesVersion,
  encounterRequirements,
  moves,
  play,
  start,
  underRaft,
  secondWake,
  previewRoutes,
  type Voyage,
} from "@seventh-tide/rules";
import {
  courseReading,
  sharedShelter,
} from "../web/game/raft/course-reading.ts";
import { crewActionPlaces } from "../web/game/layout.ts";
import { projectGame, routeArt } from "../web/game/model.ts";

function view(state: Voyage) {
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
const gripHistory = [
  "spar course-wreck",
  "swim-0 patch-0 bell-1 lantern-2 hull",
  "swim-2 wrap-0-0 comb-1 hook-2 dive",
  "swim-0 mitts-0 feed-1-2 line-2-keep dive",
  "swim-1 feed-0-1 feed-1-0 craftnell-2 haul-locker rig-basket",
  "swim-0",
]
  .join(" ")
  .split(" ");

await test("manual rig and raft snatch block require separate committed turns and keep archived options", () => {
  const current = gripHistory.reduce(
    play,
    start(2654435761, counterRulesVersion),
  );
  const old = gripHistory.reduce(play, start(2654435761, 32));
  assert.equal(current.phase, "cards");
  assert.equal(underRaft(current)?.line, false);
  assert.equal(
    moves(old).some((m) => m.id === "sound-0"),
    false,
  );
  assert.ok(view(current).tools.some((t) => t.name === "Rig the line by hand"));
  const originalHand = current.deck?.hands[0];
  const rig = play(current, "sound-0");
  assert.equal(rig.guard, current.guard + 1);
  assert.equal(rig.crew[0]?.cold, (current.crew[0]?.cold ?? 0) + 1);
  assert.deepEqual(rig.deck?.hands[0], originalHand);
  assert.deepEqual(underRaft(rig), { line: true, hook: false });
  const tackle = play(rig, "block-1");
  assert.deepEqual(underRaft(tackle), { line: true, hook: true });
  assert.equal(
    encounterRequirements(tackle).find((r) => r.id === "pry")?.state,
    "ready",
  );
  const ready = play(tackle, "lull-2");
  assert.ok(previewRoutes(ready).some((r) => r.id === "pry"));
  assert.equal(
    routeArt("pry", "Something under the raft", ready.plays, ready.swimmer, 33),
    "under-raft.webp",
  );
  const pried = play(ready, "pry");
  assert.equal(pried.phase, "board");
  assert.equal(pried.creatureFollowing, false);
  const missed = play(ready, "dive");
  assert.equal(missed.creatureFollowing, true);
});
const wakeHistory = [
  "canvas",
  "course-wreck",
  "swim-0",
  "lantern-0",
  "lash-1",
  "lull-2",
  "dive",
  "swim-1",
];
await test("a manual raft knock uses a turn and cold, and does not claim hidden tools or persistent pursuit", () => {
  const old = wakeHistory.reduce(play, start(3668339987, 32));
  const current = wakeHistory.reduce(
    play,
    start(3668339987, counterRulesVersion),
  );
  assert.equal(secondWake(current), "following");
  assert.equal(
    moves(current).find((m) => m.id === "lash-0")?.name,
    "Lash and knock",
  );
  assert.ok(view(current).tools.some((t) => t.name === "Lash and knock"));
  const before = encounterRequirements(current);
  const other = structuredClone(current);
  assert.ok(other.deck);
  other.deck.hands[2] = [];
  assert.deepEqual(encounterRequirements(other), before);
  const knocked = play(current, "lash-0");
  assert.equal(knocked.crew[0]?.cold, (current.crew[0]?.cold ?? 0) + 2);
  assert.equal(knocked.hull, Math.min(5, current.hull + 1));
  assert.deepEqual(knocked.deck?.hands[0], current.deck?.hands[0]);
  assert.equal(secondWake(knocked), "drawn-off");
  assert.equal(
    routeArt("decoy", "The second wake", knocked.plays, knocked.swimmer, 33),
    "lash-the-timbers.webp",
  );
  assert.equal(secondWake(play(old, "lash-0")), "following");
  assert.equal(knocked.creatureFollowing, current.creatureFollowing);
});

await test("crew actions leave room for the heading and return control, including the rigging order", () => {
  for (let n = 1; n <= 5; n++) {
    const rows = crewActionPlaces(n);
    assert.equal(rows.length, n);
    for (const [i, row] of rows.entries()) {
      assert.ok(row.y - row.h / 2 > 96 && row.y + row.h / 2 <= 665);
      assert.equal(row.x, 720);
      for (const other of rows.slice(i + 1)) {
        assert.ok(
          Math.abs(other.x - row.x) > (row.w + other.w) / 2 ||
            Math.abs(other.y - row.y) > (row.h + other.h) / 2,
        );
      }
    }
  }
});

await test("the grip illustrates the actual hazard and separates shared protection from the individual losses", () => {
  const opening = start(2654435761, counterRulesVersion);
  const event = view(
    [...gripHistory, "sound-0", "block-1", "lull-2"].reduce(play, opening),
  );
  const pictures = event.routes.map((route) => courseReading(event, route).art);
  assert.deepEqual(pictures, [
    "watch-pry.webp",
    "watch-cut.webp",
    "watch-haul.webp",
  ]);
  const ordinary = view(gripHistory.slice(0, 6).reduce(play, opening));
  const hull = ordinary.routes.find((r) => r.id === "hull");
  assert.ok(hull);
  assert.notEqual(courseReading(ordinary, hull).art, "watch-cut.webp");
  const [first, second] = event.routes;
  assert.ok(first && second);
  const sheltered = {
    ...first,
    forecast: { ...first.forecast, raftCold: -1 as const },
  };
  const exposed = {
    ...second,
    forecast: { ...second.forecast, raftCold: 1 as const },
  };
  assert.match(sharedShelter([sheltered, sheltered]), /sheds/);
  assert.equal(sharedShelter([sheltered, exposed]), "");
  assert.equal(sharedShelter([sheltered]), "");
  const loss = {
    ...exposed,
    forecast: { ...exposed.forecast, hull: 0, cold: [2, 5, 3] },
  };
  const reading = courseReading(event, loss);
  assert.equal(reading.fatal, true);
  assert.match(reading.outcome, /Raft lost.*lost to cold/);
});
