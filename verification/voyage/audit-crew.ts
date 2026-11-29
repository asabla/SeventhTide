import assert from "node:assert/strict";
import { characterIds, type CrewRoster } from "@seventh-tide/rules";
import { profiles, sail, voyageEnding, type Policy } from "./sail.ts";

const [countArg = "16"] = process.argv.slice(2);
const seeds = Number(countArg);
assert.ok(Number.isSafeInteger(seeds) && seeds > 0 && seeds <= 0x100000000);
const rosters: CrewRoster[] = [];
for (const first of characterIds) {
  for (const second of characterIds) {
    for (const third of characterIds) {
      if (first !== second && first !== third && second !== third)
        rosters.push([first, second, third]);
    }
  }
}
const policies: Policy[] = ["cautious", "mixed", "random"];
const report = profiles.flatMap((profile) =>
  policies.map((policy) => {
    const endings = { rescue: 0, hull: 0, cold: 0, hullAndCold: 0 };
    let fewestRescues = seeds;
    let mostRescues = 0;
    let lowestRoster: CrewRoster | undefined;
    let highestRoster: CrewRoster | undefined;
    for (const roster of rosters) {
      let rescues = 0;
      for (let deal = 0; deal < seeds; deal++) {
        const seed = Math.imul(deal, 2654435761) >>> 0;
        const ending = voyageEnding(
          sail(seed, profile, policy, { roster }).state,
        );
        endings[ending]++;
        rescues += Number(ending === "rescue");
      }
      if (!lowestRoster || rescues < fewestRescues) {
        fewestRescues = rescues;
        lowestRoster = roster;
      }
      if (!highestRoster || rescues > mostRescues) {
        mostRescues = rescues;
        highestRoster = roster;
      }
    }
    if (policy === "cautious")
      assert.ok(
        fewestRescues > 0,
        JSON.stringify({ profile, lowestRoster, seeds }),
      );
    return {
      profile: profile.name,
      policy,
      endings,
      fewestRescues,
      lowestRoster,
      mostRescues,
      highestRoster,
    };
  }),
);
console.log(
  JSON.stringify({ rosters: rosters.length, seeds, report }, null, 2),
);
