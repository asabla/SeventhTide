import { endingPlan, newEnding } from "./ending-plan.ts";
import { finaleIn, type ResourceChange } from "@seventh-tide/rules";
import type { Cue } from "../sound.ts";
import type { GameView } from "./model.ts";
import {
  publicArrivals,
  showPlayReceipts,
  showWatchResult,
  newTideResult,
  settlementImpacts,
  settlementTiming,
  RESOURCE_IMPACT_STAGGER_MS,
} from "./motion-plan.ts";
import { creatureReaction, confirmedCreatureImpact } from "./encounter-view.ts";
import { stormStage } from "./survival-view.ts";
import {
  handPlaces,
  playReceiptPlace,
  WATCH_RESULT_X,
  BOARD_CENTER,
} from "./layout.ts";

export interface PlannedCue {
  cue: Cue;
  delay: number;
  pan?: number;
}

/** A confirmed resource impact has its own material voice. */
function impactCue(change: ResourceChange): Cue {
  switch (change.resource) {
    case "hull":
      return change.amount > 0 ? "repair" : "hull-hit";
    case "brace":
      return change.amount > 0 ? "brace" : "rope";
    case "cold":
      return change.amount > 0 ? "cold" : "warmth";
    case "ration":
      return change.amount > 0 ? "ration-gain" : "ration-spent";
    default:
      throw new Error("Unknown resource impact.");
  }
}

// Keep some sound in both ears, even for the outermost tag.
export function panAt(x = BOARD_CENTER) {
  return (x - BOARD_CENTER) / (BOARD_CENTER * 1.2);
}

/** A drag can start on an already lifted tag. Only a change of grip sounds. */
export function selectionCue(
  v: GameView,
  previous: string,
  next: string,
): PlannedCue | undefined {
  if (previous === next) return undefined;
  if (v.mode === "cards") {
    const index = v.hand.findIndex((card) => card.key === (next || previous));
    const place = handPlaces(v.hand.length)[index];
    if (place)
      return {
        cue: next ? "tag-lift" : "tag-return",
        delay: 0,
        pan: panAt(place.x),
      };
  }
  return next ? { cue: "lift", delay: 0 } : undefined;
}

// Public plays hang on the right while waiting. At course selection their
// receipts move left. Keep cues centered when no receipt is displayed.
function playPan(v: GameView, actor: number) {
  if (showPlayReceipts(v)) return panAt(playReceiptPlace(v.me, actor).x);
  if (v.mode === "cards" && !v.moves.length) {
    const index = v.plays.findIndex((p) => p.actor === actor);
    return panAt(handPlaces(v.plays.length)[index]?.x);
  }
  return 0;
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
  const batch = publicArrivals(previous, now);
  const arrivals = batch.map(({ play }) => play);
  const impactVoices: PlannedCue[] = [];
  for (const { play: arrival, timing } of batch) {
    const pan = playPan(now, arrival.actor);
    if (arrival.actor !== now.me) {
      heard.push({
        cue: arrival.card ? "flip" : "medallion",
        delay: timing.contact / 1000,
        pan,
      });
    }
    arrival.changes.forEach((change, i) => {
      if (change.amount)
        impactVoices.push({
          cue: impactCue(change),
          delay: (timing.impact + i * RESOURCE_IMPACT_STAGGER_MS) / 1000,
          pan,
        });
    });
  }
  const settled = newTideResult(previous, now);
  if (settled) {
    const pan = showWatchResult(now) ? panAt(WATCH_RESULT_X) : 0;
    heard.push({ cue: "rope", delay: 0, pan });
    settlementImpacts(previous, now).forEach((change, index) => {
      impactVoices.push({
        cue: impactCue(change),
        delay: settlementTiming(index).impact / 1000,
        pan,
      });
    });
  }
  const impacts = new Set(impactVoices.map(({ cue }) => cue));
  const deltas = arrivals.flatMap((play) => play.changes);
  if (arrivals.some((play) => play.retained)) cues.push("stow");
  if (arrivals.some((play) => play.pair)) cues.push("rope");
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
  const attack = settled && confirmedCreatureImpact(settled);
  if (attack) cues.push(impactCue(attack));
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
    else if (now.mode === "won" || now.mode === "lost") {
      if (!now.report) cues.push(now.mode === "won" ? "victory" : "defeat");
      else if (newEnding(previous, now)) {
        const plan = endingPlan(
          now.mode === "won",
          now.hull,
          now.crew.map((p) => p.cold),
        );
        heard.push({ cue: plan.cue, delay: 0.72, pan: 0.05 });
      }
    }
  }
  // The false lamp answers from the starboard rail.
  const reaction = creatureReaction(previous, now);
  if (reaction)
    heard.push({
      cue: reaction.cue,
      delay: reaction.delay / 1000,
      pan: reaction.id === "mimic" ? 0.55 : 0,
    });
  if (!now.creature && previous.pursuit !== now.pursuit) {
    if (now.pursuit === "closing") cues.push("undertow");
    else if (now.pursuit === "following") cues.push("wake");
    else if (now.pursuit === "drawn-off") cues.push("wake-bell");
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
  const ordinary = [...new Set(cues)]
    .filter((cue) => !impacts.has(cue) && cue !== reaction?.cue)
    .map((cue, i) => ({ cue, delay: start + i * 0.16 }));
  return [...heard, ...impactVoices, ...ordinary].toSorted(
    (a, b) => a.delay - b.delay,
  );
}
