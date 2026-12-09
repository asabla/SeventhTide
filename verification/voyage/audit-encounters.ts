import assert from "node:assert/strict";
import {
  courses,
  defaultRoster,
  currentEvent,
  moves,
  play,
  previewRoutes,
  start,
  rulesVersion,
  isRulesVersion,
  type Voyage,
  type CrewRoster,
} from "@seventh-tide/rules";
import { profiles, sail, voyageEnding, type Policy } from "./sail.ts";

const deals = Number(process.argv[2] ?? 24);
const version = Number(process.argv[3] ?? rulesVersion);
assert.ok(Number.isSafeInteger(deals) && deals > 0 && isRulesVersion(version));
const rosters: CrewRoster[] = [
  defaultRoster,
  ["ada", "bram", "signe"],
  ["farah", "leif", "ruth"],
];
const policies: Policy[] = ["cautious", "mixed", "random"];
type Counts = ReturnType<typeof counts>;
function counts() {
  return {
    reached: 0,
    allFatal: 0,
    hullOnly: 0,
    waterOnly: 0,
    both: 0,
    neither: 0,
    hullDominates: 0,
    waterDominates: 0,
    tradeoff: 0,
    choices: {} as Record<
      string,
      {
        offered: number;
        survives: number;
        chosen: number;
        hull: number;
        cold: number;
        both: number;
        recovery: number;
        prepared: number;
        marks: number;
        clearsPursuit: number;
      }
    >,
  };
}
const conditionValues = (s: Voyage) => [
  s.hull,
  ...s.crew.flatMap((p) => [-p.cold, p.food]),
];
function dominates(a: Voyage, b: Voyage) {
  // Recovery actions and different future flags have strategic value which
  // cannot be reduced to current condition alone.
  if (
    a.phase !== b.phase ||
    a.finalePrepared !== b.finalePrepared ||
    a.channelMarked !== b.channelMarked ||
    a.creatureFollowing !== b.creatureFollowing ||
    a.creatureClosing !== b.creatureClosing ||
    a.phase === "recover"
  )
    return false;
  const x = conditionValues(a),
    y = conditionValues(b);
  return (
    x.every((v, i) => v >= (y[i] ?? Infinity)) &&
    x.some((v, i) => v > (y[i] ?? Infinity))
  );
}
function observe(c: Counts, state: Voyage, id: string) {
  const routes = previewRoutes(state);
  c.reached++;
  if (routes.every((r) => r.forecast.outcome === "lost")) c.allFatal++;
  const afters = routes.map((r) => ({ route: r, after: play(state, r.id) }));
  for (const { route, after } of afters) {
    assert.equal(after.phase, route.forecast.outcome);
    assert.equal(after.hull, route.forecast.hull);
    assert.deepEqual(
      after.crew.map((p) => p.cold),
      route.forecast.cold,
    );
    const row = (c.choices[route.id] ??= {
      offered: 0,
      survives: 0,
      chosen: 0,
      hull: 0,
      cold: 0,
      both: 0,
      recovery: 0,
      prepared: 0,
      marks: 0,
      clearsPursuit: 0,
    });
    row.offered++;
    row.chosen += Number(route.id === id);
    if (after.phase !== "lost") row.survives++;
    else {
      const end = voyageEnding(after);
      if (end === "hullAndCold") row.both++;
      else if (end === "hull") row.hull++;
      else if (end === "cold") row.cold++;
    }
    row.recovery += Number(after.phase === "recover");
    row.prepared += Number(
      !state.finalePrepared && Boolean(after.finalePrepared),
    );
    row.marks += Number(!state.channelMarked && Boolean(after.channelMarked));
    row.clearsPursuit += Number(
      Boolean(state.creatureFollowing) && !after.creatureFollowing,
    );
  }
  const h = afters.find((r) => r.route.id === "hull")?.after,
    d = afters.find((r) => r.route.id === "dive")?.after;
  if (!h || !d) return;
  const hs = h.phase !== "lost",
    ds = d.phase !== "lost";
  c[hs ? (ds ? "both" : "hullOnly") : ds ? "waterOnly" : "neither"]++;
  if (hs && ds) {
    if (dominates(h, d)) c.hullDominates++;
    else if (dominates(d, h)) c.waterDominates++;
    else c.tradeoff++;
  }
}
const totals: Record<string, Counts> = {};
const examples: Record<
  string,
  { seed: number; roster: CrewRoster; rulesVersion: number; history: string[] }
> = {};
const endings = { rescue: 0, hull: 0, cold: 0, hullAndCold: 0 };
for (const roster of rosters)
  for (const profile of profiles)
    for (const course of courses)
      for (const policy of policies)
        for (let i = 0; i < deals; i++) {
          const seed = Math.imul(i, 2654435761) >>> 0;
          let state = start(seed, version, roster);
          const opening = moves(state)[i % moves(state).length]?.id;
          assert.ok(opening);
          const run = sail(seed, profile, policy, {
            version,
            roster,
            opening,
            course: course.id,
          });
          endings[voyageEnding(run.state)]++;
          for (const [index, id] of run.history.entries()) {
            if (state.phase === "event") {
              const [title] = currentEvent(state);
              observe((totals[title] ??= counts()), state, id);
              examples[title] ??= {
                seed,
                roster,
                rulesVersion: version,
                history: run.history.slice(0, index),
              };
            }
            state = play(state, id);
          }
          assert.deepEqual(state, run.state);
        }
console.log(
  JSON.stringify({ version, deals, endings, totals, examples }, null, 2),
);
