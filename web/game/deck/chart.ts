import { challengeInfo, type CourseId } from "@seventh-tide/rules";
import { bearingReadings, bearingCharterWarning } from "../bearing-reading.ts";
import {
  cancel,
  orderButton,
  prop,
  ring,
  shade,
  image,
} from "../raft/pieces.ts";
import type { Controller } from "./controller.ts";
import { gold, ink, ivory, redInk, teal, text } from "./ink.ts";
import { script, cream, dark, stroke } from "../waterline/ink.ts";

const center = 720;
const landfalls = {
  "course-wreck": 230,
  "course-refuge": center,
  "course-open": 1210,
} satisfies Record<CourseId, number>;
type Bearing = ReturnType<typeof bearingReadings>[number];

// Each target includes the landmark itself and the caption on the wave below it.
function plotBearings(
  c: Controller,
  bearings: Bearing[],
  bearing: Bearing | undefined,
) {
  for (const b of bearings) {
    const active = b === bearing;
    c.t.add({
      id: b.id,
      x: landfalls[b.id],
      y: 406,
      w: 410,
      h: 440,
      cache: JSON.stringify([active, b.name, b.benefit, b.risk]),
      action: () => c.select(active ? "" : b.id),
      paint(g) {
        g.translate(0, active ? 239 : 255);
        g.save();
        g.shadowColor = "#02070d";
        g.shadowBlur = 14;
        stroke(g, 410, 171, active ? cream : dark + "f5");
        g.restore();
        const color = active ? ink : cream;
        script(g, b.name, 205, 41, 354, 44, color);
        text(g, b.benefit, 205, 94, 355, 32, active ? ink : teal, "small");
        text(
          g,
          b.risk,
          205,
          132,
          355,
          31,
          active ? redInk : "#ffae83",
          "small",
        );
        g.beginPath();
        g.moveTo(187, 9);
        g.lineTo(205, -16);
        g.lineTo(223, 9);
        g.fillStyle = active ? cream : dark;
        g.fill();
      },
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
      y: 645,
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
      script(
        g,
        "Reach the rescue cutter",
        152 + (assist ? 258 : 300),
        98,
        assist ? 516 : 600,
        56,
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
    852,
    70,
    false,
    undefined,
    120,
  );
  if (assist) prop(c, "assist", "Crew cover", "mast-invites.webp", 712, 70);
}
