import assert from "node:assert/strict";
import test from "node:test";
import { rulesVersion } from "@seventh-tide/rules";
import { parseSavedRun } from "../web/saved-run.ts";

await test("version-one saves retain their seed and ordered actions", () => {
  const run = { seed: 0xffffffff, history: ["spar", "swim-2"] };
  assert.deepEqual(parseSavedRun(JSON.stringify(run)), run);
});

await test("invalid save data is rejected before replay", () => {
  for (const value of [
    null,
    {},
    { seed: 111, rulesVersion: 99, history: [] },
    { seed: -1, history: [] },
    { seed: 1.5, history: [] },
    { seed: 0x100000000, history: [] },
    { seed: 1, history: [7] },
    { seed: 1, history: "spar" },
    {
      seed: 1,
      history: [],
      rulesVersion: 20,
      roster: ["ruth", "bram", "nell"],
    },
    { seed: 1, history: [], rulesVersion, roster: ["ada", "ada", "nell"] },
    { seed: 1, history: [], rulesVersion: 19, roster: ["ada", "bram", "nell"] },
  ]) {
    assert.throws(
      () => parseSavedRun(JSON.stringify(value)),
      /Invalid saved voyage/,
    );
  }
});

await test("new saves retain their rules version for deck replay", () => {
  for (const version of [
    2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
  ]) {
    const run = {
      seed: 111,
      rulesVersion: version,
      history: ["canvas", "swim-1"],
    };
    assert.deepEqual(parseSavedRun(JSON.stringify(run)), run);
  }
});

await test("a solo save retains its selected sailors and their seat order", () => {
  const run = {
    seed: 111,
    rulesVersion,
    history: ["canvas", "swim-1"],
    roster: ["tomas", "ewan", "farah"],
  };
  assert.deepEqual(parseSavedRun(JSON.stringify(run)), run);
});
