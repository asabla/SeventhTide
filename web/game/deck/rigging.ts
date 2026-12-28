import { rigs } from "@seventh-tide/rules";
import { crewPlayStatus } from "../crew-handoff.ts";
import { handReading, tagEffect } from "../hand-reading.ts";
import { HAND_EDGE, HEIGHT, WIDTH } from "../layout.ts";
import type { Card, GameView } from "../model.ts";
import type { Controller } from "./controller.ts";
import { engravedCard } from "./engraving.ts";
import { danger, ink, ivory, redInk, text, wrap, type Brush } from "./ink.ts";
import type { Table } from "./table.ts";

export function handSky(c: Controller, selected?: Card) {
  const { t, v } = c;
  const { mark, title, detail, context, caution, order } = handReading(
    v,
    selected,
  );
  const height = 281;
  t.add({
    id: "handSky",
    cache: JSON.stringify([mark, title, detail, context, caution, !!selected]),
    x: 365,
    y: 12 + height / 2,
    w: 630,
    h: height,
    paint(g) {
      text(g, mark.toUpperCase(), 4, 29, 618, 29, redInk, "small", "left");
      text(g, title, 0, 89, 623, 71, ink, "title", "left");
      const lines = selected ? (caution ? 1 : 2) : 2;
      wrap(
        g,
        detail,
        3,
        144 + (lines - 1) * 11,
        618,
        detail.length > 49 ? 28 : 33,
        ink,
        lines,
        "left",
        "small",
      );
      if (!selected && context)
        text(g, context, 3, 205, 615, 27, ink, "small", "left");
      if (caution)
        text(
          g,
          caution,
          3,
          selected ? 177 : 246,
          618,
          27,
          redInk,
          "small",
          "left",
        );
    },
  });
  return order;
}

// The cord meets the eyelet throughout the spring lift. A tool leaves its
// hanging place when dragged, so the line must not stretch across the scene.
export function cord(t: Table, id: string, anchorX: number) {
  const start = 282;
  t.add({
    id: "line:" + id,
    x: anchorX,
    y: start + 50,
    w: 9,
    h: 100,
    cache: "cord",
    paint(g) {
      g.fillStyle = ink;
      g.fillRect(0, 0, 9, 100);
      g.fillStyle = redInk;
      g.fillRect(2, 0, 5, 100);
    },
    animate(f) {
      const tag = t.pose(id);
      if (!tag || Math.abs(tag.x - anchorX) > 22 || tag.lift > 33) {
        f.opacity = 0;
        return;
      }
      const offset = tag.h / 2 - 7;
      const dx = tag.x + Math.sin(tag.angle) * offset - anchorX;
      const dy = tag.y - Math.cos(tag.angle) * offset - start;
      if (dy < 0) {
        f.opacity = 0;
        return;
      }
      f.x = anchorX + dx / 2;
      f.y = start + dy / 2;
      f.angle = -Math.atan2(dx, dy);
      f.h = Math.hypot(dx, dy);
    },
  });
}

export function printTool(
  g: Brush,
  v: GameView,
  card: Card,
  w: number,
  h: number,
  active: boolean,
) {
  const effect = tagEffect(v, card);
  const price = card.restriction || card.cost || card.flavor;
  const extra = Boolean(card.pairHint);
  const long = effect.length > 24;
  const large = h > 370;
  const foot = large
    ? 140
    : extra || effect.length > 56
      ? 133
      : long
        ? 116
        : 100;
  const y = engravedCard(g, w, h, card.name, card.art, foot, active);
  const width = w - 24;
  const lines = effect.length > 56 ? 3 : long ? 2 : 1;
  const body = foot - (extra ? 65 : 48);
  wrap(
    g,
    effect,
    w / 2,
    y + body / 2 - 4,
    width,
    long ? 23 : 29,
    ink,
    lines,
    "center",
    "small",
  );
  wrap(
    g,
    price,
    w / 2,
    y + body + (extra ? 8 : 13),
    width,
    price.length > 22 ? 22 : 29,
    redInk,
    2,
    "center",
    "small",
  );
  if (card.pairHint)
    text(g, card.pairHint, w / 2, h - 23, width, 22, ink, "small");
}

type Link = [id: string, label: string, open: () => void];

// The current seat always reads first. Only public plans and confirmed
// plays are displayed for the two other sailors.
export function handFooter(c: Controller) {
  const { t, v } = c;
  const height = HEIGHT - HAND_EDGE;
  const crew = v.crew.toSorted(
    (a, b) => Number(b.seat === v.me) - Number(a.seat === v.me),
  );
  const links: Link[] = [["watchNotes", "Watch notes", () => c.open("notes")]];
  if (v.online && !v.acted.includes(v.me))
    links.push(["signals", "Signals", () => c.open("signals")]);
  if (v.assistSeats.length || v.helmAway)
    links.push(["help", "Crew cover", () => c.open("assist")]);
  if (v.moves.length)
    links.push(["orders", "Crew actions", () => c.open("orders")]);
  const span = Math.min(203, 635 / links.length);
  const edge = WIDTH - 24 - span * links.length;
  const column = Math.min(303, (edge - 25 - (v.rig ? 108 : 0)) / crew.length);
  t.add({
    id: "crewStrip",
    x: WIDTH / 2,
    y: HAND_EDGE + height / 2,
    w: WIDTH,
    h: height,
    paint(g) {
      g.fillStyle = ink;
      g.fillRect(0, 0, WIDTH, height);
      crew.forEach((s, i) => {
        const x = 25 + i * column;
        const w = column - 16;
        const role = crewPlayStatus(v, s.seat);
        const plan = v.plays.find((p) => p.actor === s.seat)?.name ?? s.signal;
        const water = v.swimmer === s.seat;
        const top = plan ? 21 : 37;
        text(
          g,
          s.name + " · " + (water ? "Water" : "Raft") + " · " + role,
          x,
          top,
          w,
          26,
          ivory,
          "small",
          "left",
        );
        text(
          g,
          s.cold +
            " cold · " +
            s.ration +
            (s.ration === 1 ? " ration" : " rations"),
          x,
          top + 28,
          w,
          25,
          s.cold >= 4 ? danger : ivory,
          "small",
          "left",
        );
        if (plan) text(g, plan, x, 78, w, 23, ivory, "small", "left");
      });
      const spare = edge - 25 - crew.length * column;
      if (v.rig && spare > 99)
        text(
          g,
          rigs[v.rig].name,
          edge - spare / 2,
          52,
          spare - 10,
          23,
          ivory,
          "small",
        );
    },
  });
  links.forEach(([id, label, open], i) => {
    const w = span - 10;
    t.add({
      id,
      x: edge + span * (i + 0.5),
      y: HAND_EDGE + height / 2,
      w,
      h: 84,
      action: open,
      cache: label,
      paint(g) {
        text(g, label, w / 2, 39, w - 10, 30, ivory, "small");
        const length = Math.min(g.measureText(label).width + 14, w - 6);
        g.fillStyle = ivory;
        g.fillRect((w - length) / 2, 61, length, 2);
      },
    });
  });
}
