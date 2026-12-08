import {
  coldLimit,
  rigs,
  tideName,
  type WatchRecord,
  type ResourceChange,
} from "@seventh-tide/rules";
import { signedDelta, watchReceiptReadings } from "../watch-receipt.ts";

export interface JournalSection {
  title: string;
  notes: string[];
}

export function sailorEnding(rescued: boolean, cold: number) {
  return {
    status: rescued ? "Ashore" : "Not rescued",
    condition: cold >= coldLimit ? "Fatal cold" : "Below cold limit",
  };
}

function changeReading(
  change: ResourceChange,
  crew: readonly { name: string }[],
) {
  return `${change.sailor === null ? "Raft" : (crew[change.sailor]?.name ?? "Sailor")} ${signedDelta(change.amount)} ${change.resource}`;
}

export function watchSections(
  history: readonly WatchRecord[],
  crew: readonly { name: string }[],
): JournalSection[] {
  return history.map(({ result, receipt, plays }) => {
    const reading = watchReceiptReadings(receipt, result, crew);
    return {
      title: tideName(result.tide),
      notes: [
        `${result.event} · ${crew[result.swimmer]?.name ?? "Swimmer"} took the line.`,
        ...plays.map(
          (play) =>
            `${crew[play.actor]?.name ?? "Sailor"} played ${play.name}. ${play.changes.map((change) => changeReading(change, crew)).join(" · ") || "No resource change."}`,
        ),
        `Course: ${result.choice}. ${reading.hullSettlement}.`,
        ...reading.rows.map(
          (row) =>
            `${row.name}: cold ${row.openingCold} → ${row.afterCold} · ration ${row.openingRation} → ${row.afterRation}.`,
        ),
        ...reading.details.map(({ text }) => text),
        ...(result.route.kind === "haul-locker" && result.route.stowed
          ? [`Stowed ${result.route.find}.`]
          : []),
        ...(result.route.kind === "cut-gear" && result.route.severed
          ? ["One equipment card cut loose."]
          : []),
      ],
    };
  });
}

export function debrief(
  history: readonly WatchRecord[],
  crew: readonly { name: string; cold: number }[],
  hull: number,
  rescued: boolean,
) {
  const watch = history.at(-1);
  if (!watch) return null;
  const { result, receipt, plays, survivingCourses } = watch;
  const { opening, before, after } = receipt;
  const critical = crew.flatMap((s, i) => (s.cold >= coldLimit ? [i] : []));
  const thresholds = [
    ...(hull === 0
      ? [`Hull ${opening.hull} → ${before.hull} → ${after.hull} (raft lost)`]
      : []),
    ...critical.map(
      (seat) =>
        `${crew[seat]?.name}: cold ${opening.crew[seat]?.cold} → ${before.crew[seat]?.cold} → ${after.crew[seat]?.cold} (fatal)`,
    ),
  ];
  const relevant = plays.flatMap((play) => {
    const changes = play.changes.filter(
      (change) =>
        (hull === 0 && change.resource === "hull" && change.amount < 0) ||
        (change.resource === "cold" &&
          change.sailor !== null &&
          critical.includes(change.sailor) &&
          change.amount > 0),
    );
    return changes.length
      ? [
          `${crew[play.actor]?.name} · ${play.name}: ${changes.map((change) => changeReading(change, crew)).join(", ")}`,
        ]
      : [];
  });
  const previous = history
    .slice(0, -1)
    .flatMap(({ result: priorResult, receipt: priorReceipt }) => {
      const costs = [
        ...(hull === 0 && priorReceipt.before.hull > priorReceipt.after.hull
          ? [`hull ${priorReceipt.before.hull} → ${priorReceipt.after.hull}`]
          : []),
        ...critical.flatMap((seat) => {
          const a = priorReceipt.before.crew[seat]?.cold ?? 0;
          const b = priorReceipt.after.crew[seat]?.cold ?? 0;
          return b > a ? [`${crew[seat]?.name} cold ${a} → ${b}`] : [];
        }),
      ];
      return costs.length
        ? [
            `${tideName(priorResult.tide)} · ${priorResult.choice}: ${costs.join(", ")}`,
          ]
        : [];
    });
  const preparation = history.flatMap(
    ({ result: priorResult, plays: priorPlays }) => [
      ...(priorResult.finalePrepared
        ? [`${tideName(priorResult.tide)} · Crossing prepared`]
        : []),
      ...(priorResult.route.kind === "haul-locker" &&
      priorResult.route.rigFitted
        ? [
            `${tideName(priorResult.tide)} · Fitted ${rigs[priorResult.route.rigFitted].name}`,
          ]
        : []),
      ...priorPlays.flatMap((play) =>
        play.pair || play.luredCreature || play.markedChannel
          ? [
              `${tideName(priorResult.tide)} · ${crew[play.actor]?.name} ${play.pair ? "completed a paired play" : play.luredCreature ? "drew the creature away" : "marked the channel"}`,
            ]
          : [],
      ),
    ],
  );
  if (
    rescued &&
    history.some(({ result: priorResult }) => priorResult.finalePrepared)
  )
    preparation.push(
      result.route.kind === "finale"
        ? "The crew used the prepared crossing."
        : "The crew survived without using its prepared crossing.",
    );
  return {
    title: `${tideName(result.tide)} · ${result.event}`,
    course: result.choice,
    thresholds,
    alternative: rescued
      ? ""
      : survivingCourses.length
        ? `A surviving course was available at settlement: ${survivingCourses.join(" / ")}.`
        : "No legal course could save all three after the crew played.",
    related: rescued
      ? preparation.slice(-3)
      : [...previous.slice(-2), ...relevant].slice(-3),
    margin: rescued
      ? `${hull}/5 hull · ${coldLimit - Math.max(...crew.map((s) => s.cold))} cold from the limit`
      : "",
  };
}
