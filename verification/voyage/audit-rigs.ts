import assert from "node:assert/strict";
import { courses, rigRulesVersion, play, start } from "@seventh-tide/rules";
import { profiles, sail } from "./sail.ts";
const deals = Number(process.argv[2] ?? 64);
assert.ok(Number.isSafeInteger(deals) && deals > 0);
const reports = [];
for (const profile of profiles)
  for (const course of courses)
    for (const version of [rigRulesVersion - 1, rigRulesVersion]) {
      const report = {
        profile: profile.name,
        course: course.id,
        version,
        deals,
        rescue: 0,
        installed: { ribs: 0, screen: 0, basket: 0 },
        benefits: { ribs: 0, screen: 0, basket: 0 },
      };
      for (let i = 0; i < deals; i++) {
        const seed = Math.imul(i, 2654435761) >>> 0;
        const run = sail(seed, profile, "cautious", {
          version,
          course: course.id,
        });
        report.rescue += Number(run.state.phase === "won");
        let state = start(seed, version);
        for (const move of run.history) {
          const next = play(state, move);
          if (next.rig && !state.rig) {
            report.installed[next.rig]++;
            assert.equal(state.phase, "recover");
            assert.deepEqual(next.deck, state.deck);
            assert.equal(
              next.crew[state.swimmer ?? -1]?.food,
              (state.crew[state.swimmer ?? -1]?.food ?? 0) - 1,
            );
          } else assert.equal(next.rig, state.rig);
          if (state.phase === "event" && next.tideResult?.rigUsed)
            report.benefits[next.tideResult.rigUsed]++;
          state = next;
        }
        assert.deepEqual(state, run.state);
      }
      reports.push(report);
    }
console.log(JSON.stringify(reports, null, 2));
