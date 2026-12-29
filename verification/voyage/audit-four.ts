import assert from "node:assert/strict";
import {
  fourSailorVersion,
  characterIds,
  isCrewRoster,
} from "../../packages/rules/voyage.ts";
import { sail, voyageEnding } from "./sail.ts";

const deals = Number(process.argv[2] ?? 16);
assert.ok(Number.isInteger(deals) && deals >= 1);
for (const policy of ["cautious", "mixed", "random"] as const) {
  const results: Record<string, number> = {};
  let max = 0;
  for (let i = 0; i < deals; i++) {
    const seed = Math.imul(i, 2654435761) >>> 0;
    const roster = Array.from(
      { length: 4 },
      (_, j) => characterIds[(i + j * 5) % characterIds.length],
    );
    assert.ok(isCrewRoster(roster, fourSailorVersion));
    for (const absent of [undefined, (i + 1) % 4]) {
      const { history, state } = sail(
        seed,
        { name: "four friends", players: 4, helm: i % 4, absent },
        policy,
        { roster, version: fourSailorVersion },
      );
      const ending = voyageEnding(state);
      results[ending] = (results[ending] ?? 0) + 1;
      max = Math.max(max, history.length);
      assert.equal(state.crew.length, 4);
      assert.ok(
        state.watchHistory?.every(
          (w) => new Set(w.plays.map((p) => p.actor)).size === 4,
        ),
      );
    }
  }
  console.log(JSON.stringify({ policy, deals, results, max }));
}
