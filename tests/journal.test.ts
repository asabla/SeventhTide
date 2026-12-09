import assert from "node:assert/strict";
import test from "node:test";
import {
  challenges,
  challengeInfo,
  challengeSeed,
  challengeOutcome,
  rulesVersion,
  start,
} from "@seventh-tide/rules";
import { profiles, sail } from "../verification/voyage/sail.ts";
import {
  reportVoyage,
  reportTitle,
  mergeJournal,
  parseJournal,
  type JournalEntry,
} from "../web/game/journal.ts";
import { parseSavedRun } from "../web/saved-run.ts";
import { VoyageSession } from "../web/game/session.ts";

await test("each fixed contract is attainable in solo, two-friend and three-friend play", () => {
  for (const contract of challenges) {
    assert.equal(challengeInfo(contract.id), contract);
    for (const version of new Set([30, 31, 32, 33, rulesVersion])) {
      const seed = challengeSeed(contract.id, version);
      assert.ok(seed !== undefined);
      assert.equal(
        challengeOutcome(contract.id, start(seed, version)),
        "pending",
      );
      for (const profile of profiles.slice(0, 3)) {
        const { state } = sail(seed, profile, "cautious", {
          version,
          course: contract.course,
        });
        assert.equal(challengeOutcome(contract.id, state), "met");
        assert.equal(
          challengeOutcome(contract.id, { ...state, course: undefined }),
          "failed",
        );
        assert.equal(
          challengeOutcome(contract.id, { ...state, phase: "lost" }),
          "failed",
        );
        assert.equal(reportVoyage(state, contract.id)?.challengeStatus, "met");
      }
    }
  }
  assert.equal(challengeInfo(undefined), undefined);
  assert.equal(reportVoyage(start(0)), undefined);
});
await test("journal distinguishes loss causes, retains bounded public reports and rejects invalid data", () => {
  const { state } = sail(challenges[0].seed, profiles[0], "cautious", {
    version: 30,
    course: challenges[0].course,
  });
  const report = reportVoyage(state, challenges[0].id);
  assert.ok(report);
  assert.equal(report.outcome, "rescued");
  assert.equal(reportTitle({ ...report, hull: 1 }), "A narrow rescue");
  const coldCrew = state.crew.map((s, i) => ({ ...s, cold: i === 0 ? 5 : 0 }));
  for (const [hull, crew, outcome] of [
    [0, coldCrew, "both"],
    [0, state.crew, "hull"],
    [2, coldCrew, "cold"],
  ] as const) {
    const loss = reportVoyage({ ...state, phase: "lost", hull, crew });
    assert.equal(loss?.outcome, outcome);
    assert.ok(loss && reportTitle(loss));
  }
  const entry: JournalEntry = {
    ...report,
    id: "solo:1",
    time: 1,
    mode: "solo",
  };
  let entries: JournalEntry[] = [];
  for (let i = 0; i < 40; i++)
    entries = mergeJournal(entries, { ...entry, id: "solo:" + i });
  assert.equal(entries.length, 36);
  assert.equal(mergeJournal(entries, entry).length, 36);
  assert.deepEqual(
    parseJournal(JSON.stringify([{ ...entry, token: "secret" }])),
    [entry],
  );
  assert.deepEqual(
    parseJournal(
      JSON.stringify([
        { ...entry, hull: 9 },
        { ...entry, roster: ["mara"] },
      ]),
    ),
    [],
  );
  assert.deepEqual(parseJournal("bad"), []);
  assert.deepEqual(parseJournal("{}"), []);
  assert.throws(() =>
    parseSavedRun(
      JSON.stringify({
        seed: 1,
        rulesVersion,
        challengeId: "ironbound",
        history: [],
      }),
    ),
  );
});
await test("completed run is recorded once on restore and practice cannot pollute the journal", (t) => {
  const contract = challenges[0];
  const run = sail(contract.seed, profiles[0], "cautious", {
    version: 30,
    course: contract.course,
  });
  const storage = new Map([
    [
      "seventh-tide-v1",
      JSON.stringify({
        seed: contract.seed,
        challengeId: contract.id,
        rulesVersion: 30,
        history: run.history,
      }),
    ],
  ]);
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => storage.set(k, v),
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
  assert.equal(session.journal.length, 1);
  assert.equal(new VoyageSession().journal.length, 1);
  assert.equal(session.journal[0]?.challengeStatus, "met");
  session.retryDeal();
  assert.equal(session.state.phase, "salvage");
  assert.equal(session.state.rulesVersion, 30);
  assert.equal(session.setup, false);
  const retried = parseSavedRun(storage.get("seventh-tide-v1") ?? "");
  assert.equal(retried.seed, contract.seed);
  assert.deepEqual(retried.history, []);
  assert.equal(session.journal.length, 1);
  session.restart();
  assert.equal(session.challengeId, contract.id);
  session.beginPractice();
  assert.equal(session.challengeId, undefined);
  session.endPractice();
  assert.equal(session.challengeId, contract.id);
  session.selectChallenge(undefined);
  assert.equal(session.challengeId, undefined);
  assert.equal(session.journal.length, 1);
});
