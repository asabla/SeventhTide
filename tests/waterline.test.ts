import test from "node:test";
import assert from "node:assert/strict";
import { play } from "@seventh-tide/rules";
import { playWithBots } from "@seventh-tide/rules/crew";
import { watch, read, forecast, losses } from "../web/game/waterline/watch.ts";

await test("waterline practice predicts the cost before bots play and each outcome after", () => {
  const start = watch(),
    v = read(start);
  assert.deepEqual(
    v.crew.map((p) => p.name),
    ["Mara", "Ivo", "Nell"],
  );
  assert.equal(v.swimmer, 1);
  assert.equal(v.tide, 6);
  assert.deepEqual(v.moves.map((m) => m.id).toSorted(), [
    "feed-0-0",
    "feed-0-1",
    "feed-0-2",
    "lash-0",
    "line-0",
    "line-0-keep",
    "net-0",
  ]);
  for (const m of v.moves) {
    const first = read(play(start, m.id));
    assert.deepEqual(
      forecast(v, m.id),
      {
        hull: first.hull,
        cold: first.crew.map((p) => p.cold),
        food: first.crew[0]?.ration,
      },
      m.id,
    );
    const { state } = playWithBots(start, m.id, 1);
    const helm = read(state);
    assert.equal(helm.mode, "event");
    assert.equal(helm.courseSeat, 0);
    assert.ok(helm.routes.length);
    for (const r of helm.routes) {
      const result = read(play(state, r.id));
      assert.equal(result.hull, r.forecast.hull);
      assert.deepEqual(
        result.crew.map((p) => p.cold),
        r.forecast.cold,
      );
      assert.equal(
        result.mode,
        losses(helm, r.forecast.cold) ? "lost" : "board",
      );
    }
  }
});
