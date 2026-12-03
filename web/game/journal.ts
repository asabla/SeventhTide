import {
  challengeOutcome,
  isChallenge,
  isCrewRoster,
  isRig,
  isRulesVersion,
  courses,
  defaultRoster,
  coldLimit,
  type ChallengeId,
  type ChallengeOutcome,
  type CrewRoster,
  type CourseId,
  type RigId,
  type Phase,
  type TideResult,
} from "@seventh-tide/rules";

const key = "seventh-tide-journal-v1";
const limit = 36;
export type VoyageOutcome = "rescued" | "cold" | "hull" | "both";
interface ReportSource {
  rulesVersion?: number | undefined;
  roster?: CrewRoster | undefined;
  phase: Phase;
  course?: CourseId | undefined;
  rig?: RigId | undefined;
  hull: number;
  tide: number;
  crew: readonly { name: string; cold: number; food: number }[];
  channelMarked?: boolean | undefined;
  finalePrepared?: true | undefined;
  tideResult: TideResult | null;
  log: readonly string[];
}
export interface VoyageReport {
  rulesVersion: number;
  roster: CrewRoster;
  outcome: VoyageOutcome;
  hull: number;
  watch: number;
  cold: number[];
  ration: number[];
  course?: CourseId;
  rig?: RigId;
  channel: boolean;
  prepared: boolean;
  event: string;
  choice: string;
  challengeId?: ChallengeId;
  challengeStatus?: ChallengeOutcome;
  log: string[];
}
export interface JournalEntry extends VoyageReport {
  id: string;
  time: number;
  mode: "solo" | "crew";
}
export function reportVoyage(
  state: ReportSource,
  challengeId?: ChallengeId,
): VoyageReport | undefined {
  if (state.phase !== "won" && state.phase !== "lost") return undefined;
  const cold = state.crew.map((s) => s.cold);
  const lostCold = cold.some((c) => c >= coldLimit);
  const outcome =
    state.phase === "won"
      ? "rescued"
      : state.hull === 0
        ? lostCold
          ? "both"
          : "hull"
        : "cold";
  return {
    rulesVersion: state.rulesVersion ?? 1,
    roster: state.roster ?? defaultRoster,
    outcome,
    hull: state.hull,
    watch: state.tide,
    cold,
    ration: state.crew.map((s) => s.food),
    ...(state.course ? { course: state.course } : {}),
    ...(state.rig ? { rig: state.rig } : {}),
    channel: Boolean(state.channelMarked),
    prepared: Boolean(state.finalePrepared),
    event: state.tideResult?.event ?? "The open sea",
    choice: state.tideResult?.choice ?? "Voyage ended",
    ...(challengeId
      ? { challengeId, challengeStatus: challengeOutcome(challengeId, state) }
      : {}),
    log: state.log.slice(-180),
  };
}
export function reportTitle(report: VoyageReport) {
  if (report.outcome === "rescued")
    return report.hull === 1 || report.cold.some((c) => c === 4)
      ? "A narrow rescue"
      : "All hands ashore";
  return report.outcome === "cold"
    ? "Lost to cold"
    : report.outcome === "hull"
      ? "The raft broke"
      : "The raft and crew were lost";
}
const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;
const integer = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max;
const triple = (v: unknown): v is number[] =>
  Array.isArray(v) && v.length === 3 && v.every((x) => integer(x, 0, 1000));
const shortText = (v: unknown): v is string =>
  typeof v === "string" && v.length <= 1000;
export function parseJournal(raw: string): JournalEntry[] {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const entries: JournalEntry[] = [];
    for (const v of value) {
      if (
        !record(v) ||
        typeof v.id !== "string" ||
        v.id.length > 4096 ||
        !integer(v.time, 0, 8_640_000_000_000_000) ||
        (v.mode !== "solo" && v.mode !== "crew") ||
        !isRulesVersion(v.rulesVersion) ||
        !isCrewRoster(v.roster, v.rulesVersion) ||
        (v.outcome !== "rescued" &&
          v.outcome !== "cold" &&
          v.outcome !== "hull" &&
          v.outcome !== "both") ||
        !integer(v.hull, 0, 5) ||
        !integer(v.watch, 1, 8) ||
        !triple(v.cold) ||
        !triple(v.ration) ||
        typeof v.channel !== "boolean" ||
        typeof v.prepared !== "boolean" ||
        !shortText(v.event) ||
        !shortText(v.choice) ||
        !Array.isArray(v.log) ||
        v.log.length > 180 ||
        !v.log.every(shortText)
      )
        continue;
      const course = courses.find((c) => c.id === v.course)?.id;
      const rig = isRig(v.rig) ? v.rig : undefined;
      const id = isChallenge(v.challengeId) ? v.challengeId : undefined;
      entries.push({
        id: v.id,
        time: v.time,
        mode: v.mode,
        rulesVersion: v.rulesVersion,
        roster: v.roster,
        outcome: v.outcome,
        hull: v.hull,
        watch: v.watch,
        cold: [...v.cold],
        ration: [...v.ration],
        channel: v.channel,
        prepared: v.prepared,
        event: v.event,
        choice: v.choice,
        log: [...v.log],
        ...(course ? { course } : {}),
        ...(rig ? { rig } : {}),
        ...(id &&
        (v.challengeStatus === "met" || v.challengeStatus === "failed")
          ? { challengeId: id, challengeStatus: v.challengeStatus }
          : {}),
      });
    }
    return entries.slice(0, limit);
  } catch {
    return [];
  }
}
export function mergeJournal(
  entries: readonly JournalEntry[],
  entry: JournalEntry,
) {
  return [entry, ...entries.filter((e) => e.id !== entry.id)].slice(0, limit);
}
export function readJournal(): JournalEntry[] {
  try {
    return parseJournal(localStorage.getItem(key) ?? "[]");
  } catch {
    return [];
  }
}
export function saveJournal(entries: readonly JournalEntry[]) {
  try {
    localStorage.setItem(key, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}
