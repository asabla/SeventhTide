import {
  waitingSailor,
  horizon,
  ship,
  decisionRail,
  decisionOrder,
} from "./watch.ts";
import { salvagePlaces } from "../deal.ts";
import { engravedCard } from "./engraving.ts";
import { bearingReadings, bearingCharterWarning } from "../bearing-reading.ts";

import type { Card } from "../model.ts";
import { across } from "./table.ts";
import {
  picture,
  text,
  wrap,
  greenInk,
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
  const bottom = engravedCard(
    g,
    w,
    h,
    card.name,
    card.art,
    card.positions ? 181 : card.pairHint ? 164 : 138,
    active,
  );
  if (card.positions) {
    for (const [offset, role, effect] of [
      [40, "Raft", card.positions.raft],
      [118, "Water", card.positions.water],
    ] as const) {
      wrap(
        g,
        role + " · " + effect,
        w / 2,
        bottom + offset,
        w - 50,
        23,
        ink,
        3,
        "center",
        "small",
      );
    }
    g.fillStyle = "#71472d88";
    g.fillRect(32, bottom + 79, w - 64, 1.5);
  } else {
    wrap(
      g,
      printedEffect(card),
      w / 2,
      bottom + 42,
      w - 45,
      23,
      ink,
      3,
      "center",
      "title",
    );
    const rule = g.createLinearGradient(19, 0, w - 19, 0);
    rule.addColorStop(0, "#71472d00");
    rule.addColorStop(0.5, "#71472dea");
    rule.addColorStop(1, "#71472d00");
    g.fillStyle = rule;
    g.fillRect(19, bottom + 80, w - 38, 1.5);
    if (card.pairHint)
      text(g, card.pairHint, w / 2, h - 40, w - 48, 22, greenInk, "small");
    text(
      g,
      card.restriction ?? (card.cost || card.flavor),
      w / 2,
      bottom + 98,
      w - 48,
      22,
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
    title:
      bearing?.name ??
      (v.moves.length ? "Plot your course" : "The voyage chart"),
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
      v.moves.length
        ? "Select a landmark to see what hunts you."
        : (v.crew[v.helm]?.name ?? "The helm") + " is choosing the bearing.",
      gold,
    );
  }
}

// Salvage changes the launch now and adds equipment to the shared deck.
// Keep those effects apart so a player cannot mistake a card for a free play.
function supply(g: Brush, card: Card, w: number, h: number, active: boolean) {
  const base = engravedCard(
    g,
    w,
    h,
    card.name,
    "supply:" + card.key,
    176,
    active,
  );
  const readings = card.salvageReadings;
  if (!readings) {
    wrap(g, card.effect, w / 2, base + 76, w - 64, 22, ink, 6);
    return;
  }
  readings.forEach((r, i) => {
    const y = base + 32 + i * 44;
    picture(g, "marker-ink-" + r.resource + ".webp", 39, y - 18, 36, 36);
    text(g, r.label, 79, y, 108, 26, ink, "small", "left");
    text(
      g,
      r.before === r.after ? String(r.after) : r.before + " → " + r.after,
      w - 38,
      y,
      86,
      30,
      ink,
      "small",
      "right",
    );
  });
}

export function salvage(c: Controller) {
  const { v, t } = c;
  const selected = v.decisions.find((card) => card.moves[0]?.id === c.selected);
  const tool = selected?.positions;
  const helm = v.crew[v.helm];
  if (!v.moves.length && helm) {
    horizon(c, {
      title: "The ship is sinking",
      detail: "The helm can save one supply before the ship goes under.",
    });
    waitingSailor(c, helm, "Choosing supplies for the crew");
    ship(c);
    return;
  }
  horizon(c, {
    title: selected?.name ?? v.title,
    detail: tool
      ? "Add " + tool.name + " ×2 to the crew deck."
      : (selected?.effect ?? v.practice?.hint ?? v.forecast),
  });
  t.back = () => c.select("");
  salvagePlaces(v.decisions.length).forEach(({ x, y, w, h, angle }, i) => {
    const card = v.decisions[i];
    const move = card?.moves[0];
    if (!card || !move) return;
    const active = selected === card;
    t.add({
      id: "supply" + i,
      x,
      y: active ? y - 35 : y,
      w,
      h,
      depth: true,
      angle: active ? 0 : angle,
      deal: i,
      action: () => c.select(active ? "" : move.id),
      paint: (g) => supply(g, card, w, h, active),
    });
  });
  if (!selected) return;
  if (tool) {
    t.add({
      id: "launchTool",
      x: 1195,
      y: 501,
      w: 342,
      h: 312,
      paint: (g) => {
        text(g, tool.name, 171, 31, 324, 33, gold);
        for (const [index, role, effect] of [
          [0, "On the raft", tool.raft],
          [1, "In the water", tool.water],
        ] as const) {
          const y = 88 + index * 115;
          text(g, role, 171, y, 300, 25, teal, "small");
          wrap(g, effect, 171, y + 51, 321, 23, ivory, 3);
        }
      },
    });
  } else ship(c);
  decisionOrder(c, "Take " + selected.name, () => c.act(selected.key));
}
