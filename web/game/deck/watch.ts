import { rigs, tideName } from "@seventh-tide/rules";
import { crewPlayStatus } from "../crew-handoff.ts";
import { rosterY, RAIL } from "../layout.ts";
import type { Card } from "../model.ts";
import { tableWatch, objective } from "../table-reading.ts";
import type { Controller } from "./controller.ts";
import {
  picture,
  text,
  wrap,
  ivory,
  gold,
  danger,
  teal,
  type Brush,
} from "./ink.ts";

function rule(g: Brush, x: number, y: number, width: number) {
  const stroke = g.createLinearGradient(x, 0, x + width, 0);
  stroke.addColorStop(0, "#ceab7300");
  stroke.addColorStop(0.5, "#ceab73bc");
  stroke.addColorStop(1, "#ceab7300");
  g.fillStyle = stroke;
  g.fillRect(x, y, width, 1.5);
}

export function horizon(c: Controller, selected?: Card) {
  const { v, t } = c;
  const tide = v.practice
    ? "Drill " + v.practice.step + " / " + v.practice.steps
    : tideName(v.tide);
  t.add({
    id: "objective",
    x: 398,
    y: 139,
    w: 670,
    h: 224,
    paint: (g) => {
      const title =
        v.sighting?.state === "gripping" ? v.sighting.name : v.title;
      const label = tide.toUpperCase();
      text(g, label, 8, 35, 252, 25, gold, "small", "left");
      const x = Math.min(g.measureText(label).width, 252) + 29;
      g.fillStyle = gold;
      g.fillRect(x, 34, 81, 1.5);
      g.save();
      g.translate(x + 85, 35);
      g.rotate(Math.PI / 4);
      g.fillRect(-3, -3, 6, 6);
      g.restore();
      text(
        g,
        title,
        6,
        100,
        selected ? 384 : 635,
        selected ? 44 : 62,
        ivory,
        "title",
        "left",
      );
      wrap(
        g,
        objective(v),
        8,
        175,
        selected ? 380 : 588,
        selected ? 24 : 28,
        ivory,
        3,
        "left",
      );
    },
  });
  t.add({
    id: "watchNotes",
    x: 167,
    y: 275,
    w: 214,
    h: 74,
    action: () => c.open("notes"),
    paint: (g) => {
      text(g, "Watch notes", 12, 33, 157, 25, gold, "title", "left");
      const end = g.measureText("Watch notes").width + 12;
      g.fillStyle = gold;
      g.fillRect(12, 53, end - 12, 1);
      g.strokeStyle = gold;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(end + 14, 26);
      g.lineTo(end + 21, 33);
      g.lineTo(end + 14, 40);
      g.stroke();
    },
  });
  if (v.online && !v.acted.includes(v.me))
    t.button("signals", "Signals", 1302, 155, 190, () => c.open("signals"));
  if (v.assistSeats.length || v.helmAway)
    t.button("help", "Crew cover", 1302, 241, 190, () => c.open("assist"));
}

export function company(c: Controller) {
  const { t, v } = c;
  v.crew.forEach((p) => {
    const y = rosterY(v.me, p.seat);
    const cold = p.cold >= 4 ? danger : ivory;
    const played = v.plays.find((a) => a.actor === p.seat);
    const water = v.swimmer === p.seat;
    const role = crewPlayStatus(v, p.seat);
    t.add({
      id: "owner" + p.seat,
      x: 242,
      y,
      w: 360,
      h: 126,
      paint: (g) => {
        picture(g, p.id + "-badge.webp", 10, 17, 88, 88, 44);
        g.lineWidth = 2.5;
        g.strokeStyle = water ? teal : gold;
        g.beginPath();
        g.arc(54, 61, 44, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = "#100f0aaa";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(54, 61, 41, 0, Math.PI * 2);
        g.stroke();
        const plan = played?.name ?? p.signal;
        const top = plan ? 27 : 42;
        text(g, p.name, 116, top, 104, 30, ivory, "title", "left");
        const x = Math.min(104, g.measureText(p.name).width) + 131;
        text(
          g,
          (water ? "Water" : "Raft") + " · " + role,
          x,
          top + 1,
          350 - x,
          22,
          water ? teal : gold,
          "small",
          "left",
        );
        picture(g, "marker-cold.webp", 112, top + 18, 36, 36);
        text(g, p.cold + " / 5", 152, top + 37, 60, 26, cold, "small", "left");
        picture(g, "marker-ration.webp", 225, top + 18, 36, 36);
        text(
          g,
          String(p.ration),
          267,
          top + 37,
          54,
          26,
          ivory,
          "small",
          "left",
        );
        if (plan)
          text(
            g,
            plan,
            116,
            98,
            232,
            23,
            played ? gold : teal,
            "small",
            "left",
          );
        if (y !== rosterY(v.me, v.me)) rule(g, 0, 1, 345);
      },
    });
  });
}

export function condition(c: Controller, selected?: Card) {
  const { t, v } = c;
  const reading = tableWatch(v, selected);
  const warning = reading?.warning;
  t.add({
    id: "ship",
    x: 1195,
    y: RAIL.hull.y + 38,
    w: 328,
    h: 136,
    paint: (g) => {
      picture(g, "marker-hull.webp", 24, 10, 46, 46);
      text(g, "Hull", 81, 31, 76, 27, ivory, "title", "left");
      text(
        g,
        v.hull + " / 5",
        294,
        31,
        96,
        28,
        v.hull <= 1 ? danger : gold,
        "small",
        "right",
      );
      picture(g, "marker-brace.webp", 24, 61, 46, 46);
      text(g, "Brace", 81, 83, 100, 27, ivory, "title", "left");
      text(g, String(v.brace), 294, 83, 82, 28, gold, "small", "right");
      if (v.rig)
        text(g, rigs[v.rig].name, 81, 121, 228, 22, teal, "small", "left");
    },
  });
  if (reading)
    t.add({
      id: "forecast",
      x: 1195,
      y: 587,
      w: 332,
      h: 132,
      paint: (g) => {
        rule(g, 0, 4, 332);
        const { watch } = reading;
        const title =
          warning?.title ??
          (reading.projected ? "After this play" : "Before the course");
        text(g, title, 166, 43, 312, 27, warning ? danger : ivory);
        const detail =
          warning?.alternative || "Swimmer +" + watch.exposure + " cold";
        wrap(g, detail, 166, 88, 312, 24, ivory, 2);
      },
    });
  if (v.moves.length)
    t.button(
      "orders",
      "Crew actions",
      1195,
      700,
      269,
      () => c.open("orders"),
      false,
      81,
    );
}
