import assert from "node:assert/strict";
import {
  courses,
  defaultRoster,
  rulesVersion,
  stormRulesVersion,
  moves,
  play,
  previewRoutes,
  start,
  coldLimit,
  type CrewRoster,
  type TideRoute,
  type Voyage,
} from "@seventh-tide/rules";
import { profiles, sail, type Policy } from "./sail.ts";

const deals = Number(process.argv[2] ?? 24);
assert.ok(Number.isSafeInteger(deals) && deals > 0);
const rosters: CrewRoster[] = [
  defaultRoster,
  ["ada", "bram", "signe"],
  ["farah", "leif", "ruth"],
];
const policies: Policy[] = ["cautious", "mixed", "random"];
const baseline = stormRulesVersion;
const versions = [...new Set([baseline, rulesVersion])];

function counts() {
  return {
    reached: 0,
    allFatal: 0,
    hullOnly: 0,
    scoutOnly: 0,
    both: 0,
    neither: 0,
    hullDominates: 0,
    scoutDominates: 0,
    tradeoff: 0,
    equal: 0,
    routes: {} as Record<
      string,
      {
        offered: number;
        rescued: number;
        hull: number;
        cold: number;
        both: number;
      }
    >,
  };
}
type Counts = ReturnType<typeof counts>;
const ration = (r: TideRoute) =>
  r.forecast.ration -
  (r.forecast.rationSpent ?? 0) -
  (r.forecast.pursuitRation ?? 0);
function dominates(a: TideRoute, b: TideRoute) {
  const x = a.forecast,
    y = b.forecast;
  return (
    x.hull >= y.hull &&
    x.cold.every((c, i) => c <= (y.cold[i] ?? -1)) &&
    ration(a) >= ration(b) &&
    (x.hull > y.hull ||
      x.cold.some((c, i) => c < (y.cold[i] ?? -1)) ||
      ration(a) > ration(b))
  );
}
function observe(count: Counts, routes: TideRoute[]) {
  count.reached++;
  if (routes.every((r) => r.forecast.outcome === "lost")) count.allFatal++;
  for (const r of routes) {
    const row = (count.routes[r.id] ??= {
      offered: 0,
      rescued: 0,
      hull: 0,
      cold: 0,
      both: 0,
    });
    row.offered++;
    const won = r.forecast.outcome === "won",
      hull = r.forecast.hull === 0,
      cold = r.forecast.cold.some((c) => c >= coldLimit);
    if (won) row.rescued++;
    else if (hull && cold) row.both++;
    else if (hull) row.hull++;
    else if (cold) row.cold++;
  }
  const hull = routes.find((r) => r.id === "hull"),
    scout = routes.find((r) => r.id === "dive");
  assert.ok(hull && scout);
  const h = hull.forecast.outcome === "won",
    d = scout.forecast.outcome === "won";
  count[h ? (d ? "both" : "hullOnly") : d ? "scoutOnly" : "neither"]++;
  if (h && d) {
    if (dominates(hull, scout)) count.hullDominates++;
    else if (dominates(scout, hull)) count.scoutDominates++;
    else if (
      hull.forecast.hull === scout.forecast.hull &&
      hull.forecast.cold.every((cold, i) => cold === scout.forecast.cold[i]) &&
      ration(hull) === ration(scout)
    )
      count.equal++;
    else count.tradeoff++;
  }
}
const totals: Record<string, Counts> = {};
const slices: Record<string, Counts> = {};
let checkpoints = 0;
const examples: Record<
  string,
  { seed: number; roster: CrewRoster; history: string[]; rulesVersion: number }
> = {};
for (const roster of rosters)
  for (const profile of profiles)
    for (const course of courses)
      for (const policy of policies)
        for (let i = 0; i < deals; i++) {
          const seed = Math.imul(i, 2654435761) >>> 0;
          const starting = start(seed, baseline, roster);
          const options = moves(starting);
          const opening = options[i % options.length]?.id;
          assert.ok(opening);
          const run = sail(seed, profile, policy, {
            version: baseline,
            roster,
            course: course.id,
            opening,
          });
          if (run.state.tide !== 8) continue;
          const history = run.history.slice(0, -1);
          const original = history.reduce(play, starting);
          assert.equal(original.phase, "event");
          checkpoints++;
          for (const version of versions) {
            const position: Voyage =
              version === baseline
                ? original
                : history.reduce(play, start(seed, version, roster));
            assert.equal(position.phase, "event");
            const routes = previewRoutes(position);
            if (version === rulesVersion && version !== baseline) {
              assert.deepEqual(
                routes.filter((r) => r.id !== "dive" && r.id !== "hull"),
                previewRoutes(original).filter(
                  (r) => r.id !== "dive" && r.id !== "hull",
                ),
                "Earned routes must preserve their original forecast",
              );
            }
            for (const route of routes) {
              const after = play(position, route.id);
              assert.equal(after.phase, route.forecast.outcome);
              assert.equal(after.hull, route.forecast.hull);
              assert.deepEqual(
                after.crew.map((s) => s.cold),
                route.forecast.cold,
              );
            }
            observe((totals[`${version}:${course.id}`] ??= counts()), routes);
            const hull = routes.find((r) => r.id === "hull"),
              scout = routes.find((r) => r.id === "dive");
            assert.ok(hull && scout);
            const h = hull.forecast.outcome === "won",
              d = scout.forecast.outcome === "won";
            const kind = h
              ? d
                ? "both"
                : "hull-only"
              : d
                ? "scout-only"
                : "neither";
            examples[`${version}:${course.id}:${kind}`] ??= {
              seed,
              roster,
              history,
              rulesVersion: version,
            };
            const dimensions = [
              "profile:" + profile.name,
              "roster:" + roster.join("/"),
              "policy:" + policy,
              "rig:" + (position.rig ?? "none"),
              "brace:" +
                (position.guard === 0
                  ? "0"
                  : position.guard === 1
                    ? "1"
                    : "2+"),
              "swimmer-relief:" +
                position.plays.some((p) => p.swimmerSheltered),
              "prepared:" + Boolean(position.finalePrepared),
              "opening:" + opening,
            ];
            for (const dim of dimensions)
              observe(
                (slices[`${version}:${course.id}:${dim}`] ??= counts()),
                routes,
              );
          }
        }
console.log(
  JSON.stringify(
    {
      baseline,
      versions,
      attempts:
        rosters.length *
        profiles.length *
        courses.length *
        policies.length *
        deals,
      checkpoints,
      examples,
      totals,
      slices,
    },
    null,
    2,
  ),
);
