import type { Cue } from "../sound.ts";
import type { GameView } from "./model.ts";

export interface PlannedCue {
  cue: Cue;
  delay: number;
}

/** Sound follows confirmed public changes, never private card content or polling. */
export function voyageCues(
  previous: GameView | undefined,
  now: GameView,
): PlannedCue[] {
  if (!previous || previous.mode === "join") return [];
  const cues: Cue[] = [];
  const changed = now.mode !== previous.mode || now.tide !== previous.tide;
  if (now.error && now.error !== previous.error) cues.push("reject");
  const arrivals = now.plays.filter(
    (play) =>
      !previous.plays.some(
        (old) =>
          old.actor === play.actor &&
          old.id === play.id &&
          previous.tide === now.tide,
      ),
  );
  if (arrivals.some((play) => play.actor !== now.me)) cues.push("drop");
  if (now.hull < previous.hull) cues.push("hull-hit");
  else if (now.hull > previous.hull) cues.push("repair");
  else if (now.brace > previous.brace) cues.push("brace");
  if (now.crew.some((s, i) => s.cold > (previous.crew[i]?.cold ?? s.cold)))
    cues.push("cold");
  else if (
    now.crew.some((s, i) => s.ration !== (previous.crew[i]?.ration ?? s.ration))
  )
    cues.push("ration");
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
      now.mode === "recover"
    )
      cues.push("turn");
    else if (now.mode === "won") cues.push("victory");
    else if (now.mode === "lost") cues.push("defeat");
  }
  if (previous.pursuit !== now.pursuit) {
    if (now.pursuit === "closing") cues.push("undertow");
    else if (now.pursuit === "following") cues.push("wake");
    else if (now.pursuit === "drawn-off") cues.push("wake-bell");
  }
  if (changed && now.mode === "event" && now.title === "The bell buoy")
    cues.push(now.clue.startsWith("Two") ? "buoy-chain" : "buoy-echo");
  if (changed && now.mode === "board" && now.tide === 6) cues.push("approach");
  if (changed && now.mode === "event" && now.tide === 7) cues.push("reef");
  if (now.clue === "Safe channel marked" && previous.clue !== now.clue)
    cues.push("channel");
  return [...new Set(cues)].map((cue, i) => ({ cue, delay: i * 0.19 }));
}
