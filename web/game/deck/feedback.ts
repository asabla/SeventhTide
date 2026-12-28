import { mimicResult } from "../mimic-reading.ts";
import { playReceiptPlace, WATCH_RESULT_X, WATCH_FOOTER_Y } from "../layout.ts";
import {
  SETTLEMENT_HOLD_MS,
  showPlayReceipts,
  showWatchResult,
  type publicArrivals,
} from "../motion-plan.ts";
import { image, stretch, shade } from "../raft/pieces.ts";
import { equipmentKey, toolKey, changeText, type GameView } from "../model.ts";
import { type Brush, gold, ivory, text } from "./ink.ts";

import type { Table } from "./table.ts";

export interface Reveal {
  start: number;
  arrivals: ReturnType<typeof publicArrivals>;
}
const revealTime = 3400;

function summaryPlate(g: Brush, w: number, h: number) {
  g.save();
  g.beginPath();
  g.roundRect(0, 0, w, h, 12);
  g.clip();
  g.fillStyle = "#051317";
  g.fillRect(0, 0, w, h);
  stretch(g, "abyss-verdigris.webp", w, h);
  g.fillStyle = "#041416b8";
  g.fillRect(0, 0, w, h);
  g.lineWidth = 2;
  g.strokeStyle = "#b69153";
  g.beginPath();
  g.roundRect(4, 4, w - 8, h - 8, 9);
  g.stroke();
  g.restore();
}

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
        shade(g, w, h);
        image(
          g,
          p.card ? equipmentKey(p.card, v.swimmer === p.actor) : toolKey(p.id),
          8,
          20,
          73,
          h - 40,
          7,
        );
        // Each line keeps an actor, value and resource together. Pair
        // changes can add more than two readings to one play.
        const changes = p.changes.map((d) => changeText(v, d));
        if (!changes.length) changes.push("Played");
        const split = Math.ceil(changes.length / 2);
        const rows = [changes.slice(0, split), changes.slice(split)].filter(
          (row) => row.length,
        );
        text(
          g,
          actor.name +
            (p.card ? " played " : " used ") +
            p.name +
            (p.retained ? " · kept" : "") +
            (p.pair ? " · pair" : ""),
          91,
          27,
          w - 97,
          28,
          gold,
          "small",
          "left",
        );
        rows.forEach((row, i) =>
          text(
            g,
            row.join(" · "),
            91,
            rows.length === 1 ? 72 : 58 + i * 29,
            w - 98,
            27,
            ivory,
            "small",
            "left",
          ),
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
          155 * (1 - appear) +
          99 * (1 - Math.min(1, (revealTime - age) / 380)) -
          Math.sin(Math.PI * Math.min(1, strike / 220)) * 7;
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
    y: WATCH_FOOTER_Y,
    w: 650,
    h: 98,
    paint(g) {
      summaryPlate(g, 650, 98);
      text(
        g,
        [
          mimicResult(v) || v.result?.choice || "Last watch",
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
