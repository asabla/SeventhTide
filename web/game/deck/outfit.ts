import { horizon, ship, decisionRail, decisionOrder } from "./watch.ts";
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
export function chart(c: Controller) {
  const { v, t } = c;
  const bearings = bearingReadings(v.rulesVersion);
  const bearing = bearings.find((b) => b.id === c.selected);
  const warning = bearingCharterWarning(v, c.selected);
  horizon(c, {
    title: bearing?.name ?? "Plot your course",
    detail:
      warning ??
      v.practice?.hint ??
      (bearing?.preparation
        ? "At the breakers · " + bearing.preparation
        : v.forecast),
    links: [["bearings", "Bearing notes", () => c.open("chart")]],
  });
  t.back = () => c.select("");
  t.add({
    id: "chart",
    cache: "chart",
    x: 535,
    y: 550,
    w: 934,
    h: 442,
    angle: -0.01,
    depth: true,
    paint: (g) => {
      picture(g, "voyage-chart.webp", 0, 0, 934, 442, 14);
      const wash = g.createLinearGradient(0, 230, 0, 432);
      wash.addColorStop(0, "#edd3a100");
      wash.addColorStop(0.47, "#edd3a1ee");
      wash.addColorStop(1, "#e1ba7d77");
      g.fillStyle = wash;
      g.fillRect(22, 230, 890, 201);
    },
  });
  bearings.forEach((b, i) => {
    const active = b === bearing;
    t.add({
      id: b.id,
      x: across(i, 3, 292, 535),
      y: 568,
      w: 286,
      h: 362,
      ...(v.moves.some((m) => m.id === b.id)
        ? { action: () => c.select(active ? "" : b.id) }
        : {}),
      paint: (g) => {
        if (active) {
          g.strokeStyle = "#812c16";
          for (const line of [0, 1]) {
            g.beginPath();
            g.ellipse(
              143 + 4 * line,
              146 + line * 2,
              125 - 3 * line,
              60 - line * 5,
              -0.1 - line * 0.02,
              0,
              Math.PI * 2,
            );
            g.lineWidth = line ? 2 : 5;
            g.stroke();
          }
        }
        text(g, b.name, 143, 259, 266, 30, ink);
        text(g, b.benefit, 143, 303, 261, 25, ink, "small");
        text(g, b.risk, 143, 337, 261, 24, ink, "small");
      },
    });
  });
  if (bearing) {
    t.label("pursuer", bearing.creature?.name ?? "Pursuer", 1195, 403, 312, 34);
    t.add({
      id: "counter",
      x: 1195,
      y: 462,
      w: 324,
      h: 88,
      paint: (g) => wrap(g, bearing.counter, 162, 44, 312, 26, teal),
    });
    if (bearing.payment)
      decisionRail(
        c,
        "At the crossing",
        bearing.payment + " · " + bearing.relief,
        gold,
      );
    decisionOrder(c, "Set bearing", () => c.act(bearing.id));
  } else {
    ship(c);
    decisionRail(
      c,
      v.moves.length ? "Choose a bearing" : "Waiting for the helm",
      "Select a landmark to see what hunts you.",
      gold,
    );
  }
}
export function outfit(c: Controller) {
  const { t, v } = c;
  const recovery = recoveryReading(v);
  const current = v.moves.find((m) => m.id === c.selected);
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
  if (current)
    t.button(
      "confirm",
      recovery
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
        ? recovery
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
