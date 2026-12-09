import assert from "node:assert/strict";
import test from "node:test";
import {
  challenges,
  challengeOutcome,
  play,
  previewRoutes,
  start,
  type Voyage,
} from "@seventh-tide/rules";
import {
  charterObjective,
  charterRouteReading,
  charterSettlement,
} from "../web/charter-reading.ts";
import {
  journalSections,
  parseJournal,
  reportVoyage,
} from "../web/game/journal.ts";
import { charterReplays } from "./fixtures/charters.ts";

await test("legal fixed deals give the same charter verdict in the route preview, ending and saved journal", () => {
  assert.equal(Object.keys(charterReplays).length, 12);
  for (const [label, replay] of Object.entries(charterReplays)) {
    let s: Voyage = start(replay.seed, replay.rulesVersion);
    const target = label.endsWith("-met") ? "met" : "failed";
    for (const id of replay.history) {
      if (s.phase === "event") {
        for (const route of previewRoutes(s)) {
          const projection = charterRouteReading(replay.challengeId, s, route);
          const after = play(s, route.id);
          if (after.phase === "won" || after.phase === "lost") {
            assert.ok(projection, label);
            assert.equal(
              projection.met,
              challengeOutcome(replay.challengeId, after) === "met",
              label,
            );
            const report = reportVoyage(after, replay.challengeId);
            assert.ok(report);
            assert.deepEqual(
              charterSettlement(report, after.crew),
              projection,
              label,
            );
          } else assert.equal(projection, undefined, label);
        }
      }
      s = play(s, id);
    }
    assert.equal(s.phase, label.endsWith("-lost") ? "lost" : "won", label);
    assert.equal(challengeOutcome(replay.challengeId, s), target, label);
    const charter = challenges.find((c) => c.id === replay.challengeId);
    assert.ok(charter);
    assert.equal(s.course === charter.course, !label.endsWith("-wrong"), label);
    const report = reportVoyage(s, replay.challengeId);
    assert.ok(report);
    const result = charterSettlement(report, s.crew);
    assert.ok(result);
    assert.equal(result.met, target === "met", label);
    if (label.endsWith("-wrong"))
      assert.match(result.detail, /Requires .* sailed/, label);
    else if (label.endsWith("-lost")) {
      assert.match(result.detail, /Rescue required/, label);
      if (replay.challengeId === "last-current" && s.tide < 7)
        assert.match(result.detail, /before the breakers/, label);
    } else if (replay.challengeId === "ironbound")
      assert.match(result.detail, /Final hull .* requires 4/, label);
    else if (replay.challengeId === "warm-hands")
      assert.match(result.detail, /cold.*3|3 cold/, label);
    else if (target === "met")
      assert.match(result.detail, /Ride the current taken/, label);
    else assert.match(result.detail, /not timed|not taken/, label);
    const archived = parseJournal(
      JSON.stringify([{ ...report, id: label, time: 0, mode: "solo" }]),
    )[0];
    assert.ok(archived);
    assert.deepEqual(charterSettlement(archived, s.crew), result);
    assert.ok(
      journalSections(archived)[0]?.notes.some((n) =>
        n.includes(result.detail),
      ),
      label,
    );
  }
});

await test("charter objective is public from departure and wrong bearing never changes legal courses", () => {
  for (const c of challenges) {
    const objective = charterObjective(c.id, undefined);
    assert.ok(objective);
    assert.equal(objective.name, c.name);
    assert.equal(objective.objective, c.objective);
    assert.equal(objective.wrongBearing, false);
    assert.equal(charterObjective(c.id, c.course)?.wrongBearing, false);
    const other = challenges.find((x) => x.course !== c.course);
    assert.ok(other);
    assert.equal(charterObjective(c.id, other.course)?.wrongBearing, true);
  }
  assert.equal(charterObjective(undefined, undefined), undefined);
  for (const replay of Object.values(charterReplays)) {
    const s = replay.history
      .slice(0, -1)
      .reduce(play, start(replay.seed, replay.rulesVersion));
    for (const route of previewRoutes(s)) {
      assert.equal(charterRouteReading(undefined, s, route), undefined);
      assert.ok(
        charterRouteReading(replay.challengeId, s, route) ||
          route.forecast.outcome === "board" ||
          route.forecast.outcome === "recover",
      );
    }
  }
});
