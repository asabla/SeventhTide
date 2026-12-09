import assert from "node:assert/strict";
import { parseArgs } from "node:util";
import {
  courses,
  challenges,
  challengeOutcome,
  challengeSeed,
  defaultRoster,
  isRulesVersion,
  rulesVersion,
  moves,
  play,
  start,
  previewRoutes,
  currentEvent,
  type CrewRoster,
  type Voyage,
} from "@seventh-tide/rules";
import { profiles, sail, voyageEnding, maxMoves, type Policy } from "./sail.ts";
import { conditionDominates, conditionEquivalent } from "./route-analysis.ts";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    current: { type: "boolean" },
    cautious: { type: "boolean" },
    versions: { type: "string" },
    branches: { type: "string" },
    summary: { type: "boolean" },
  },
});
const deals = Number(positionals[0] ?? 12);
const branchDeals = Number(values.branches ?? 0);
assert.ok(
  Number.isSafeInteger(deals) &&
    deals > 0 &&
    Number.isSafeInteger(branchDeals) &&
    branchDeals >= 0 &&
    branchDeals <= deals,
);
assert.ok(
  !values.current || !values.versions,
  "Use either --current or --versions.",
);
const versions =
  values.versions?.split(",").map(Number) ??
  (values.current ? [rulesVersion] : [rulesVersion - 1, rulesVersion]);
assert.ok(
  versions.length && versions.every((v) => isRulesVersion(v) && v >= 24),
);
const policies: Policy[] = values.cautious
  ? ["cautious"]
  : ["cautious", "mixed", "random"];
const rosters: CrewRoster[] = [
  defaultRoster,
  ["ada", "bram", "signe"],
  ["farah", "leif", "ruth"],
];
const endings = () => ({ rescue: 0, hull: 0, cold: 0, hullAndCold: 0 });
function metrics() {
  return {
    voyages: 0,
    endings: endings(),
    moves: 0,
    longest: 0,
    watches: 0,
    rescueHull: 0,
    rescueMaxCold: 0,
    assisted: 0,
    decisions: 0,
    allFatal: 0,
    oneSurviving: 0,
    multipleSurviving: 0,
    meaningfulAlternatives: 0,
    equivalentAlternatives: 0,
    dominatedAlternatives: 0,
    conditional: {} as Record<
      string,
      { offered: number; survives: number; chosen: number }
    >,
    families: {} as Record<string, { reached: number; allFatal: number }>,
    continuationDecisions: 0,
    continuations: 0,
    continuationEndings: endings(),
    missedRescues: 0,
    moveHistogram: {} as Record<string, number>,
  };
}
type Metrics = ReturnType<typeof metrics>;
const conditionalIds = new Set([
  "pry",
  "decoy",
  "chain",
  "channel",
  "echo-crossing",
  "finale",
  "cut-gear",
  "haul-locker",
]);
const grouped = new Map<string, Metrics>();
function addMetric(into: Metrics, one: Metrics) {
  for (const k of [
    "voyages",
    "moves",
    "watches",
    "rescueHull",
    "rescueMaxCold",
    "assisted",
    "decisions",
    "allFatal",
    "oneSurviving",
    "multipleSurviving",
    "meaningfulAlternatives",
    "equivalentAlternatives",
    "dominatedAlternatives",
    "continuationDecisions",
    "continuations",
    "missedRescues",
  ] as const)
    into[k] += one[k];
  into.longest = Math.max(into.longest, one.longest);
  for (const k of ["rescue", "hull", "cold", "hullAndCold"] as const) {
    into.endings[k] += one.endings[k];
    into.continuationEndings[k] += one.continuationEndings[k];
  }
  for (const [k, v] of Object.entries(one.conditional)) {
    const dest = (into.conditional[k] ??= {
      offered: 0,
      survives: 0,
      chosen: 0,
    });
    dest.offered += v.offered;
    dest.survives += v.survives;
    dest.chosen += v.chosen;
  }
  for (const [k, v] of Object.entries(one.families)) {
    const dest = (into.families[k] ??= { reached: 0, allFatal: 0 });
    dest.reached += v.reached;
    dest.allFatal += v.allFatal;
  }
  for (const [k, v] of Object.entries(one.moveHistogram))
    into.moveHistogram[k] = (into.moveHistogram[k] ?? 0) + v;
}
function observeEvent(m: Metrics, s: Voyage, chosen: string) {
  m.decisions++;
  const title = currentEvent(s)[0];
  const family = (m.families[title] ??= { reached: 0, allFatal: 0 });
  family.reached++;
  const routes = previewRoutes(s).map((r) => ({ r, after: play(s, r.id) }));
  const surviving = routes.filter(({ after }) => after.phase !== "lost");
  if (!surviving.length) {
    family.allFatal++;
    m.allFatal++;
  } else if (surviving.length === 1) m.oneSurviving++;
  else m.multipleSurviving++;
  for (const { r, after } of routes) {
    assert.equal(after.phase, r.forecast.outcome);
    assert.equal(after.hull, r.forecast.hull);
    assert.deepEqual(
      after.crew.map((p) => p.cold),
      r.forecast.cold,
    );
    if (conditionalIds.has(r.id)) {
      const row = (m.conditional[r.id] ??= {
        offered: 0,
        survives: 0,
        chosen: 0,
      });
      row.offered++;
      row.survives += Number(after.phase !== "lost");
      row.chosen += Number(r.id === chosen);
    }
  }
  // Classify each pair of surviving routes. Different preparation, channel,
  // pursuit or recover decisions are meaningful even at equal resources.
  for (const [i, a] of surviving.entries())
    for (const b of surviving.slice(i + 1)) {
      if (conditionEquivalent(a.after, b.after)) m.equivalentAlternatives++;
      else if (
        conditionDominates(a.after, b.after) ||
        conditionDominates(b.after, a.after)
      )
        m.dominatedAlternatives++;
      else m.meaningfulAlternatives++;
    }
}
for (const version of versions)
  for (const roster of rosters)
    for (const profile of profiles)
      for (const course of courses)
        for (const policy of policies)
          for (let i = 0; i < deals; i++) {
            const seed = Math.imul(i, 2654435761) >>> 0;
            const initial = start(seed, version, roster);
            for (const { id: opening } of moves(initial)) {
              const m = metrics();
              const matched: ReturnType<typeof sail>[] = [];
              const run = sail(seed, profile, policy, {
                version,
                roster,
                course: course.id,
                opening,
                ...(i < branchDeals
                  ? {
                      decisions: {
                        phases: ["event"],
                        observe(_position, chosen, choices, follow) {
                          m.continuationDecisions++;
                          let otherRescue = false;
                          let chosenRescue = false;
                          for (const choice of choices) {
                            const branch = follow(choice.id);
                            const outcome = voyageEnding(branch.state);
                            assert.ok(branch.history.length <= maxMoves);
                            m.continuations++;
                            m.continuationEndings[outcome]++;
                            if (choice.id === chosen.id) {
                              chosenRescue = outcome === "rescue";
                              matched.push(branch);
                            } else otherRescue ||= outcome === "rescue";
                          }
                          if (!chosenRescue && otherRescue) m.missedRescues++;
                        },
                      },
                    }
                  : {}),
              });
              for (const chosen of matched)
                assert.deepEqual(
                  chosen,
                  run,
                  "Chosen branch must reproduce the original voyage",
                );
              assert.ok(run.history.length <= maxMoves);
              assert.equal(moves(run.state).length, 0);
              m.voyages++;
              m.endings[voyageEnding(run.state)]++;
              m.moves = run.history.length;
              m.longest = m.moves;
              m.watches = run.state.tide;
              m.assisted = run.assisted;
              m.moveHistogram[String(m.moves)] = 1;
              if (run.state.phase === "won") {
                m.rescueHull = run.state.hull;
                m.rescueMaxCold = Math.max(
                  ...run.state.crew.map((p) => p.cold),
                );
              }
              let state = initial;
              for (const id of run.history) {
                if (state.phase === "event") observeEvent(m, state, id);
                state = play(state, id);
              }
              assert.deepEqual(state, run.state);
              // All marginal dimensions and the full matrix. Each voyage is
              // counted once in the overall row and once in each dimension.
              const core = String(version);
              const dims = [
                core,
                `${core}:profile:${profile.name}`,
                `${core}:course:${course.id}`,
                `${core}:policy:${policy}`,
                `${core}:roster:${roster.join("/")}`,
                `${core}:salvage:${opening}`,
              ];
              if (!values.summary)
                dims.push(
                  `${core}:matrix:${profile.name}:${course.id}:${policy}:${roster.join("/")}:${opening}`,
                );
              for (const key of dims) {
                let row = grouped.get(key);
                if (!row) {
                  row = metrics();
                  grouped.set(key, row);
                }
                addMetric(row, m);
              }
            }
          }
const charters = [];
for (const version of versions)
  for (const contract of challenges) {
    const seed = challengeSeed(contract.id, version);
    assert.ok(seed !== undefined);
    const results = profiles.flatMap((profile) =>
      policies.map((policy) => {
        const result = sail(seed, profile, policy, {
          version,
          course: contract.course,
        });
        return {
          profile: profile.name,
          policy,
          verdict: challengeOutcome(contract.id, result.state),
          ending: voyageEnding(result.state),
          moves: result.history.length,
        };
      }),
    );
    assert.ok(
      results
        .filter(
          (r) =>
            r.policy === "cautious" &&
            profiles.slice(0, 3).some((p) => p.name === r.profile),
        )
        .every((r) => r.verdict === "met"),
      JSON.stringify({ version, contract: contract.id, results }),
    );
    charters.push({ version, contract: contract.id, seed, results });
  }
const report = Object.fromEntries(
  [...grouped].map(([key, m]) => [
    key,
    {
      ...m,
      meanMoves: m.moves / Math.max(1, m.voyages),
      meanWatch: m.watches / Math.max(1, m.voyages),
      meanRescueHull: m.rescueHull / Math.max(1, m.endings.rescue),
      meanRescueMaxCold: m.rescueMaxCold / Math.max(1, m.endings.rescue),
    },
  ]),
);
console.log(
  JSON.stringify(
    { versions, deals, branchDeals, rosters, policies, report, charters },
    null,
    2,
  ),
);
