import { finaleIn } from "@seventh-tide/rules";
import type { Cue } from "../sound.ts";
import type { GameView } from "./model.ts";
import { newPublicPlay, newTideResult } from "./motion-plan.ts";
import { stormStage } from "./survival-view.ts";
import { playSeatX, BOARD_CENTER } from "./layout.ts";

export interface PlannedCue {
  cue: Cue;
  delay: number;
  pan?: number;
}

/** A unique public arrival gets a short, seat-specific contact sound. */
export function arrivalDelay(index: number) {
  return Math.min(index, 2) * 0.16;
}

/** The two printed bell orders have distinct audible counterparts. */
export function buoyClueCue(clue: string): Cue | undefined {
  if (clue.startsWith("Two chain knocks")) return "buoy-chain";
  if (clue.startsWith("Bell rings")) return "buoy-echo";
  return undefined;
}

/** Sound follows confirmed public changes, never private card content or polling. */
export function voyageCues(
  previous: GameView | undefined,
  now: GameView,
): PlannedCue[] {
  if (!previous || previous.mode === "join") return [];
  const cues: Cue[] = [];
  const heard: PlannedCue[] = [];
  const changed = now.mode !== previous.mode || now.tide !== previous.tide;
  if (now.error && now.error !== previous.error) cues.push("reject");
  const arrivals = now.plays.filter((play) =>
    newPublicPlay(previous, now, play),
  );
  arrivals
    .filter((play) => play.actor !== now.me)
    .forEach((play, i) => {
      const pan = (playSeatX(now.me, play.actor) - BOARD_CENTER) / 630;
      heard.push({
        cue: play.card ? "flip" : "medallion",
        delay: arrivalDelay(i) + (play.card ? 0.295 : 0.21),
        pan,
      });
    });
  // Include confirmed net-zero exchanges that occurred within one bot batch.
  const deltas = arrivals.flatMap((play) => play.changes);
  if (arrivals.some((play) => play.retained)) cues.push("stow");
  if (arrivals.some((play) => play.pair)) cues.push("rope");
  if (now.creature && arrivals.some((play) => play.luredCreature))
    cues.push(
      now.creature === "maw"
        ? "rope"
        : now.creature === "mimic"
          ? "warmth"
          : "wake-bell",
    );
  if (
    now.hull < previous.hull ||
    deltas.some((d) => d.resource === "hull" && d.amount < 0)
  )
    cues.push("hull-hit");
  if (
    now.hull > previous.hull ||
    deltas.some((d) => d.resource === "hull" && d.amount > 0)
  )
    cues.push("repair");
  if (
    now.brace > previous.brace ||
    deltas.some((d) => d.resource === "brace" && d.amount > 0)
  )
    cues.push("brace");
  if (
    now.crew.some((s, i) => s.cold > (previous.crew[i]?.cold ?? s.cold)) ||
    deltas.some((d) => d.resource === "cold" && d.amount > 0)
  )
    cues.push("cold");
  if (
    now.crew.some((s, i) => s.cold < (previous.crew[i]?.cold ?? s.cold)) ||
    deltas.some((d) => d.resource === "cold" && d.amount < 0)
  )
    cues.push("warmth");
  if (
    now.crew.some(
      (s, i) => s.ration > (previous.crew[i]?.ration ?? s.ration),
    ) ||
    deltas.some((d) => d.resource === "ration" && d.amount > 0)
  )
    cues.push("ration-gain");
  if (
    now.crew.some(
      (s, i) => s.ration < (previous.crew[i]?.ration ?? s.ration),
    ) ||
    deltas.some((d) => d.resource === "ration" && d.amount < 0)
  )
    cues.push("ration-spent");
  const settled = newTideResult(previous, now);
  if (settled?.finalePrepared) cues.push("signal");
  if (now.rig && now.rig !== previous.rig) cues.push("repair", "stow");
  if (settled?.rigUsed)
    cues.push(
      settled.rigUsed === "ribs"
        ? "blocked"
        : settled.rigUsed === "screen"
          ? "shelter"
          : "ration-gain",
    );
  if (settled?.route.kind === "hull" && settled.route.blocked > 0)
    cues.push("blocked");
  if (settled?.raftCold === -1) cues.push("shelter");
  if (settled?.raftCold === 1) cues.push("exposed");
  if (
    now.crew.some(
      (s, i) => s.signal && s.signal !== previous.crew[i]?.signal,
    ) ||
    now.recommendations.some(
      (r, i) => r && r !== previous.recommendations[i],
    ) ||
    now.volunteers.some((seat) => !previous.volunteers.includes(seat))
  )
    cues.push("signal");
  if (changed) {
    if (now.mode === "cards") cues.push("splash");
    else if (
      now.mode === "board" ||
      now.mode === "salvage" ||
      now.mode === "chart" ||
      now.mode === "recover"
    )
      cues.push("turn");
    else if (now.mode === "won") cues.push("victory");
    else if (now.mode === "lost") cues.push("defeat");
  }
  if (previous.pursuit !== now.pursuit) {
    const creatureCue =
      now.creature === "maw"
        ? "iron-maw"
        : now.creature === "mimic"
          ? "lantern-mimic"
          : now.creature === "choir"
            ? "drowned-choir"
            : undefined;
    if (now.pursuit === "closing") cues.push(creatureCue ?? "undertow");
    else if (now.pursuit === "following") cues.push(creatureCue ?? "wake");
    else if (now.pursuit === "drawn-off" && !now.creature)
      cues.push("wake-bell");
  }
  const buoy = buoyClueCue(now.clue);
  if (
    buoy &&
    (now.mode === "cards" || now.mode === "event") &&
    (previous.tide !== now.tide ||
      previous.clue !== now.clue ||
      (previous.mode !== "cards" && previous.mode !== "event"))
  )
    cues.push(buoy);
  if (changed && now.mode === "board" && now.tide === 6) cues.push("approach");
  const stage = stormStage(now);
  if (changed && now.mode === "board" && previous.tide !== now.tide) {
    if (stage === "storm" && stormStage(previous) === "open")
      cues.push("storm-rise");
    if (stage === "breakers") cues.push("breaker-swell");
    if (stage === "crossing") cues.push("crossing-bell");
    if ((stage === "crossing" || stage === "breakers") && finaleIn(now))
      cues.push(
        now.course === "course-wreck"
          ? "finale-cable"
          : now.course === "course-refuge"
            ? "finale-signal"
            : "finale-current",
      );
  }
  if (changed && now.mode === "event" && now.tide >= 7 && stage !== "breakers")
    cues.push("reef");
  if (now.clue === "Safe channel marked" && previous.clue !== now.clue)
    cues.push("channel");
  const start = heard.length ? 0.58 : 0;
  return [
    ...heard,
    ...[...new Set(cues)].map((cue, i) => ({ cue, delay: start + i * 0.16 })),
  ];
}
