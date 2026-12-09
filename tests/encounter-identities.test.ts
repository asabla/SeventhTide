import assert from "node:assert/strict";
import test from "node:test";
import {
  play,
  start,
  moves,
  previewRoutes,
  encounterIdentityVersion,
  encounterRequirements,
  currentEvent,
  type Voyage,
} from "@seventh-tide/rules";
import { courseReadings } from "../web/course-reading.ts";
import { projectGame } from "../web/game/model.ts";

const shoal = "canvas course-refuge swim-0 float-0 lash-1 craftnell-2".split(
  " ",
);
const wreck = [
  "spar course-wreck",
  "swim-0 hook-0 cask-1 line-2 hull",
  "swim-1 feed-0-0 block-1 lull-2 dive",
  "swim-0 rig-0 glass-1 lash-2",
]
  .join(" ")
  .split(" ");
const station = [
  "canvas course-refuge",
  "swim-0 hook-0 line-1 line-2 dive",
  "swim-0 anchor-0 patch-1 lull-2 dive",
  "swim-2 lantern-0 hook-1 iron-2 haul-locker rig-basket",
  "swim-0 craftmara-0 block-1 net-2 keep-gear",
  "swim-1 bell-0 float-1 feed-2-0 dive",
  "swim-2",
]
  .join(" ")
  .split(" ");

function view(s: Voyage) {
  return projectGame({
    state: s,
    setup: false,
    online: false,
    busy: false,
    resume: false,
    error: "",
    notice: "",
  });
}
await test("the shoal offers different warmth and spends all brace on the wading line", () => {
  const before = shoal.reduce(play, start(0, 33));
  const now = shoal.reduce(play, start(0, encounterIdentityVersion));
  const old = previewRoutes(before).find((r) => r.id === "dive");
  const wade = previewRoutes(now).find((r) => r.id === "dive");
  const lee = previewRoutes(now).find((r) => r.id === "hull");
  assert.ok(old && wade && lee);
  assert.equal(wade.name, "Wade through the shallows");
  assert.equal(wade.breakdown.water.relief, 1);
  assert.equal(wade.breakdown.water.route, 0);
  assert.equal(wade.breakdown.braceSpent, now.guard);
  assert.equal(wade.forecast.ration, 0);
  assert.equal(lee.forecast.raftCold, -1);
  assert.equal(wade.forecast.raftCold, 0);
  assert.equal(old.breakdown.braceSpent, 0);
  assert.ok(
    (wade.forecast.cold[now.swimmer ?? 0] ?? 9) <
      (lee.forecast.cold[now.swimmer ?? 0] ?? 0),
  );
  assert.equal(play(now, "dive").watchReceipt?.breakdown.braceSpent, now.guard);
});
await test("the wreck field catches a ration only when the chosen hull course has one spare brace", () => {
  const now = wreck.reduce(play, start(2027808452, encounterIdentityVersion));
  const old = wreck.reduce(play, start(2027808452, 33));
  assert.ok(now.guard > currentEvent(now)[3]);
  const caught = previewRoutes(now).find((r) => r.id === "hull");
  assert.ok(caught);
  assert.equal(caught.name, "Catch the floating hatch");
  assert.equal(caught.breakdown.supply.found, 1);
  assert.equal(play(now, "hull").tideResult?.ration, 1);
  assert.equal(play(old, "hull").tideResult?.ration, 0);
  const equal = { ...now, guard: currentEvent(now)[3] };
  assert.equal(play(equal, "hull").tideResult?.ration, 0);
});
await test("a manual station signal is a public preparation that marks only a surviving pier course", () => {
  const now = station.reduce(play, start(0, encounterIdentityVersion));
  const old = station.reduce(play, start(0, 33));
  assert.ok(moves(now).some((m) => m.id === "signal-0"));
  assert.ok(!moves(old).some((m) => m.id.startsWith("signal-")));
  assert.ok(!moves(now).some((m) => m.id === "signal-2"));
  assert.ok(view(now).tools.some((t) => t.name === "Raise the pier signal"));
  const signal = play(now, "signal-0");
  assert.deepEqual(signal.deck, now.deck);
  assert.equal(signal.crew[0]?.cold, (now.crew[0]?.cold ?? 0) + 1);
  assert.equal(signal.channelMarked, false);
  const requirement = encounterRequirements(signal).find(
    (r) => r.id === "station-signal",
  );
  assert.equal(requirement?.state, "ready");
  assert.equal(requirement?.timing, "Commit hull course");
  assert.ok(!moves(signal).some((m) => m.id.startsWith("signal-")));
  const ready = ["seam-1", "mitts-2"].reduce(play, signal);
  const pier = previewRoutes(ready).find((r) => r.id === "hull");
  assert.ok(pier?.forecast.channelMarked);
  assert.equal(pier.breakdown.channelMarked, true);
  assert.ok(
    courseReadings(pier.breakdown).some(
      (r) => r.text === "Safe channel marked",
    ),
  );
  assert.ok(
    courseReadings(pier.breakdown, false, false).some(
      (r) => r.text === "Mark safe channel",
    ),
  );
  assert.equal(play(ready, "hull").channelMarked, true);
  assert.equal(play(ready, "dive").channelMarked, false);
  assert.equal(play({ ...ready, hull: 0 }, "hull").channelMarked, false);
});
