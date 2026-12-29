import type { RetryMode } from "../shared/voyage-retry.ts";
import {
  isCrewRoster,
  fourSailorVersion,
  isChallenge,
  challengeSeed,
  type ChallengeId,
  isRulesVersion,
  rosterRulesVersion,
  rulesVersion,
  defaultRoster,
  type CrewRoster,
  type RulesVersion,
} from "@seventh-tide/rules";
export interface SavedRun {
  rulesVersion?: RulesVersion;
  runId?: string;
  begun?: true;
  challengeId?: ChallengeId;
  roster?: CrewRoster;
  seed: number;
  history: string[];
}
export function parseSavedRun(saved: string): SavedRun {
  const value: unknown = JSON.parse(saved);
  if (
    typeof value !== "object" ||
    value === null ||
    !("seed" in value) ||
    typeof value.seed !== "number" ||
    !Number.isInteger(value.seed) ||
    value.seed < 0 ||
    value.seed > 0xffffffff ||
    !("history" in value) ||
    !Array.isArray(value.history) ||
    !value.history.every(
      (move: unknown): move is string => typeof move === "string",
    )
  ) {
    throw new Error("Invalid saved voyage.");
  }
  const run: SavedRun = { seed: value.seed, history: value.history };
  if ("rulesVersion" in value) {
    if (
      value.rulesVersion === fourSailorVersion ||
      !isRulesVersion(value.rulesVersion)
    )
      throw new Error("Invalid saved voyage.");
    run.rulesVersion = value.rulesVersion;
  }
  if ("runId" in value) {
    if (typeof value.runId !== "string" || !/^[a-f0-9-]{36}$/.test(value.runId))
      throw new Error("Invalid run identity.");
    run.runId = value.runId;
  }
  if ("begun" in value) {
    if (value.begun !== true) throw new Error("Invalid voyage departure.");
    run.begun = true;
  }
  if ("challengeId" in value) {
    if (
      !isChallenge(value.challengeId) ||
      challengeSeed(value.challengeId, run.rulesVersion ?? 1) !== run.seed ||
      (run.rulesVersion ?? 1) < 30
    )
      throw new Error("Invalid challenge.");
    run.challengeId = value.challengeId;
  }
  if ("roster" in value) {
    if (
      !isCrewRoster(value.roster, run.rulesVersion ?? 1) ||
      (run.rulesVersion ?? 1) < rosterRulesVersion
    )
      throw new Error("Invalid saved voyage crew.");
    run.roster = value.roster;
  }
  return run;
}

/** Create a new run identity without modifying the completed run. A fixed
 * charter owns its seed, so a fresh deal starts without that charter. */
export function repeatSavedRun(run: SavedRun, mode: RetryMode): SavedRun {
  const runId = crypto.randomUUID();
  if (mode === "retry") return { ...run, begun: true, runId, history: [] };
  const random = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
  return {
    rulesVersion,
    roster: run.roster ?? defaultRoster,
    begun: true,
    runId,
    seed: random === run.seed ? (random + 1) >>> 0 : random,
    history: [],
  };
}
