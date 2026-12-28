import { mimicWarning } from "./mimic-reading.ts";
import type { GameView } from "./model.ts";
import type { Card } from "./model.ts";
import {
  commonWatchForecast,
  watchDangerReading,
  watchReadings,
} from "../watch-reading.ts";

/** The conditional projection stays explicitly conditional, even when the
 * detailed watch notes are closed. Never substitute a guessed bot play. */
export function tableWatch(v: GameView, card?: Card) {
  const projected = commonWatchForecast(
    card?.moves.map(({ id }) => id) ?? [],
    v.watchActions,
  );
  const watch = projected || v.watch;
  if (!watch) return undefined;
  return {
    watch,
    projected: Boolean(projected),
    readings: watchReadings(watch),
    warning: watchDangerReading(
      watch,
      Boolean(projected),
      Object.values(v.watchActions),
    ),
  };
}

/** Persistent toolbar is intentionally limited to the tools that are used in
 * the active decision. The logbook contains all other available surfaces. */
export function tableTools(v: GameView, audioOn: boolean) {
  const tools = [
    {
      panel: "contracts",
      label: "Contracts",
      art: "mast-chart.webp",
      show: v.mode === "setup",
    },
    {
      panel: "journal",
      label: "Journal",
      art: "mast-entries.webp",
      show: v.mode === "setup",
    },
    {
      panel: "chart",
      label: "Chart",
      art: "mast-chart.webp",
      show: Boolean(v.course),
    },
    {
      panel: "entries",
      label: "Entries",
      art: "mast-entries.webp",
      show: v.mode !== "setup" && v.mode !== "join",
    },
    { panel: "rules", label: "Rules", art: "mast-rules.webp", show: true },
    {
      panel: "invites",
      label: "Invites",
      art: "mast-invites.webp",
      show: v.invites.length > 0,
    },
    {
      panel: "audio",
      label: audioOn ? "Sound on" : "Sound off",
      art: audioOn ? "mast-bell.webp" : "mast-bell-muted.webp",
      show: true,
    },
  ] as const;
  return tools.filter(({ show }) => show);
}

// Keep the actionable cue on the horizon. Watch notes retain the full
// narrative, including simultaneous threats and secondary objectives.
export function objective(v: GameView) {
  if (v.practice) return v.practice.hint;
  const tackle = v.sighting?.tackle;
  if (tackle) {
    if (tackle.line && tackle.hook)
      return "Both tools are set. Brace the raft to ease the haul.";
    if (tackle.hook) return "Set the water line to pry it loose.";
    if (tackle.line) return "Rig the raft tackle to pry it loose.";
    return "Rig both tools to pry it loose.";
  }
  const mimic = mimicWarning(
    v,
    v.swimmer === null ? undefined : v.crew[v.swimmer],
  );
  if (mimic && !(v.tide === 8 && v.finalePrepared)) return mimic;
  if (v.sighting?.id === "mimic" && v.sighting.state === "held")
    return "Brace holds off the Mimic this watch.";
  if (v.title === "The glass sea") return v.forecast;
  if (v.clue.includes("→")) return v.clue;
  if (v.tide === 8 && v.clue) return v.clue;
  const threat = v.sighting;
  if (
    threat?.ward &&
    (threat.state === "closing" || threat.state === "following")
  )
    return (
      threat.name +
      " · " +
      threat.detail +
      ". Reach " +
      threat.ward.required +
      " brace or use " +
      threat.counter +
      " on the raft."
    );
  if (threat) return threat.name + " · " + threat.detail;
  return v.forecast;
}
