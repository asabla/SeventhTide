import {
  isCrewRoster,
  isChallenge,
  challengeSeed,
  type ChallengeId,
  isRulesVersion,
  rosterRulesVersion,
  type CrewRoster,
  type RulesVersion,
} from "@seventh-tide/rules";
export interface SavedRun {
  rulesVersion?: RulesVersion;
  runId?: string;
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
    if (!isRulesVersion(value.rulesVersion))
      throw new Error("Invalid saved voyage.");
    run.rulesVersion = value.rulesVersion;
  }
  if ("runId" in value) {
    if (typeof value.runId !== "string" || !/^[a-f0-9-]{36}$/.test(value.runId))
      throw new Error("Invalid run identity.");
    run.runId = value.runId;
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
