import { playReceiptPlace, WATCH_RESULT_X } from "../layout.ts";
import {
  SETTLEMENT_HOLD_MS,
  showPlayReceipts,
  showWatchResult,
  type publicArrivals,
} from "../motion-plan.ts";
import { changeText, type GameView } from "../model.ts";
import { gold, ivory, text, wrap } from "./ink.ts";
import { cut } from "./stock.ts";
import type { Table } from "./table.ts";

export interface Reveal {
  start: number;
  arrivals: ReturnType<typeof publicArrivals>;
}
const revealTime = 3400;

// The previous watch is always available in the book. Never cover the
// actual decision or replace the forecast with provisional values.
export function revealPlays(
  t: Table,
  v: GameView,
  { start, arrivals }: Reveal,
) {
  if (t.clock - start >= revealTime || !showPlayReceipts(v)) return;
  for (const p of v.plays) {
    const actor = v.crew[p.actor];
    if (!actor) continue;
    const timing = arrivals.find((a) => a.play.actor === p.actor)?.timing;
    const place = playReceiptPlace(v.me, p.actor),
      { w, h } = place;
    t.add({
      id: "impact" + p.actor,
      ...place,
      paint(g) {
        cut(g, w, h, "#0b2227f0");
        text(
          g,
          actor.name + " · " + p.name,
          w / 2,
          23,
          w - 20,
          24,
          gold,
          "small",
        );
        wrap(
          g,
          p.changes.map((d) => changeText(v, d)).join(" · ") || "Played",
          w / 2,
          61,
          w - 24,
          21,
          ivory,
          2,
          "center",
          "small",
        );
      },
      animate(f, time) {
        const age = t.clock - start;
        if (!time) {
          if (age >= revealTime) f.opacity = 0;
          return;
        }
        const appear = Math.max(
          0,
          Math.min(1, (age - (timing?.contact ?? 0)) / 130),
        );
        const strike = Math.max(0, age - (timing?.impact ?? 0));
        f.opacity *= Math.max(0, Math.min(appear, (revealTime - age) / 400));
        f.y +=
          18 * (1 - appear) - Math.sin(Math.PI * Math.min(1, strike / 220)) * 7;
      },
    });
  }
}
export function watchResult(t: Table, v: GameView, start: number) {
  const bill = v.receipt;
  if (!bill || !showWatchResult(v) || t.clock - start >= SETTLEMENT_HOLD_MS)
    return;
  t.add({
    id: "summary",
    x: WATCH_RESULT_X,
    y: 640,
    w: 650,
    h: 98,
    paint(g) {
      cut(g, 650, 98, "#0b2227f0");
      text(
        g,
        [
          v.result?.choice ?? "Last watch",
          "Hull " + bill.opening.hull + " → " + bill.after.hull,
        ].join("   /   "),
        325,
        28,
        600,
        26,
        gold,
      );
      const cold = v.crew.map(
        (s, i) =>
          s.name +
          " " +
          bill.opening.crew[i]?.cold +
          " → " +
          bill.after.crew[i]?.cold,
      );
      text(
        g,
        "Cold    " + cold.join("     "),
        325,
        66,
        588,
        26,
        ivory,
        "small",
      );
    },
    animate(f, time) {
      const age = t.clock - start;
      f.opacity *= time
        ? Math.max(0, Math.min(1, age / 140, (SETTLEMENT_HOLD_MS - age) / 340))
        : Number(age < SETTLEMENT_HOLD_MS);
    },
  });
}
