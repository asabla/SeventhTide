import { rigs, tideName } from "@seventh-tide/rules";
import { dial } from "./engraving.ts";
import { watchSeals } from "../survival-view.ts";
import { crewPlayStatus } from "../crew-handoff.ts";
import { rosterY, RAIL } from "../layout.ts";
import type { Card, Player } from "../model.ts";
import { tableWatch } from "../table-reading.ts";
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

type Link = [id: string, label: string, action: () => void];

export function horizon(
  c: Controller,
  heading: {
    title: string;
    detail: string;
    compact?: boolean;
    links?: Link[];
  },
) {
  const { v, t } = c;
  const { title, detail, compact } = heading;
  const tide =
    v.mode === "salvage" && !v.practice
      ? "Salvage"
      : v.mode === "chart"
        ? "The voyage"
        : v.practice
          ? "Drill " + v.practice.step + " / " + v.practice.steps
          : tideName(v.tide);
  t.add({
    id: "objective",
    x: 398,
    y: 139,
    w: 670,
    h: 224,
    paint: (g) => {
      const atSea = !v.practice && v.mode !== "salvage" && v.mode !== "chart";
      dial(g, 66, 79, 122);
      if (atSea) {
        text(g, "TIDE", 66, 59, 64, 21, gold, "small");
        text(g, v.tide === 8 ? "VII" : String(v.tide), 66, 94, 58, 43);
      } else {
        picture(
          g,
          v.mode === "salvage" ? "marker-anchor.webp" : "marker-helm.webp",
          34,
          47,
          64,
          64,
        );
      }
      const seals = watchSeals(v);
      if (atSea && v.tide !== 8) {
        seals.forEach((s, i) => {
          const x = 157 + i * 30;
          g.save();
          g.translate(x, 42);
          g.rotate(Math.PI / 4);
          g.fillStyle = s.current ? "#ffcd72" : s.done ? "#78c7be" : "#122328";
          g.strokeStyle = s.current
            ? "#ffeba0"
            : s.done
              ? "#bdf6db"
              : "#ad946b";
          g.lineWidth = 2;
          const d = s.current ? 14 : 10;
          if (s.current) {
            g.shadowColor = "#ff8f32";
            g.shadowBlur = 14;
          }
          g.fillRect(-d / 2, -d / 2, d, d);
          g.strokeRect(-d / 2, -d / 2, d, d);
          g.restore();
        });
      } else
        text(
          g,
          (v.tide === 8 && atSea ? "Final crossing" : tide).toUpperCase(),
          150,
          42,
          255,
          26,
          gold,
          "small",
          "left",
        );
      text(
        g,
        title,
        148,
        96,
        compact ? 250 : 510,
        compact ? 42 : 55,
        ivory,
        "title",
        "left",
      );
      wrap(
        g,
        detail,
        9,
        175,
        compact ? 390 : 592,
        compact || detail.length > 95 ? 24 : 28,
        ivory,
        3,
        "left",
      );
    },
  });
  const links: Link[] =
    v.mode === "chart" || v.mode === "salvage" || v.mode === "recover"
      ? []
      : [["watchNotes", "Watch notes", () => c.open("notes")]];
  const marks: Record<string, string> = {
    skills: "helm",
    equipment: "card",
    bearings: "anchor",
    cancel: "close",
    breakdown: "flag",
  };
  links.concat(heading.links ?? []).forEach(([id, label, action], index) => {
    t.add({
      id,
      x: 168 + index * 213,
      y: 277,
      w: 208,
      h: 74,
      action,
      paint: (g) => {
        dial(g, 34, 37, 62);
        picture(
          g,
          "marker-" + (marks[id] ?? "exposed") + ".webp",
          14,
          17,
          40,
          40,
        );
        text(g, label, 72, 37, 133, 25, ivory, "small", "left");
      },
    });
  });
  if (
    v.online &&
    (v.mode === "board" || (v.mode === "cards" && !v.acted.includes(v.me)))
  )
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

export function waitingSailor(c: Controller, sailor: Player, task: string) {
  c.t.add({
    id: "waitingSailor",
    x: 535,
    y: 545,
    w: 630,
    h: 344,
    paint: (g) => {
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
      rule(g, 0, 4, 332);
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

export function condition(c: Controller, selected?: Card) {
  const { t, v } = c;
  const reading = tableWatch(v, selected);
  const warning = reading?.warning;
  ship(c);
  if (reading)
    decisionRail(
      c,
      warning?.title ??
        (reading.projected ? "After this play" : "Before the course"),
      warning?.alternative || "Swimmer +" + reading.watch.exposure + " cold",
      warning ? danger : ivory,
    );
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
