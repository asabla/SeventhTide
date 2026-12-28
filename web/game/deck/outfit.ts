import { isRig, rigs } from "@seventh-tide/rules";
import { bearingReadings, bearingCharterWarning } from "../bearing-reading.ts";
import { recoveryReading, recoveryOrder } from "../recovery-reading.ts";
import type { Card } from "../model.ts";
import { across } from "./table.ts";
import {
  picture,
  text,
  frame,
  wrap,
  ink,
  ivory,
  gold,
  teal,
  type Brush,
} from "./ink.ts";
import type { Controller } from "./controller.ts";

export function printedEffect(card: Card) {
  return card.effect.startsWith("They ")
    ? card.flavor + " " + card.effect
    : card.effect;
}

export function equipment(
  g: Brush,
  card: Card,
  w: number,
  h: number,
  active: boolean,
) {
  frame(g, w, h, active, true);
  text(g, card.name, w / 2, 29, w - 35, 28, ink);
  const tall = Boolean(card.positions),
    bottom = tall ? h - 166 : h - 120;
  picture(g, card.art, 12, 52, w - 24, bottom - 52, 5);
  if (card.salvageReadings) {
    text(
      g,
      card.salvageReadings
        .map((r) => r.label + " " + r.before + "→" + r.after)
        .join(" · "),
      w / 2,
      bottom + 20,
      w - 26,
      20,
      ink,
      "small",
    );
  }
  if (card.positions) {
    const supply = card.salvageReadings !== undefined;
    if (supply)
      text(g, card.positions.name, w / 2, bottom + 46, w - 24, 24, ink);
    wrap(
      g,
      "Raft · " + card.positions.raft,
      w / 2,
      bottom + (supply ? 83 : 43),
      w - 35,
      19,
      ink,
      supply ? 2 : 3,
    );
    wrap(
      g,
      "Water · " + card.positions.water,
      w / 2,
      bottom + (supply ? 128 : 112),
      w - 35,
      19,
      ink,
      supply ? 2 : 3,
    );
  } else {
    wrap(g, printedEffect(card), w / 2, bottom + 43, w - 29, 22, ink, 3);
    const rule = g.createLinearGradient(19, 0, w - 19, 0);
    rule.addColorStop(0, "#71472d00");
    rule.addColorStop(0.5, "#71472dea");
    rule.addColorStop(1, "#71472d00");
    g.fillStyle = rule;
    g.fillRect(19, h - 52, w - 38, 1.5);
    text(
      g,
      card.restriction ?? (card.cost || card.pairHint || card.flavor),
      w / 2,
      h - 30,
      w - 28,
      21,
      ink,
      "small",
    );
  }
}
export function outfit(c: Controller) {
  const { t, v } = c;
  const chart = v.mode === "chart",
    recovery = recoveryReading(v);
  const current = v.moves.find((m) => m.id === c.selected);
  if (chart) {
    const bearings = bearingReadings(v.rulesVersion);
    const bearing = bearings.find((b) => b.id === c.selected);
    t.add({
      id: "chart",
      cache: "chart",
      x: 720,
      y: 363,
      w: 982,
      h: 496,
      angle: -0.012,
      depth: true,
      paint: (g) => picture(g, "voyage-chart.webp", 0, 0, 982, 496, 14),
    });
    bearings.forEach((b, i) => {
      const x = across(i, 3, 308),
        active = c.selected === b.id;
      t.add({
        id: b.id,
        x,
        y: active ? 395 : 403,
        w: 286,
        h: 362,
        ...(v.moves.some((m) => m.id === b.id)
          ? { action: () => c.select(b.id) }
          : {}),
        paint: (g) => {
          if (active) {
            g.beginPath();
            g.ellipse(143, 112, 124, 59, -0.1, 0, Math.PI * 2);
            g.strokeStyle = "#893419";
            g.lineWidth = 5;
            g.stroke();
            g.beginPath();
            g.ellipse(147, 114, 121, 54, -0.12, 0, Math.PI * 2);
            g.lineWidth = 2;
            g.stroke();
          }
          g.translate(0, 177);
          frame(g, 286, 185, active);
          text(g, b.name, 143, 30, 255, 28);
          text(g, b.benefit, 143, 66, 253, 22, teal, "small");
          text(g, b.risk, 143, 92, 253, 21, ivory, "small");
          text(g, b.creature?.name ?? "Pursuer", 143, 126, 255, 25, gold);
          text(g, b.counter, 143, 155, 255, 20, ivory, "small");
        },
      });
    });
    t.label(
      "chartInfo",
      bearingCharterWarning(v, c.selected) ??
        (bearing?.preparation
          ? "At the breakers · " + bearing.preparation
          : "Prepare at the breakers to unlock another route across."),
      720,
      643,
      1030,
      25,
      gold,
    );
    if (bearing?.payment)
      t.label(
        "payment",
        "At the crossing · " + bearing.payment + " · " + bearing.relief,
        720,
        677,
        990,
        22,
        ivory,
        true,
      );
  } else {
    const n = v.decisions.length;
    v.decisions.forEach((card, i) => {
      const width = n === 2 ? 350 : 292;
      const move = card.moves[0],
        active = Boolean(move && move.id === c.selected);
      const x = across(i, n, n === 2 ? 390 : 325);
      t.add({
        id: "supply" + i,
        x,
        y: active ? 353 : 372,
        w: width,
        h: 391,
        angle: (i - (n - 1) / 2) * 0.07,
        depth: true,
        ...(move ? { action: () => c.select(move.id) } : {}),
        paint: (g) => equipment(g, card, width, 391, active),
      });
      if (recovery)
        t.label(
          "location" + i,
          i === 0 && recovery.found ? "RECOVERED" : "HELD",
          x,
          150,
          240,
          20,
          gold,
          true,
        );
    });
    if (recovery) {
      const extra = v.moves.filter(
        (m) => !v.decisions.some((d) => d.moves.some((a) => a.id === m.id)),
      );
      extra.forEach((m, i) =>
        t.button(
          m.id,
          m.name,
          across(i, extra.length, 300),
          617,
          280,
          () => c.select(m.id),
          c.selected === m.id,
        ),
      );
      const order = recoveryOrder(v, current);
      if (order && current) {
        const rig = current.id.slice(4);
        const description =
          order.cost && isRig(rig)
            ? rigs[rig].detail +
              " · Rations " +
              order.rationBefore +
              " → " +
              order.rationAfter
            : order.consequence;
        t.label(
          "cost",
          description,
          720,
          677,
          1120,
          23,
          order.cost ? gold : ivory,
        );
      } else if (recovery.active)
        t.label(
          "explain",
          recovery.cut
            ? "Choose a tool to lose permanently."
            : "Select a held card to replace it." +
                (recovery.fittingReason
                  ? " · " + recovery.fittingReason
                  : " Or spend 1 ration to fit a rig."),
          720,
          677,
          1050,
          23,
          gold,
        );
    } else if (current)
      t.label("supplyEffect", current.detail, 720, 631, 950, 25);
  }
  if (current)
    t.button(
      "confirm",
      chart
        ? "Set bearing"
        : recovery
          ? (recoveryOrder(v, current)?.name ?? current.name)
          : "Take " + current.name,
      720,
      742,
      424,
      () => c.act(current.id),
      true,
      74,
    );
  else
    t.label(
      "wait",
      v.moves.length
        ? chart
          ? "Choose your bearing"
          : recovery
            ? "Select a recovery order"
            : "Choose one supply"
        : recovery
          ? recovery.owner.name + " is choosing equipment"
          : "Waiting for the helm",
      720,
      740,
      700,
      34,
    );
}
