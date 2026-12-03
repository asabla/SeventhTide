import assert from "node:assert/strict";
import { parseArgs } from "node:util";
import {
  reefPursuit,
  rulesVersion,
  seaPursuit,
  pursuitExposure,
} from "@seventh-tide/rules";
import { maxMoves, profiles, sail, voyageEnding } from "./sail.ts";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    "require-all-endings": { type: "boolean" },
    "include-deal": { type: "string", multiple: true },
  },
});
const [countArg = "512", startArg = "0"] = positionals;
const count = Number(countArg);
const first = Number(startArg);
assert.ok(
  Number.isSafeInteger(count) &&
    count > 0 &&
    Number.isSafeInteger(first) &&
    first >= 0 &&
    first + count <= 0x100000000,
  "Use a positive seed count and an optional nonnegative starting index in the 32-bit range.",
);
const requestedDeals = (values["include-deal"] ?? []).map(Number);
assert.ok(
  requestedDeals.every(
    (index) => Number.isSafeInteger(index) && index >= 0 && index < 0x100000000,
  ),
  "Extra deal indices must be in the 32-bit range.",
);
const extraDeals = [...new Set(requestedDeals)].filter(
  (index) => index < first || index >= first + count,
);
function* deals() {
  for (let index = first; index < first + count; index++) yield index;
  yield* extraDeals;
}

const profilesReport = profiles.map((profile) => {
  const counts = {
    marked: 0,
    wakeDecoys: 0,
    buoyChains: 0,
    raftPries: 0,
    pursuingTides: 0,
    closingTides: 0,
    seaLures: 0,
    gearDiversions: 0,
    pursuitExposureTides: 0,
    pursuedLandfalls: 0,
    reefLures: 0,
    echoCrossings: 0,
    lockerHauls: 0,
    lockerSwaps: 0,
    heldGear: 0,
    cutGear: 0,
    signaturesUsed: [0, 0, 0],
    assisted: 0,
    longest: 0,
  };
  const endings = { rescue: 0, hull: 0, cold: 0, hullAndCold: 0 };
  const examples = new Map<
    ReturnType<typeof voyageEnding>,
    { seed: number; cautious: boolean; moves: string[] }
  >();
  for (const index of deals()) {
    const seed = Math.imul(index, 2654435761) >>> 0;
    for (const cautious of [true, false]) {
      const { state, history, assisted } = sail(
        seed,
        profile,
        cautious ? "cautious" : "random",
        {
          decisions: {
            phases: ["event"],
            observe(position, choice) {
              const pursuit = seaPursuit(position);
              if (!pursuit) return;
              counts.pursuingTides++;
              if (pursuit === "drawn-off") counts.seaLures++;
              if (pursuit === "closing") counts.closingTides++;
              if (pursuit !== "drawn-off" && choice.id === "cut-gear")
                counts.gearDiversions++;
              if (pursuitExposure(position) && choice.id !== "cut-gear")
                counts.pursuitExposureTides++;
            },
          },
        },
      );
      counts.longest = Math.max(counts.longest, history.length);
      counts.assisted += assisted;
      counts.marked += Number(state.channelMarked);
      if (history.includes("decoy")) counts.wakeDecoys++;
      if (history.includes("chain")) counts.buoyChains++;
      if (history.includes("pry")) counts.raftPries++;
      if (reefPursuit(state)) counts.pursuedLandfalls++;
      if (reefPursuit(state) === "drawn-off") counts.reefLures++;
      if (history.includes("echo-crossing")) counts.echoCrossings++;
      if (history.includes("haul-locker")) counts.lockerHauls++;
      if (history.some((id) => id.startsWith("stow-"))) counts.lockerSwaps++;
      if (history.includes("keep-gear")) counts.heldGear++;
      if (history.some((id) => id.startsWith("sever-"))) counts.cutGear++;
      for (const seat of state.signaturesUsed ?? []) {
        counts.signaturesUsed[seat] = (counts.signaturesUsed[seat] ?? 0) + 1;
      }
      const ending = voyageEnding(state);
      endings[ending]++;
      if (!examples.has(ending))
        examples.set(ending, { seed, cautious, moves: history });
    }
  }
  return {
    mode: profile.name,
    won: endings.rescue,
    lost: endings.hull + endings.cold + endings.hullAndCold,
    hullLoss: endings.hull + endings.hullAndCold,
    coldLoss: endings.cold,
    ...counts,
    endings,
    examples: {
      won: examples.get("rescue"),
      hullLoss: examples.get("hull") ?? examples.get("hullAndCold"),
      coldLoss: examples.get("cold"),
      hullAndColdLoss: examples.get("hullAndCold"),
    },
  };
});
console.log(
  JSON.stringify(
    {
      rulesVersion,
      first,
      seeds: count + extraDeals.length,
      ...(extraDeals.length ? { extraDeals } : {}),
      voyages: (count + extraDeals.length) * profiles.length * 2,
      maxMoves,
      profiles: profilesReport,
    },
    null,
    2,
  ),
);
if (values["require-all-endings"]) {
  const missing = profilesReport.flatMap(({ mode, endings }) =>
    Object.entries(endings).flatMap(([ending, occurrences]) =>
      occurrences ? [] : [`${mode}: ${ending}`],
    ),
  );
  assert.deepEqual(
    missing,
    [],
    "The sample must reach each ending in every crew setup.",
  );
}
