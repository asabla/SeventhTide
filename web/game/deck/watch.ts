import { rigs, tideName } from "@seventh-tide/rules";
import { dial } from "./engraving.ts";
import { cut } from "./stock.ts";
import { RAIL } from "../layout.ts";
import type { Player } from "../model.ts";
import type { Controller } from "./controller.ts";
import {
  picture,
  text,
  wrap,
  ivory,
  gold,
  teal,
  danger,
  ink,
  redInk,
  type Brush,
} from "./ink.ts";

type Link = [id: string, label: string, action: () => void];

export function horizon(
  c: Controller,
  heading: {
    title: string;
    detail: string;
    links?: Link[];
    kicker?: string;
    critical?: boolean;
  },
) {
  const { t, v } = c;
  const tide = v.practice
    ? "Drill " + v.practice.step + " / " + v.practice.steps
    : v.mode === "salvage"
      ? "Salvage"
      : v.mode === "chart"
        ? "The voyage"
        : v.tide === 8
          ? "Final crossing"
          : tideName(v.tide);
  const reading = [
    tide,
    heading.kicker,
    v.hull + " hull",
    v.brace + " brace",
    v.rig ? rigs[v.rig].name : "",
  ]
    .filter(Boolean)
    .join("  /  ")
    .toUpperCase();
  t.add({
    id: "objective",
    x: 356,
    y: 104,
    w: 620,
    h: 208,
    paint(g) {
      text(g, reading, 4, 43, 605, 27, redInk, "small", "left");
      text(g, heading.title, 2, 94, 608, 64, ink, "title", "left");
      wrap(
        g,
        heading.detail,
        4,
        161,
        588,
        heading.detail.length > 85 ? 24 : 29,
        heading.critical ? redInk : ink,
        3,
        "left",
        "small",
      );
    },
  });
  const links: Link[] = [...(heading.links ?? [])];
  if (v.mode === "board" || v.mode === "event")
    links.unshift(["watchNotes", "Watch notes", () => c.open("notes")]);
  if (v.online && v.mode === "board")
    links.push(["signals", "Signals", () => c.open("signals")]);
  if (v.assistSeats.length || v.helmAway)
    links.push(["help", "Crew cover", () => c.open("assist")]);
  const lower = v.mode === "board" || v.mode === "event";
  const step = Math.min(202, 692 / Math.max(1, links.length));
  links.forEach(([id, label, action], i) =>
    t.button(
      id,
      label,
      45 + step * (i + 0.5),
      lower ? 754 : 254,
      step - 7,
      action,
      false,
      78,
    ),
  );
}

export function orderOnSky(
  c: Controller,
  label: string,
  action: () => void,
  cancel = true,
) {
  c.t.button("decision", label, 219, 253, 350, action, true, 90);
  if (cancel)
    c.t.button("clear", "Cancel", 504, 253, 184, () => c.select(""), false, 85);
}

export function slip(
  g: Brush,
  w: number,
  h: number,
  active: boolean,
  actionable = true,
) {
  cut(g, w, h, ivory);
  g.lineWidth = active ? 7 : 2;
  g.strokeStyle = active ? redInk : ink;
  g.stroke();
  if (!actionable) return;
  g.fillStyle = redInk;
  const x = w - 31,
    y = h / 2;
  g.beginPath();
  g.moveTo(x - 7, y - 14);
  g.lineTo(x + 10, y);
  g.lineTo(x - 7, y + 14);
  g.lineTo(x - 2, y);
  g.fill();
}
export function waitingSailor(c: Controller, sailor: Player, task: string) {
  c.t.add({
    id: "waitingSailor",
    x: 535,
    y: 545,
    w: 630,
    h: 344,
    paint: (g) => {
      cut(g, 630, 344, ink);
      picture(g, sailor.id + "-badge.webp", 218, 8, 194, 194, 97);
      text(g, sailor.name, 315, 244, 560, 44, gold);
      text(g, task, 315, 302, 600, 30);
    },
  });
}

export function ship({ v, t }: Controller) {
  t.add({
    id: "ship",
    x: (RAIL.hull.x + RAIL.brace.x) / 2,
    y: RAIL.hull.y + 7,
    w: 328,
    h: 136,
    paint: (g) => {
      cut(g, 328, 136, ink);
      for (const [x, mark, label, value] of [
        [69, "hull", "Hull", v.hull],
        [259, "brace", "Brace", v.brace],
      ] as const) {
        dial(g, x, 61, 115);
        const hull = mark === "hull";
        text(
          g,
          hull ? value + " / 5" : String(value),
          x,
          49,
          76,
          hull ? 31 : 35,
          hull && value <= 1 ? danger : ivory,
          "small",
        );
        text(g, label, x, 80, 74, 22, gold, "small");
      }
      if (v.rig) {
        picture(g, "rig-" + v.rig + ".webp", 133, 20, 62, 62, 31);
        text(g, rigs[v.rig].name, 164, 99, 103, 21, teal, "small");
      }
    },
  });
}

export function decisionRail(
  c: Controller,
  title: string,
  detail: string,
  color = ivory,
  y = 587,
) {
  c.t.add({
    id: "instruction",
    x: 1195,
    y,
    w: 332,
    h: 132,
    paint: (g) => {
      cut(g, 332, 132, ink);
      text(g, title, 166, 42, 314, 28, color);
      wrap(g, detail, 166, 91, 312, 24, ivory, 2);
    },
  });
}

export function decisionOrder(
  c: Controller,
  label: string,
  action: () => void,
) {
  c.t.button("decision", label, 1195, 708, 314, action, true, 86);
}
