import assert from "node:assert/strict";
import {
  characterIds,
  professionCharacter,
  professionCharges,
  start,
  play,
  type CrewRoster,
} from "@seventh-tide/rules";
import { profiles, sail } from "./sail.ts";

const count = Number(process.argv[2] ?? 64);
assert.ok(Number.isSafeInteger(count) && count > 0);
const rosters: CrewRoster[] = [];
for (let i = 0; i < characterIds.length; i += 3) {
  const [a, b, c] = characterIds.slice(i, i + 3);
  assert.ok(a && b && c);
  rosters.push([a, b, c]);
}
const reports = [];
for (const roster of rosters)
  for (const profile of [profiles[0], profiles[2]])
    for (const version of [26, 27]) {
      const report = {
        roster,
        profile: profile.name,
        version,
        deals: count,
        rescue: 0,
        uses: Object.fromEntries(roster.map((id) => [id, 0])),
      };
      for (let i = 0; i < count; i++) {
        const seed = Math.imul(i, 2654435761) >>> 0;
        const run = sail(seed, profile, "cautious", { version, roster });
        report.rescue += Number(run.state.phase === "won");
        const state = run.history.reduce(play, start(seed, version, roster));
        assert.deepEqual(state, run.state);
        for (const move of run.history) {
          const character = professionCharacter(move);
          if (character)
            report.uses[character] = (report.uses[character] ?? 0) + 1;
        }
        assert.ok(
          state.professionUsed?.every((n) => n <= professionCharges) ?? true,
        );
      }
      reports.push(report);
    }
console.log(JSON.stringify(reports, null, 2));
