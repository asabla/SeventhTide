import assert from "node:assert/strict";
import {
  courses,
  courseCreature,
  creatureRulesVersion,
  play,
  start,
} from "@seventh-tide/rules";
import { profiles, sail } from "./sail.ts";
const deals = Number(process.argv[2] ?? 64);
assert.ok(Number.isSafeInteger(deals) && deals > 0);
const reports = [];
for (const profile of profiles)
  for (const course of courses)
    for (const version of [creatureRulesVersion - 1, creatureRulesVersion]) {
      const report = {
        profile: profile.name,
        course: course.id,
        creature: courseCreature(course.id)?.id,
        version,
        deals,
        rescue: 0,
        mawDamage: 0,
        mimicTheft: 0,
        extraCold: 0,
        lures: 0,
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
          if (state.phase === "event") {
            report.mawDamage += next.tideResult?.pursuitHull ?? 0;
            report.mimicTheft += next.tideResult?.pursuitRation ?? 0;
            report.extraCold += next.tideResult?.pursuitCold ?? 0;
          }
          if (state.phase === "cards" && next.plays.at(-1)?.luredCreature)
            report.lures++;
          state = next;
        }
        assert.deepEqual(state, run.state);
      }
      reports.push(report);
    }
console.log(JSON.stringify(reports, null, 2));
