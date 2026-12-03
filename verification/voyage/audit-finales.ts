import assert from "node:assert/strict";
import {
  courses,
  finaleRulesVersion,
  play,
  start,
  previewRoutes,
} from "@seventh-tide/rules";
import { profiles, sail } from "./sail.ts";
const deals = Number(process.argv[2] ?? 64);
assert.ok(Number.isSafeInteger(deals) && deals > 0);
const reports = [];
for (const profile of profiles)
  for (const course of courses)
    for (const version of [finaleRulesVersion - 1, finaleRulesVersion]) {
      const report = {
        profile: profile.name,
        course: course.id,
        version,
        deals,
        rescue: 0,
        reachedApproach: 0,
        reachedCrossing: 0,
        prepared: 0,
        available: 0,
        crossed: 0,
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
          if (state.tide === 7 && state.phase === "event") {
            report.reachedApproach++;
            report.prepared += Number(next.finalePrepared === true);
          }
          if (state.tide === 8 && state.phase === "event") {
            report.reachedCrossing++;
            const routes = previewRoutes(state);
            report.available += Number(routes.some((r) => r.id === "finale"));
            report.crossed += Number(move === "finale");
            const chosen = routes.find((r) => r.id === move);
            assert.ok(chosen);
            assert.equal(chosen.forecast.hull, next.hull);
            assert.deepEqual(
              chosen.forecast.cold,
              next.crew.map((p) => p.cold),
            );
          }
          state = next;
        }
        assert.deepEqual(state, run.state);
      }
      reports.push(report);
    }
console.log(JSON.stringify(reports, null, 2));
