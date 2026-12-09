import assert from "node:assert/strict";
import {
  courses,
  gripTool,
  wakeTool,
  manualCounter,
  courseCreature,
  defaultRoster,
  moves,
  play,
  previewRoutes,
  start,
  rulesVersion,
  isRulesVersion,
  underRaft,
  secondWake,
  reefPursuit,
  seaPursuit,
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
type Counter = "grip" | "wake" | "pursuit" | "crossing";
function counter(s: Voyage): Counter | undefined {
  if (underRaft(s)) return "grip";
  if (secondWake(s)) return "wake";
  if (reefPursuit(s)) return "crossing";
  if (seaPursuit(s)) return "pursuit";
  return undefined;
}
function availability(s: Voyage, kind: Counter) {
  assert.equal(s.phase, "cards");
  const legal = moves(s);
  const ruleVersion = s.rulesVersion ?? 1;
  const has = (
    water: boolean,
    predicate: (card: NonNullable<(typeof legal)[number]["card"]>) => boolean,
  ) =>
    legal.some(
      (m) => m.card && (m.actor === s.swimmer) === water && predicate(m.card),
    );
  if (kind === "grip")
    return (
      (has(true, (card) => gripTool(ruleVersion, card, true)) ||
        legal.some(
          (m) =>
            m.actor === s.swimmer &&
            manualCounter(ruleVersion, m.id.split("-")[0] ?? "", true),
        )) &&
      has(false, (card) => gripTool(ruleVersion, card, false))
    );
  if (kind === "wake")
    return (
      has(false, (card) => wakeTool(ruleVersion, card, false)) ||
      legal.some(
        (m) =>
          m.actor !== s.swimmer &&
          manualCounter(ruleVersion, m.id.split("-")[0] ?? "", false),
      )
    );
  return has(
    false,
    (card) => card === (courseCreature(s.course)?.counter ?? "bell"),
  );
}
function counts() {
  return {
    boards: 0,
    possibleAnySeat: 0,
    assignedPossible: 0,
    committed: 0,
    reached: 0,
    available: 0,
    chosen: 0,
    heldAtEnd: 0,
    creatureCold: 0,
    creatureHull: 0,
    creatureRation: 0,
    allFatal: 0,
    offeredSurvival: 0,
    losses: { hull: 0, cold: 0, hullAndCold: 0, rescue: 0 },
    seatByIdentity: {} as Record<
      string,
      { assigned: number; possible: number }
    >,
  };
}
const totals: Record<string, ReturnType<typeof counts>> = {};
let voyages = 0;
const examples: Record<
  string,
  {
    seed: number;
    roster: CrewRoster;
    rulesVersion: number;
    history: string[];
    boarding: string[];
    route: string;
  }
> = {};
const endings = { hull: 0, cold: 0, hullAndCold: 0, rescue: 0 };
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
            course: course.id,
            opening,
          });
          voyages++;
          endings[voyageEnding(run.state)]++;
          let boardIndex = 0;
          for (const [index, id] of run.history.entries()) {
            if (state.phase === "board") boardIndex = index;
            const kind = counter(state);
            const next = play(state, id);
            if (kind) {
              const dimensions = [
                kind,
                kind + ":" + course.id,
                kind + ":roster:" + roster.join("/"),
                kind + ":policy:" + policy,
                kind + ":profile:" + profile.name,
              ];
              const assignment =
                state.phase === "board"
                  ? {
                      any: moves(state).some((m) =>
                        availability(play(state, m.id), kind),
                      ),
                      assigned: availability(next, kind),
                    }
                  : undefined;
              const routes =
                state.phase === "event" ? previewRoutes(state) : [];
              const special =
                kind === "grip"
                  ? "pry"
                  : kind === "wake"
                    ? "decoy"
                    : kind === "crossing"
                      ? "echo-crossing"
                      : undefined;
              const offered = routes.find((r) => r.id === special);
              if (
                offered &&
                special &&
                ((kind === "grip" &&
                  state.plays.some(
                    (p) =>
                      p.card === "anchor" ||
                      p.card === "block" ||
                      p.id.startsWith("sound-"),
                  )) ||
                  (kind === "wake" &&
                    state.plays.some(
                      (p) => p.card === "iron" || p.id.startsWith("lash-"),
                    )))
              ) {
                examples[kind + ":" + course.id] ??= {
                  seed,
                  roster,
                  rulesVersion: version,
                  history: run.history.slice(0, index),
                  boarding: run.history.slice(0, boardIndex),
                  route: special,
                };
              }
              for (const key of dimensions) {
                const count = (totals[key] ??= counts());
                if (state.phase === "board") {
                  count.boards++;
                  assert.ok(assignment);
                  count.possibleAnySeat += Number(assignment.any);
                  assert.ok(next.swimmer !== null);
                  const possible = assignment.assigned;
                  count.assignedPossible += Number(possible);
                  const identity = roster[next.swimmer];
                  assert.ok(identity);
                  const row = (count.seatByIdentity[identity] ??= {
                    assigned: 0,
                    possible: 0,
                  });
                  row.assigned++;
                  row.possible += Number(possible);
                }
                if (state.phase === "cards" && next.phase === "event") {
                  count.committed++;
                  count.available += Number(
                    kind === "grip"
                      ? moves(next).some((m) => m.id === "pry")
                      : kind === "wake"
                        ? moves(next).some((m) => m.id === "decoy")
                        : kind === "crossing"
                          ? moves(next).some((m) => m.id === "echo-crossing")
                          : seaPursuit(next) === "drawn-off",
                  );
                }
                if (state.phase === "event") {
                  count.reached++;
                  count.offeredSurvival += Number(
                    offered?.forecast.outcome === "won" ||
                      offered?.forecast.outcome === "board" ||
                      offered?.forecast.outcome === "recover",
                  );
                  count.chosen += Number(
                    special === id ||
                      (kind === "pursuit" && seaPursuit(state) === "drawn-off"),
                  );
                  count.allFatal += Number(
                    routes.every((r) => r.forecast.outcome === "lost"),
                  );
                  count.heldAtEnd += Number(Boolean(next.creatureFollowing));
                  count.creatureHull += next.tideResult?.pursuitHull ?? 0;
                  count.creatureCold += next.tideResult?.pursuitCold ?? 0;
                  count.creatureRation += next.tideResult?.pursuitRation ?? 0;
                  count.losses[voyageEnding(run.state)]++;
                }
              }
            }
            state = next;
          }
          assert.deepEqual(state, run.state);
        }
console.log(
  JSON.stringify(
    { version, deals, voyages, endings, totals, examples },
    null,
    2,
  ),
);
