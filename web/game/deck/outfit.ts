import { paper, script, stroke, dark } from "../waterline/ink.ts";
import { overprint } from "../raft/pieces.ts";
import { salvagePlaces } from "../deal.ts";

import type { Card } from "../model.ts";
import { horizon, orderOnSky, waitingSailor } from "./watch.ts";
import { teal, text, wrap, redInk, ink, ivory, type Brush } from "./ink.ts";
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
  paper(g, w, h, active);
  script(g, card.name, w / 2, 39, w - 32, 38, ink);
  overprint(g, card.art, 14, 67, w - 28, bottom - 67, 0.52);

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

function supply(g: Brush, card: Card, w: number, h: number, active: boolean) {
  paper(g, w, h, active);
  overprint(g, card.art, 15, 76, w - 30, 158, 0.48);
  const y = h - 169;
  script(g, card.name, w / 2, 40, w - 38, 42, ink);
  const readings = card.salvageReadings;
  if (!readings) {
    wrap(g, card.effect, w / 2, y + 71, w - 46, 23, ink, 6, "center", "small");
    return;
  }
  readings.forEach((r, i) => {
    const line = y + 26 + i * 49;
    const changed = r.before !== r.after;
    const cost =
      r.resource === "cold" ? r.after > r.before : r.after < r.before;
    text(g, r.label, 26, line, w - 149, 29, ink, "small", "left");
    text(
      g,
      changed ? r.before + " → " + r.after : String(r.after),
      w - 26,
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
      y: y + (active ? -66 : -22),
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
      x: 343,
      y: 553,
      w: 563,
      h: 302,
      angle: -0.018,
      paint(g) {
        stroke(g, 563, 302, dark + "ed");
        script(g, tool.name, 281, 44, 490, 40);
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
