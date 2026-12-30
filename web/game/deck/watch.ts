import { script } from "../waterline/ink.ts";
import { rigs, tideName } from "@seventh-tide/rules";
import { image, shade } from "../raft/pieces.ts";

import type { Player } from "../model.ts";
import type { Controller } from "./controller.ts";
import { teal, text, wrap, ivory, gold, danger } from "./ink.ts";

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
      text(g, reading, 4, 43, 605, 27, teal, "small", "left");
      g.save();
      g.shadowColor = "#020512";
      g.shadowBlur = 9;
      const title = heading.title;
      g.font = "italic 700 67px Alegreya";
      script(
        g,
        title,
        3 + Math.min(608, g.measureText(title).width) / 2,
        91,
        608,
        67,
      );
      g.restore();
      wrap(
        g,
        heading.detail,
        4,
        161,
        588,
        heading.detail.length > 85 ? 24 : 29,
        heading.critical ? danger : ivory,
        3,
        "left",
        "small",
      );
    },
  });
  const links: Link[] = [...(heading.links ?? [])];
  if (v.assistSeats.length || v.helmAway)
    links.push(["help", "Crew cover", () => c.open("assist")]);
  const step = Math.min(202, 692 / Math.max(1, links.length));
  links.forEach(([id, label, action], i) =>
    t.button(
      id,
      label,
      45 + step * (i + 0.5),
      254,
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

export function waitingSailor(c: Controller, sailor: Player, task: string) {
  c.t.add({
    id: "waitingSailor",
    x: 1074,
    y: 551,
    w: 630,
    h: 344,
    paint: (g) => {
      shade(g, 630, 344);
      image(g, sailor.id + "-badge.webp", 218, 8, 194, 194, 97);
      text(g, sailor.name, 315, 244, 560, 44, gold);
      text(g, task, 315, 302, 600, 30);
    },
  });
}
