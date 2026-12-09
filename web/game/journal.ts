import type { SavedRun } from "../saved-run.ts";
import { charterSettlement } from "../charter-reading.ts";
import {
  characters,
  challengeOutcome,
  isChallenge,
  isCrewRoster,
  isRig,
  isRulesVersion,
  courses,
  rigs,
  defaultRoster,
  coldLimit,
  type ChallengeId,
  type ChallengeOutcome,
  type CrewRoster,
  type CourseId,
  type RigId,
  type Phase,
  type TideResult,
  type WatchRecord,
} from "@seventh-tide/rules";

import { debrief, watchSections, type JournalSection } from "./debrief.ts";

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
  watchHistory?: readonly WatchRecord[];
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
  watches?: JournalSection[];
  findings?: string[];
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
  const account = debrief(
    state.watchHistory ?? [],
    state.crew,
    state.hull,
    state.phase === "won",
  );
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
    ...(account
      ? {
          findings: [
            ...account.thresholds,
            account.alternative || account.margin,
            ...account.related,
          ],
        }
      : {}),
    ...(state.watchHistory?.length
      ? { watches: watchSections(state.watchHistory, state.crew) }
      : {}),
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
      : "Raft lost · fatal cold";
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
      const watches =
        Array.isArray(v.watches) && v.watches.length <= 8
          ? v.watches.flatMap((watch: unknown) =>
              record(watch) &&
              shortText(watch.title) &&
              Array.isArray(watch.notes) &&
              watch.notes.length <= 24 &&
              watch.notes.every(shortText)
                ? [{ title: watch.title, notes: [...watch.notes] as string[] }]
                : [],
            )
          : [];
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
        ...(watches.length ? { watches } : {}),
        ...(Array.isArray(v.findings) &&
        v.findings.length <= 10 &&
        v.findings.every(shortText)
          ? { findings: [...v.findings] as string[] }
          : {}),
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

/** Archived journals remain readable even if they predate structured receipts. */
function groupLog(log: readonly string[]): JournalSection[] {
  const groups: JournalSection[] = [{ title: "Departure", notes: [] }];
  for (const line of log) {
    const boundary = /^(Tide .+?) — (.+)$/.exec(line);
    if (boundary)
      groups.push({
        title: boundary[1] ?? "Watch",
        notes: [boundary[2] ?? line],
      });
    else groups.at(-1)?.notes.push(line);
  }
  return groups.filter(({ notes }) => notes.length);
}

interface CurrentJournal {
  log: readonly string[];
  watchHistory: readonly WatchRecord[];
  crew: readonly { name: string }[];
  report?: VoyageReport | undefined;
}
export function journalSections(
  source: JournalEntry | CurrentJournal,
): JournalSection[] {
  const archived = "outcome" in source;
  const report = archived ? source : source.report;
  const raw = groupLog(source.log);
  const watches = archived
    ? source.watches
    : watchSections(source.watchHistory, source.crew);
  const charter =
    report &&
    charterSettlement(
      report,
      report.roster.map((id) => characters[id]),
    );
  const summary = report
    ? [
        {
          title: reportTitle(report),
          notes: [
            `${report.event} · ${report.choice}`,
            `Hull ${report.hull}/5 · ${report.outcome === "rescued" ? "All three rescued" : "No sailor rescued"}.`,
            ...(charter
              ? [
                  `${charter.name}: ${charter.status.toLowerCase()}. ${charter.detail}`,
                ]
              : []),
            ...(report.rig
              ? [`Permanent fitting: ${rigs[report.rig].name}.`]
              : []),
            report.prepared
              ? "Crossing prepared."
              : "No prepared crossing recorded.",
            ...(report.findings ?? []),
          ],
        },
      ]
    : [];
  if (!watches?.length) return [...summary, ...raw];
  const underway = archived
    ? []
    : raw.filter(
        ({ title }) =>
          title !== "Departure" &&
          !watches.some((watch) => watch.title === title),
      );
  return [
    ...summary,
    ...raw.filter(({ title }) => title === "Departure"),
    ...watches.flatMap((watch) => {
      const narrative = raw.find(({ title }) => title === watch.title);
      const notes =
        narrative?.notes.filter(
          (line) =>
            !line.includes(" played ") && !line.endsWith(" took the line."),
        ) ?? [];
      return [{ ...watch, notes: [...watch.notes, ...notes] }];
    }),
    ...underway,
  ];
}

export function soloJournalId(run: SavedRun) {
  return (
    "solo:" +
    (run.runId ??
      [
        run.seed,
        run.rulesVersion,
        run.roster?.join("-"),
        run.history.join(","),
      ].join(":"))
  );
}
