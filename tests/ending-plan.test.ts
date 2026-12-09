import assert from "node:assert/strict";
import test from "node:test";
import { existsSync } from "node:fs";
import { play, start, type Voyage } from "@seventh-tide/rules";
import { currentTerminalReplays } from "./fixtures/outcomes-v34.ts";
import {
  endingPlan,
  newEnding,
  reportEnding,
} from "../web/game/ending-plan.ts";
import { projectGame } from "../web/game/model.ts";
import { voyageCues } from "../web/game/audio-plan.ts";
import { reportTitle } from "../web/game/journal.ts";

const project = (state: Voyage) =>
  projectGame({
    state,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });

await test("five aftermath scenes reflect the actual terminal conditions, not the previous encounter", () => {
  const covered = new Set<string>(),
    assets = new Set<string>(),
    cues = new Set<string>();
  for (const f of Object.values(currentTerminalReplays)) {
    const prior = f.history
      .slice(0, -1)
      .reduce(play, start(f.seed, f.rulesVersion));
    const route = f.history.at(-1);
    assert.ok(route);
    const before = project(prior),
      after = project(play(prior, route));
    assert.ok(after.report);
    const plan = endingPlan(
      after.mode === "won",
      after.hull,
      after.crew.map((p) => p.cold),
    );
    assert.equal(after.art, plan.art);
    assert.equal(reportTitle(after.report), plan.title);
    assert.equal(reportEnding(after.report).art, plan.art);
    assert.ok(
      existsSync(new URL("../web/assets/" + plan.art, import.meta.url)),
    );
    assert.ok(plan.duration <= 1200);
    assert.equal(newEnding(before, after), true);
    assert.equal(newEnding(undefined, after), false);
    assert.equal(newEnding(after, after), false);
    assert.equal(newEnding({ ...before, mode: "join" }, after), false);
    const coda = voyageCues(before, after).filter((c) => c.cue === plan.cue);
    assert.equal(coda.length, 1);
    assert.equal(coda[0]?.delay, 0.72);
    assert.deepEqual(voyageCues(after, after), []);
    assert.deepEqual(voyageCues(undefined, after), []);
    covered.add(plan.kind);
    assets.add(plan.art);
    cues.add(plan.cue);
  }
  assert.deepEqual([...covered].toSorted(), [
    "cold",
    "combined",
    "hull",
    "narrow",
    "rescue",
  ]);
  assert.equal(assets.size, 5);
  assert.equal(cues.size, 5);
});
