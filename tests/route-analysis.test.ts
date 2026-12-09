import assert from "node:assert/strict";
import test from "node:test";
import { play, start } from "@seventh-tide/rules";
import {
  conditionDominates,
  conditionEquivalent,
} from "../verification/voyage/route-analysis.ts";

await test("matched route comparison distinguishes resource dominance from different future opportunities", () => {
  const state = start(0);
  const safer = structuredClone(state);
  safer.hull++;
  assert.equal(conditionDominates(safer, state), true);
  assert.equal(conditionDominates(state, safer), false);
  assert.equal(conditionEquivalent(state, structuredClone(state)), true);
  const swimmer = safer.crew[0];
  assert.ok(swimmer);
  swimmer.cold++;
  assert.equal(conditionDominates(safer, state), false);
  assert.equal(conditionDominates(state, safer), false);
  const prepared = { ...state, finalePrepared: true as const };
  assert.equal(conditionEquivalent(prepared, state), false);
  assert.equal(
    conditionDominates({ ...prepared, hull: state.hull + 1 }, state),
    false,
  );
  assert.equal(
    conditionEquivalent({ ...state, channelMarked: true }, state),
    false,
  );
  assert.equal(
    conditionEquivalent({ ...state, creatureFollowing: true }, state),
    false,
  );
});

await test("the shoal's actual route alternatives are a trade-off, not resource dominance", () => {
  const s = "canvas course-refuge swim-0 float-0 lash-1 craftnell-2"
    .split(" ")
    .reduce(play, start(0, 34));
  const lee = play(s, "hull"),
    wade = play(s, "dive");
  assert.equal(lee.phase, "board");
  assert.equal(wade.phase, "board");
  assert.equal(conditionDominates(lee, wade), false);
  assert.equal(conditionDominates(wade, lee), false);
  assert.equal(conditionEquivalent(lee, wade), false);
});
