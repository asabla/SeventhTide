import assert from "node:assert/strict";
import { characterIds, type CrewRoster } from "@seventh-tide/rules";
import {
  profiles,
  sail,
  voyageEnding,
  type Policy,
  type Profile,
} from "./sail.ts";

const [countArg = "32"] = process.argv.slice(2);
const deals = Number(countArg);
assert.ok(Number.isSafeInteger(deals) && deals > 0 && deals <= 0x100000000);
const rosters: CrewRoster[] = [];
for (const first of characterIds) {
  for (const second of characterIds) {
    for (const third of characterIds) {
      if (first !== second && first !== third && second !== third)
        rosters.push([first, second, third]);
    }
  }
}

function counters(profile: Profile, policy: Policy) {
  return {
    profile,
    policy,
    endings: { rescue: 0, hull: 0, cold: 0, hullAndCold: 0 },
    firstAttemptRescues: 0,
  };
}

const cautious = profiles.map((profile) => counters(profile, "cautious"));
const mixed = profiles.map((profile) => counters(profile, "mixed"));
const random = profiles.map((profile) => counters(profile, "random"));

function run(
  count: ReturnType<typeof counters>,
  roster: CrewRoster,
  deal: number,
) {
  const seed = Math.imul(deal, 2654435761) >>> 0;
  const ending = voyageEnding(
    sail(seed, count.profile, count.policy, { roster }).state,
  );
  count.endings[ending]++;
  return ending === "rescue";
}

for (const [index, roster] of rosters.entries()) {
  // Every assignment gets a cautious rescue check in every seat setup.
  const firstDeal = index % deals;
  for (const count of cautious) {
    if (run(count, roster, firstDeal)) {
      count.firstAttemptRescues++;
      continue;
    }
    let rescued = false;
    for (let offset = 1; offset < deals && !rescued; offset++) {
      rescued = run(count, roster, (firstDeal + offset) % deals);
    }
    assert.ok(
      rescued,
      JSON.stringify({ roster, profile: count.profile.name, deals }),
    );
  }

  // Rotate the seat setup for less predictable play without rerunning every deal.
  const mixedCount = mixed[index % mixed.length];
  const randomCount = random[(index + 1) % random.length];
  assert.ok(mixedCount && randomCount);
  run(mixedCount, roster, firstDeal);
  run(randomCount, roster, firstDeal);
}

const report = [...cautious, ...mixed, ...random].map(
  ({ profile, policy, endings, firstAttemptRescues }) => ({
    profile: profile.name,
    policy,
    endings,
    ...(policy === "cautious" ? { firstAttemptRescues } : {}),
  }),
);
console.log(
  JSON.stringify({ rosters: rosters.length, deals, report }, null, 2),
);
