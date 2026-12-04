import assert from "node:assert/strict";
import { equipmentRulesVersion, moves, play, start } from "@seventh-tide/rules";
import { profiles, sail } from "./sail.ts";

const [countArg = "128"] = process.argv.slice(2);
const count = Number(countArg);
assert.ok(Number.isSafeInteger(count) && count > 0 && count <= 0x100000000);
const reports = [];
for (const profile of profiles) {
  for (const version of [equipmentRulesVersion - 1, equipmentRulesVersion]) {
    const counts = {
      profile: profile.name,
      version,
      deals: count,
      rescue: 0,
      earlyLoss: 0,
      eligiblePlays: 0,
      retained: 0,
      pairs: 0,
    };
    for (let i = 0; i < count; i++) {
      const seed = Math.imul(i, 2654435761) >>> 0;
      const run = sail(seed, profile, "cautious", { version });
      counts.rescue += Number(run.state.phase === "won");
      counts.earlyLoss += Number(
        run.state.phase === "lost" && run.state.tide < 6,
      );
      let state = start(seed, version);
      for (const id of run.history) {
        const move = moves(state).find((candidate) => candidate.id === id);
        assert.ok(move);
        if (state.phase === "cards") {
          if (
            moves(state).some(
              (candidate) => candidate.actor === move.actor && candidate.retain,
            )
          )
            counts.eligiblePlays++;
          counts.retained += Number(Boolean(move.retain));
          counts.pairs += Number(Boolean(move.pair));
        }
        const next = play(state, id);
        if (move.retain) {
          assert.deepEqual(next.deck, state.deck);
          assert.equal(next.plays.at(-1)?.retained, true);
        }
        if (move.pair) assert.equal(next.plays.at(-1)?.pair, move.pair);
        state = next;
      }
      assert.deepEqual(state, run.state);
    }
    reports.push(counts);
  }
}
console.log(JSON.stringify(reports, null, 2));
