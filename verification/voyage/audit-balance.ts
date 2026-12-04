import assert from "node:assert/strict";
import {
  courses,
  stormRulesVersion,
  challenges,
  challengeOutcome,
  challengeSeed,
} from "@seventh-tide/rules";
import { profiles, sail, voyageEnding, maxMoves, type Policy } from "./sail.ts";
const deals = Number(process.argv[2] ?? 64);
assert.ok(Number.isSafeInteger(deals) && deals > 0);
const policies: Policy[] = process.argv.includes("--cautious")
  ? ["cautious"]
  : ["cautious", "mixed", "random"];
for (const version of process.argv.includes("--current")
  ? [stormRulesVersion]
  : [stormRulesVersion - 1, stormRulesVersion]) {
  for (const profile of profiles) {
    for (const course of courses) {
      for (const policy of policies) {
        const endings = { rescue: 0, hull: 0, cold: 0, hullAndCold: 0 };
        let length = 0,
          watches = 0,
          hull = 0,
          cold = 0;
        for (let i = 0; i < deals; i++) {
          const seed = Math.imul(i, 2654435761) >>> 0;
          const run = sail(seed, profile, policy, {
            version,
            course: course.id,
          });
          assert.ok(run.history.length <= maxMoves);
          endings[voyageEnding(run.state)]++;
          length += run.history.length;
          watches += run.state.tide;
          if (run.state.phase === "won") {
            hull += run.state.hull;
            cold += Math.max(...run.state.crew.map((s) => s.cold));
          }
        }
        console.log(
          JSON.stringify({
            version,
            profile: profile.name,
            course: course.id,
            policy,
            deals,
            ...endings,
            meanMoves: length / deals,
            meanWatch: watches / deals,
            rescueHull: hull / Math.max(1, endings.rescue),
            rescueMaxCold: cold / Math.max(1, endings.rescue),
          }),
        );
      }
    }
  }
}
for (const contract of challenges) {
  const seed = challengeSeed(contract.id, stormRulesVersion);
  assert.ok(seed !== undefined);
  const results = profiles.map((profile) => ({
    profile: profile.name,
    outcome: challengeOutcome(
      contract.id,
      sail(seed, profile, "cautious", {
        version: stormRulesVersion,
        course: contract.course,
      }).state,
    ),
  }));
  assert.ok(
    results.slice(0, 3).every((r) => r.outcome === "met"),
    JSON.stringify({ contract: contract.id, results }),
  );
  console.log(JSON.stringify({ contract: contract.id, results }));
}
