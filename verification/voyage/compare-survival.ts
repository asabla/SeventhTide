import assert from "node:assert/strict";
import { profiles, sail, type Policy } from "./sail.ts";
import { pursuitRulesVersion, rulesVersion } from "@seventh-tide/rules";

const count = Number(process.argv[2] ?? 128);
assert.ok(Number.isSafeInteger(count) && count > 0 && count <= 65536);
const policies: Policy[] = ["cautious", "mixed", "random"];
for (const profile of profiles.slice(0, 3)) {
  for (const policy of policies) {
    for (const version of [pursuitRulesVersion, rulesVersion]) {
      let won = 0;
      let moves = 0;
      let rations = 0;
      let hull = 0;
      for (let i = 0; i < count; i++) {
        const { state, history } = sail(
          Math.imul(i, 2654435761) >>> 0,
          profile,
          policy,
          { version },
        );
        if (state.phase === "won") {
          won++;
          rations += state.crew.reduce((sum, sailor) => sum + sailor.food, 0);
          hull += state.hull;
          moves += history.length;
        }
      }
      console.log(
        JSON.stringify({
          mode: profile.name,
          policy,
          version,
          count,
          won,
          winPercentage: Math.round((won / count) * 1000) / 10,
          averageRationsOnWin: won
            ? Math.round((rations / won) * 100) / 100
            : null,
          averageHullOnWin: won ? Math.round((hull / won) * 100) / 100 : null,
          averageMovesOnWin: won ? Math.round((moves / won) * 10) / 10 : null,
        }),
      );
    }
  }
}
