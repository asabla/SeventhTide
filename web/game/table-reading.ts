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
