import { image, stretch, edge, shade } from "../raft/pieces.ts";
import { salvagePlaces } from "../deal.ts";

import { bearingReadings, bearingCharterWarning } from "../bearing-reading.ts";

import type { Card } from "../model.ts";
import { horizon, orderOnSky, waitingSailor } from "./watch.ts";
import {
  gold,
  teal,
  text,
  wrap,
  redInk,
  ink,
  ivory,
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
  const bottom = h - (card.positions ? 181 : card.pairHint ? 164 : 138);
  stretch(g, "abyss-face.webp", w, h);
  text(g, card.name, w / 2, 45, w - 48, 36, ink);
  image(g, card.art, 20, 74, w - 40, bottom - 76, 4);
  edge(g, w, h, active);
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
    g.fillStyle = ink;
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
    g.fillStyle = ink;
    g.fillRect(22, bottom + 78, w - 44, 2);
    if (card.pairHint)
      text(g, card.pairHint, w / 2, h - 40, w - 48, 22, ink, "small");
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

// An absent helm can bring a Crew cover control into the sky at any point.
// Give it the left lane and preserve the current order on the right.
export function confirmOutfit(c: Controller, label: string, act: () => void) {
  if (!c.v.helmAway && !c.v.assistSeats.length)
    return orderOnSky(c, label, act);
  c.t.button("decision", label, 396, 254, 294, act, true, 86);
  c.t.button("clear", "Cancel", 622, 254, 140, () => c.select(""), false, 78);
}

export function chart(c: Controller) {
  const { v, t } = c;
  const bearings = bearingReadings(v.rulesVersion);
  const bearing = bearings.find((b) => b.id === c.selected);
  const warning = bearingCharterWarning(v, c.selected);
  const waiting = !v.moves.length;
  const helm = v.crew[v.helm]?.name ?? "The helm";
  horizon(c, {
    title: bearing?.name ?? (waiting ? "The voyage chart" : "Plot your course"),
    kicker: helm + " decides",
    detail:
      warning ??
      v.practice?.hint ??
      (bearing?.preparation
        ? "At the breakers · " + bearing.preparation
        : v.forecast),
    critical: Boolean(warning),
  });
  t.back = () => c.select("");
  const landmarks = {
    "course-wreck": "broken-hulk.webp",
    "course-refuge": "sheltered-shoal.webp",
    "course-open": "atlantic-squall.webp",
  };
  bearings.forEach((b, i) => {
    const active = b === bearing;
    const w = 298,
      h = 426;
    t.add({
      id: b.id,
      x: 195 + 322 * i,
      y: active ? 538 : 562,
      w,
      h,
      depth: true,
      ...(v.moves.some((m) => m.id === b.id)
        ? { action: () => c.select(active ? "" : b.id) }
        : {}),
      paint(g) {
        paintedCard(g, landmarks[b.id], w, h, active);
        text(g, b.bearing.toUpperCase(), w / 2, 51, w - 44, 25, gold, "small");
        text(g, b.name, w / 2, 258, w - 64, 36, ink);
        text(g, b.benefit, w / 2, 302, w - 68, 26, ink, "small");
        text(g, b.risk, w / 2, 341, w - 90, 25, redInk, "small");
      },
    });
  });
  t.add({
    id: "annotations",
    x: 1195,
    y: 491,
    w: 350,
    h: 316,
    paint(g) {
      shade(g, 350, 316);
      if (!bearing) {
        text(
          g,
          waiting ? "Waiting for " + helm : "Choose a landmark",
          175,
          110,
          332,
          37,
          gold,
        );
        wrap(
          g,
          waiting
            ? helm + " will set the bearing."
            : "Select a bearing to see what hunts you.",
          175,
          182,
          302,
          30,
          ivory,
          3,
          "center",
          "small",
        );
        return;
      }
      text(g, "IN PURSUIT", 175, 42, 314, 26, teal, "small");
      text(g, bearing.creature?.name ?? "Pursuer", 175, 86, 328, 36, gold);
      wrap(g, bearing.counter, 175, 134, 313, 27, ivory, 2, "center", "small");
      if (bearing.payment) {
        g.fillStyle = ivory;
        g.fillRect(60, 179, 230, 2);
        text(g, "AT THE CROSSING", 175, 214, 318, 26, teal, "small");
        text(g, bearing.payment, 175, 256, 320, 28, ivory, "small");
        text(g, bearing.relief ?? "", 175, 289, 320, 28, ivory, "small");
      }
    },
  });
  t.button(
    "bearings",
    "Bearing notes",
    1195,
    700,
    272,
    () => c.open("chart"),
    false,
    78,
  );
  if (bearing) confirmOutfit(c, "Set bearing", () => c.act(bearing.id));
}

// Register the painting between the gilt title strip and the parchment.
function paintedCard(
  g: Brush,
  art: string,
  w: number,
  h: number,
  active: boolean,
) {
  stretch(g, "storm-card.webp", w, h);
  image(g, art, w * 0.111, h * 0.163, w * 0.778, h * 0.351, 3);
  edge(g, w, h, active);
}

function supply(g: Brush, card: Card, w: number, h: number, active: boolean) {
  paintedCard(g, card.art, w, h, active);
  const y = h - 190;
  text(g, card.name, w / 2, h * 0.119, w - 64, 26, gold);
  const readings = card.salvageReadings;
  if (!readings) {
    wrap(g, card.effect, w / 2, y + 71, w - 46, 23, ink, 6, "center", "small");
    return;
  }
  readings.forEach((r, i) => {
    const line = y + 26 + i * 39;
    const changed = r.before !== r.after;
    const cost =
      r.resource === "cold" ? r.after > r.before : r.after < r.before;
    text(g, r.label, 46, line, w - 186, 29, ink, "small", "left");
    text(
      g,
      changed ? r.before + " → " + r.after : String(r.after),
      w - 48,
      line,
      88,
      31,
      cost ? redInk : ink,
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
  const waiting = !v.moves.length && helm;
  horizon(c, {
    title: waiting ? "The ship is sinking" : (selected?.name ?? v.title),
    kicker: helm ? helm.name + " decides" : "",
    detail: waiting
      ? "The helm can save one supply before the ship goes under."
      : tool
        ? "Add " + tool.name + " ×2 to the crew deck."
        : (selected?.effect ??
          v.practice?.hint ??
          "Choose one supply. Select a card to preview its tool."),
  });
  if (waiting) {
    waitingSailor(c, waiting, "Choosing supplies for the crew");
    return;
  }
  t.back = () => c.select("");
  salvagePlaces(v.decisions.length).forEach(({ x, y, w, h, angle }, i) => {
    const card = v.decisions[i];
    const move = card?.moves[0];
    if (!card || !move) return;
    const active = selected === card;
    const id = "supply" + i;
    const center = x + 390;
    t.add({
      id,
      x: center,
      y: y + (active ? -10 : 22),
      w,
      h,
      depth: true,
      angle: active ? 0 : angle * 0.42,
      deal: i,
      action: () => c.select(active ? "" : move.id),
      paint: (g) => supply(g, card, w, h, active),
    });
  });
  if (!selected) return;
  if (tool) {
    t.add({
      id: "launchTool",
      x: 343,
      y: 553,
      w: 563,
      h: 302,
      angle: -0.018,
      paint(g) {
        shade(g, 563, 302);
        text(g, tool.name, 30, 43, 498, 40, ivory, "title", "left");
        for (const [label, effect, y] of [
          ["WHEN PLAYED ON THE RAFT", tool.raft, 97],
          ["WHEN PLAYED IN THE WATER", tool.water, 195],
        ] as const) {
          text(g, label, 30, y, 490, 24, teal, "small", "left");
          wrap(g, effect, 30, y + 47, 493, 26, ivory, 2, "left", "small");
        }
      },
    });
  }
  confirmOutfit(c, "Take " + selected.name, () => c.act(selected.key));
}
