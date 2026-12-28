import { playReceiptPlace, RAIL } from "../layout.ts";
import {
  RESOURCE_IMPACT_STAGGER_MS,
  SETTLEMENT_HOLD_MS,
  type publicArrivals,
} from "../motion-plan.ts";
import { changeText, type GameView } from "../model.ts";
import {
  danger,
  gold,
  ivory,
  picture,
  teal,
  text,
  wrap,
  type Brush,
} from "./ink.ts";
import { dial } from "./engraving.ts";
import type { Table } from "./table.ts";

export interface Reveal {
  start: number;
  arrivals: ReturnType<typeof publicArrivals>;
}
const revealTime = 3400;

function shade(g: Brush, w: number, h: number) {
  g.save();
  g.scale(1, h / w);
  const ink = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  ink.addColorStop(0, "#011114fa");
  ink.addColorStop(0.68, "#011114c4");
  ink.addColorStop(1, "#01111400");
  g.fillStyle = ink;
  g.fillRect(0, 0, w, w);
  g.restore();
}

// Show a confirmed change on the instrument itself. Several public plays
// can hit the same dial. Keep both impacts even when their net change is zero.
function strike(
  t: Table,
  id: string,
  resource: "hull" | "brace",
  amount: number,
  at: number,
) {
  const pos = RAIL[resource];
  t.add({
    id,
    ...pos,
    w: 152,
    h: 152,
    cache: String(amount),
    paint(g) {
      const tint = amount > 0 ? teal : danger;
      g.beginPath();
      g.arc(76, 76, 54, 0, Math.PI * 2);
      g.shadowColor = tint;
      g.shadowBlur = 14;
      g.strokeStyle = tint;
      g.lineWidth = 5;
      g.stroke();
    },
    animate(f, time) {
      const progress = (time - at) / 540;
      if (!time || progress < 0 || progress >= 1) {
        f.opacity = 0;
        return;
      }
      f.opacity *= (1 - progress) ** 2;
      f.w = f.h = 152 + progress * 36;
    },
  });
}

export function revealPlays(
  t: Table,
  v: GameView,
  { start, arrivals }: Reveal,
) {
  if (t.clock - start >= revealTime) return;
  const compact = v.helmAway || v.assistSeats.length > 0;
  const gauges =
    v.requirements.filter((r) => r.route && r.state === "locked").length < 2;
  for (const p of v.plays) {
    const actor = v.crew[p.actor];
    if (!actor) continue;
    const timing = arrivals.find((a) => a.play.actor === p.actor)?.timing;
    const changes = p.changes.map((delta) => changeText(v, delta));
    const place = playReceiptPlace(v.me, p.actor, compact);
    const { w, h } = place;
    t.add({
      id: "impact" + p.actor,
      ...place,
      paint(g) {
        shade(g, w, h);
        dial(g, 43, 47, 82);
        picture(g, actor.id + "-badge.webp", 9, 13, 68, 68, 34);
        text(
          g,
          actor.name + " · " + p.name,
          90,
          22,
          w - 96,
          25,
          gold,
          "small",
          "left",
        );
        wrap(
          g,
          changes.join(" · ") || "Played",
          90,
          61,
          w - 96,
          22,
          ivory,
          2,
          "left",
          "small",
        );
      },
      animate(f, time) {
        const age = t.clock - start;
        if (!time) {
          if (age >= revealTime) f.opacity = 0;
          return;
        }
        const elapsed = age - (timing?.contact ?? 0);
        const arrive = Math.max(0, Math.min(1, elapsed / 148));
        f.opacity *= Math.max(0, Math.min(arrive, (revealTime - age) / 400));
        f.x -= 20 * (1 - arrive) ** 2;
      },
    });
    if (!timing || !gauges) continue;
    p.changes.forEach(({ amount, resource }, i) => {
      if (amount && (resource === "hull" || resource === "brace"))
        strike(
          t,
          "strike" + p.actor + "-" + i,
          resource,
          amount,
          start + timing.impact + i * RESOURCE_IMPACT_STAGGER_MS,
        );
    });
  }
}

export function watchResult(t: Table, v: GameView, start: number) {
  const bill = v.receipt;
  if (!bill || v.offerSeats.length || t.clock - start >= SETTLEMENT_HOLD_MS)
    return;
  t.add({
    id: "summary",
    x: 963,
    y: 210,
    w: 462,
    h: 208,
    paint(g) {
      shade(g, 462, 208);
      text(
        g,
        v.result?.choice ? "Last watch · " + v.result.choice : "Last watch",
        231,
        39,
        400,
        29,
        gold,
      );
      text(
        g,
        "Hull " + bill.opening.hull + " → " + bill.after.hull,
        231,
        74,
        306,
        26,
        ivory,
        "small",
      );
      v.crew.forEach((s, i) => {
        const x = 93 + i * 138;
        const before = bill.opening.crew[i]?.cold,
          after = bill.after.crew[i]?.cold;
        if (before === undefined || after === undefined) return;
        dial(g, x, 118, 62);
        picture(g, s.id + "-badge.webp", x - 26, 92, 52, 52, 26);
        text(
          g,
          before + " → " + after + " cold",
          x,
          165,
          128,
          24,
          after > before ? danger : after < before ? teal : ivory,
          "small",
        );
      });
    },
    animate(f, time) {
      const age = t.clock - start;
      f.opacity *= time
        ? Math.max(0, Math.min(1, age / 140, (SETTLEMENT_HOLD_MS - age) / 340))
        : Number(age < SETTLEMENT_HOLD_MS);
    },
  });
}
