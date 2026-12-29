import assert from "node:assert/strict";
import test from "node:test";
import {
  challengeSeed,
  rulesVersion,
  start,
  play,
  type CrewRoster,
} from "@seventh-tide/rules";
import { animationPrior } from "../web/game/motion-plan.ts";
import { projectGame } from "../web/game/model.ts";
import { VoyageSession } from "../web/game/session.ts";
import {
  parseSavedRun,
  repeatSavedRun,
  type SavedRun,
} from "../web/saved-run.ts";
import { charterReplays } from "./fixtures/charters.ts";

await test("same and fresh deals preserve separate identities and original resources", () => {
  const roster: CrewRoster = ["mara", "ivo", "nell"];
  const seed = challengeSeed("ironbound", 30);
  assert.ok(seed !== undefined);
  const run: SavedRun = {
    seed,
    rulesVersion: 30,
    roster,
    challengeId: "ironbound",
    history: ["spar", "course-wreck"],
    runId: crypto.randomUUID(),
  };
  const original = structuredClone(run);
  const retry = repeatSavedRun(run, "retry");
  assert.deepEqual(run, original);
  assert.deepEqual(retry, {
    ...run,
    begun: true,
    history: [],
    runId: retry.runId,
  });
  assert.notEqual(retry.runId, run.runId);
  assert.deepEqual(parseSavedRun(JSON.stringify(retry)), retry);
  const fresh = repeatSavedRun(run, "fresh");
  assert.equal(fresh.rulesVersion, rulesVersion);
  assert.equal(fresh.challengeId, undefined);
  assert.notEqual(fresh.seed, run.seed);
  assert.notEqual(fresh.runId, retry.runId);
  assert.deepEqual(fresh.roster, run.roster);
  assert.deepEqual(fresh.history, []);
});

await test("early charter loss retries exactly and a fresh deal explicitly drops the charter", (t) => {
  const fixture = charterReplays["last-current-lost"];
  const run = { ...fixture, runId: crypto.randomUUID() };
  const storage = new Map([
    ["seventh-tide-v1", JSON.stringify(run)],
    ["unrelated-save", "unchanged"],
  ]);
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
  });
  Object.defineProperty(globalThis, "location", {
    configurable: true,
    value: { search: "" },
  });
  t.after(() => {
    Reflect.deleteProperty(globalThis, "localStorage");
    Reflect.deleteProperty(globalThis, "location");
  });
  const session = new VoyageSession();
  assert.equal(session.state.phase, "lost");
  assert.equal(session.journal.length, 1);
  const view = () =>
    projectGame({
      state: session.state,
      practiceActive: false,
      setup: session.setup,
      online: false,
      resume: false,
      busy: false,
      error: "",
      notice: "",
    });
  const ended = view();
  session.retryDeal();
  assert.equal(animationPrior(ended, view()), undefined);
  assert.equal(session.challengeId, fixture.challengeId);
  assert.deepEqual(session.state, start(run.seed, run.rulesVersion));
  const retried = parseSavedRun(storage.get("seventh-tide-v1") ?? "");
  assert.notEqual(retried.runId, run.runId);
  assert.equal(retried.seed, fixture.seed);
  assert.equal(session.journal.length, 1);
  assert.equal(new VoyageSession().setup, false);
  // An active voyage cannot be reset via an ending control.
  session.retryDeal("fresh");
  assert.deepEqual(
    parseSavedRun(storage.get("seventh-tide-v1") ?? ""),
    retried,
  );
  storage.set("seventh-tide-v1", JSON.stringify(run));
  const second = new VoyageSession();
  second.retryDeal("fresh");
  const fresh = parseSavedRun(storage.get("seventh-tide-v1") ?? "");
  assert.equal(second.challengeId, undefined);
  assert.notEqual(fresh.seed, run.seed);
  assert.deepEqual(second.state, start(fresh.seed, rulesVersion, fresh.roster));
  assert.equal(second.journal.length, 1);
  assert.equal(storage.get("unrelated-save"), "unchanged");
  assert.equal(
    run.history.reduce(play, start(run.seed, run.rulesVersion)).phase,
    "lost",
  );
});

await test("ending an unfinished solo voyage returns to setup across reloads without scoring a loss", (t) => {
  const prior: SavedRun = {
    rulesVersion,
    roster: ["ivo", "nell", "mara"],
    seed: 1,
    begun: true,
    runId: crypto.randomUUID(),
    history: ["spar", "course-refuge"],
  };
  const storage = new Map([
    ["seventh-tide-v1", JSON.stringify(prior)],
    ["seventh-tide-audio-v1", "preserve"],
  ]);
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
  });
  Object.defineProperty(globalThis, "location", {
    configurable: true,
    value: { search: "" },
  });
  t.after(() => {
    Reflect.deleteProperty(globalThis, "localStorage");
    Reflect.deleteProperty(globalThis, "location");
  });
  const session = new VoyageSession();
  assert.equal(session.setup, false);
  assert.equal(session.state.phase, "board");
  session.restart();
  assert.equal(session.setup, true);
  const restored = new VoyageSession();
  assert.equal(restored.setup, true);
  assert.deepEqual(restored.roster, prior.roster);
  assert.equal(restored.journal.length, 0);
  assert.notEqual(
    parseSavedRun(storage.get("seventh-tide-v1") ?? "").runId,
    prior.runId,
  );
  assert.equal(storage.get("seventh-tide-audio-v1"), "preserve");
});
