import { challengeInfo, type CourseId } from "@seventh-tide/rules";
import { bearingReadings, bearingCharterWarning } from "../bearing-reading.ts";
import {
  cancel,
  orderButton,
  prop,
  ring,
  shade,
  stretch,
  image,
} from "../raft/pieces.ts";
import type { Controller } from "./controller.ts";
import { plaque } from "./engraving.ts";
import { type Brush, gold, ink, ivory, redInk, teal, text } from "./ink.ts";

// Registration on voyage-chart.webp. The three illustrations share one
// coastline, with the rescue cutter above the lighthouse.
const center = 750;
const landfalls = {
  "course-wreck": { x: center - 370, angle: -Math.PI / 2 },
  "course-refuge": { x: center, angle: 0 },
  "course-open": { x: center + 370, angle: Math.PI / 2 },
} satisfies Record<CourseId, { x: number; angle: number }>;
type Bearing = ReturnType<typeof bearingReadings>[number];

function chartPaper(g: Brush) {
  g.save();
  g.beginPath();
  g.roundRect(4, 4, 1132, 524, 24);
  g.clip();
  stretch(g, "voyage-chart.webp", 1140, 532);
  g.restore();
  g.globalCompositeOperation = "source-atop";
  const light = g.createRadialGradient(420, 265, 80, 540, 260, 680);
  light.addColorStop(0, "#ffca650e");
  light.addColorStop(0.72, "#41241120");
  light.addColorStop(1, "#170d09a8");
  g.fillStyle = light;
  g.fillRect(0, 0, 1140, 532);
  for (const { x } of Object.values(landfalls)) {
    g.save();
    g.translate(x - center + 570, 415);
    g.scale(2.58, 1);
    const wash = g.createRadialGradient(0, 0, 28, 0, 0, 76);
    wash.addColorStop(0, "#ebd3a6ef");
    wash.addColorStop(1, "#ebd3a600");
    g.fillStyle = wash;
    g.fillRect(-76, -76, 152, 152);
    g.restore();
  }
}

// Trace from the chosen landmark to the cutter. Keep the ink independent
// of the paper so a preview does not upload the chart texture again.
function passage(g: Brush, x: number, active: boolean) {
  const side = Math.sign(x - center);
  g.beginPath();
  g.moveTo(x, 152);
  if (side)
    g.bezierCurveTo(
      x + side * 24,
      47,
      center + side * 200,
      8,
      center + side * 63,
      43,
    );
  else g.quadraticCurveTo(x - 15, 105, x, 75);
  g.lineCap = "round";
  g.setLineDash(active ? [11, 9] : [4, 10]);
  if (active) {
    g.strokeStyle = "#ffe598";
    g.lineWidth = 9;
    g.stroke();
  }
  g.lineWidth = active ? 5 : 3;
  g.strokeStyle = active ? "#8b240e" : "#2d261fc2";
  g.stroke();
  g.setLineDash([]);
  g.beginPath();
  g.arc(x, 152, active ? 13 : 9, 0, Math.PI * 2);
  g.fillStyle = active ? "#a02a10" : "#122c2a";
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = "#ffe19c";
  g.stroke();
}

function landmark(g: Brush, b: Bearing, active: boolean) {
  g.save();
  g.translate(12, 179);
  g.shadowBlur = 7;
  g.shadowColor = "#1c0903";
  g.shadowOffsetY = 4;
  plaque(g, 336, 68, active);
  g.restore();
  text(g, b.name, 180, 213, 244, 32, active ? ivory : gold);
  text(g, b.benefit, 180, 269, 332, 30, ink, "small");
  text(g, b.risk, 180, 304, 332, 29, redInk, "small");
}

function compass(c: Controller, b: Bearing | undefined) {
  c.t.add({
    id: "needle",
    x: center - 490,
    y: 222,
    w: 114,
    h: 114,
    cache: "needle",
    angle: b ? landfalls[b.id].angle : -0.36,
    paint(g) {
      g.translate(57, 57);
      g.scale(0.82, 0.82);
      g.shadowColor = "#090501";
      g.shadowBlur = 5;
      g.shadowOffsetY = 3;
      for (const color of ["#b02c10", "#143232"]) {
        g.beginPath();
        g.moveTo(0, -54);
        g.lineTo(-10, 0);
        g.lineTo(10, 0);
        g.closePath();
        g.fillStyle = color;
        g.fill();
        g.strokeStyle = "#ffe39a";
        g.lineWidth = 1.5;
        g.stroke();
        g.rotate(Math.PI);
      }
      ring(g, 0, 0, 9);
    },
  });
}

function plotBearings(
  c: Controller,
  bearings: Bearing[],
  bearing: Bearing | undefined,
) {
  const { t } = c;
  t.add({
    id: "pilotChart",
    x: center,
    y: 410,
    w: 1180,
    h: 572,
    cache: "paper",
    paint(g) {
      g.translate(20, 20);
      g.shadowColor = "#000";
      g.shadowBlur = 19;
      g.shadowOffsetY = 9;
      g.fillStyle = "#22140e";
      g.beginPath();
      g.roundRect(6, 6, 1128, 520, 24);
      g.fill();
      g.shadowColor = "transparent";
      chartPaper(g);
    },
  });
  compass(c, bearing);
  t.add({
    id: "routes",
    x: 720,
    y: 303,
    w: 1440,
    h: 200,
    cache: c.selected,
    paint(g) {
      for (const b of bearings) passage(g, landfalls[b.id].x, b === bearing);
    },
  });
  for (const b of bearings) {
    const active = b === bearing;
    t.add({
      id: b.id,
      x: landfalls[b.id].x,
      y: 444,
      w: 360,
      h: 340,
      cache: JSON.stringify([active, b.name, b.benefit, b.risk]),
      action: () => c.select(active ? "" : b.id),
      paint: (g) => landmark(g, b, active),
    });
  }
}

function previewRoute(c: Controller, bearing: Bearing) {
  const { t } = c;
  const warning = bearingCharterWarning(c.v, bearing.id);
  const hunter = bearing.creature;
  t.add({
    id: "pursuit",
    x: 466,
    y: 733,
    w: 850,
    h: 140,
    cache: JSON.stringify([hunter?.id, bearing.counter]),
    paint(g) {
      if (hunter) {
        g.save();
        g.translate(160, 70);
        image(g, "creature-" + hunter.id + ".webp", -155, -63, 310, 126);
        g.globalCompositeOperation = "destination-in";
        g.scale(2.46, 1);
        const mist = g.createRadialGradient(0, 0, 29, 0, 0, 63);
        mist.addColorStop(0, "white");
        mist.addColorStop(1, "transparent");
        g.fillStyle = mist;
        g.fillRect(-64, -64, 128, 128);
        g.restore();
      }
      g.save();
      g.globalCompositeOperation = "destination-over";
      shade(g, 850, 140);
      g.restore();
      const offset = hunter ? 319 : 64;
      text(
        g,
        hunter?.name ?? "In pursuit",
        offset,
        44,
        505,
        39,
        gold,
        "title",
        "left",
      );
      text(
        g,
        "Use " + bearing.counter,
        offset,
        91,
        510,
        31,
        ivory,
        "small",
        "left",
      );
    },
  });
  if (warning)
    t.add({
      id: "charterWarning",
      x: center,
      y: 629,
      w: 1000,
      h: 62,
      paint(g) {
        g.fillStyle = "#321708ed";
        g.beginPath();
        g.moveTo(40, 8);
        g.lineTo(960, 8);
        g.lineTo(938, 31);
        g.lineTo(960, 54);
        g.lineTo(40, 54);
        g.lineTo(62, 31);
        g.fill();
        text(g, warning, 500, 31, 820, 28, gold, "small");
      },
    });
}

export function chart(c: Controller) {
  const { v, t } = c;
  const bearings = bearingReadings(v.rulesVersion);
  const bearing = bearings.find((b) => b.id === c.selected);
  const charter = challengeInfo(v.challengeId);
  const sailor = v.crew[v.helm];
  const helm = sailor?.name ?? "The helm";
  const waiting = !v.moves.length;
  const waitMessage = v.helmAway ? helm + " is away" : "Waiting for " + helm;
  const assist = Boolean(v.assistSeats.length || v.helmAway);

  t.add({
    id: "chartOrder",
    x: 490,
    y: 79,
    w: 900,
    h: 158,
    paint(g) {
      shade(g, 900, 158);
      if (sailor) {
        image(g, sailor.id + "-badge.webp", 17, 22, 106, 106, 53);
        ring(g, 70, 75, 53);
      }
      const owner = waiting ? waitMessage : helm + " decides";
      const context = [
        owner,
        v.hull + " hull",
        v.brace + " brace",
        charter?.name,
      ]
        .filter(Boolean)
        .join("  ·  ");
      text(
        g,
        context.toUpperCase(),
        152,
        45,
        assist ? 550 : 726,
        30,
        teal,
        "small",
        "left",
      );
      text(
        g,
        "Reach the rescue cutter",
        150,
        99,
        assist ? 550 : 723,
        55,
        gold,
        "title",
        "left",
      );
    },
  });
  plotBearings(c, bearings, bearing);
  t.back = () => c.select("");
  if (!bearing) {
    t.label(
      "instruction",
      v.practice?.hint ??
        (v.helmAway
          ? "Open Crew cover to take the helm."
          : waiting
            ? "Inspect a landmark while " + helm + " chooses the bearing."
            : "Select a landmark to preview your route."),
      720,
      732,
      1250,
      37,
      gold,
    );
  } else {
    previewRoute(c, bearing);
    cancel(c, 1302, 730);
    if (v.moves.some((m) => m.id === bearing.id))
      orderButton(
        c,
        "decision",
        "Set bearing",
        1062,
        730,
        () => c.act(bearing.id),
        335,
        false,
        bearing.bearing,
      );
    else t.label("waiting", waitMessage, 1062, 730, 320, 31);
  }
  prop(
    c,
    "chart",
    "Bearings",
    "mast-rules.webp",
    1006,
    76,
    false,
    undefined,
    120,
  );
  if (assist) prop(c, "assist", "Crew cover", "mast-invites.webp", 859, 76);
}
