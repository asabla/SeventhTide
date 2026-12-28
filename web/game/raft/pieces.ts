import { rigs } from "@seventh-tide/rules";
import type { Controller } from "../deck/controller.ts";
import {
  illustration,
  picture,
  text,
  wrap,
  ivory,
  danger,
  gold,
  type Brush,
} from "../deck/ink.ts";
import type { Player } from "../model.ts";

export function image(
  g: Brush,
  key: string,
  x: number,
  y: number,
  w: number,
  h = w,
  r = 0,
  anchor = 0.5,
) {
  picture(g, key, x, y, w, h, r, anchor, true);
}
export function stretch(g: Brush, key: string, w: number, h: number) {
  const img = illustration(key);
  if (img) g.drawImage(img, 0, 0, w, h);
}

export function cardFrame(g: Brush, w: number, h: number, name: string) {
  stretch(g, "storm-card.webp", w, h);
  g.fillStyle = "#031119ee";
  g.fillRect(w * 0.105, h * 0.054, w * 0.79, h * 0.11);
  text(g, name, w / 2, h * 0.107, w * 0.765, 30, gold);
}

export function shade(g: Brush, w: number, h: number) {
  g.save();
  g.translate(w / 2, h / 2);
  g.scale(w / 2, h / 2);
  const pool = g.createRadialGradient(0, 0, 0.24, 0, 0, 1.05);
  pool.addColorStop(0, "#02090fee");
  pool.addColorStop(0.58, "#02090fba");
  pool.addColorStop(1, "#02090f00");
  g.fillStyle = pool;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

export function line(
  c: Controller,
  id: string,
  title: string,
  y: number,
  detail: string | readonly [string, string] = "",
  critical = false,
  width = 680,
) {
  const h = detail ? 139 : 90;
  c.t.add({
    id,
    x: 720,
    y,
    w: width,
    h,
    paint(g) {
      shade(g, width, h);
      text(
        g,
        title,
        width / 2,
        detail ? 44 : 45,
        width * 0.82,
        detail ? 40 : 30,
        critical ? danger : detail ? gold : ivory,
        detail ? "title" : "small",
      );
      if (typeof detail !== "string") {
        text(g, detail[0], width / 2, 76, width * 0.86, 27, ivory, "small");
        text(g, detail[1], width / 2, 106, width * 0.86, 26, gold, "small");
      } else if (detail)
        wrap(
          g,
          detail,
          width / 2,
          89,
          width * 0.8,
          27,
          ivory,
          2,
          "center",
          "small",
        );
    },
  });
}

export function edge(g: Brush, w: number, h: number, active: boolean) {
  if (!active) return;
  g.save();
  g.strokeStyle = "#ffe483";
  g.lineWidth = 5;
  g.shadowBlur = 15;
  g.shadowColor = "#ff9200";
  g.beginPath();
  g.roundRect(3, 3, w - 6, h - 6, 9);
  g.stroke();
  g.restore();
}
export function ring(g: Brush, x: number, y: number, r: number) {
  const brass = g.createLinearGradient(x - r, y - r, x + r, y + r);
  for (const [i, color] of [
    "#945421",
    "#ffe897",
    "#66381a",
    "#fbd892",
    "#633414",
  ].entries())
    brass.addColorStop(i * 0.25, color);
  g.strokeStyle = brass;
  g.lineWidth = 5;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.stroke();
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(x, y, r - 5, 0, 7);
  g.stroke();
}

export function portrait(
  g: Brush,
  p: Player,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  image(g, p.id + ".webp", x, y, w, h, 4, 0.16);
  if (p.cold < 2) return;
  g.save();
  g.translate(x, y);
  const ice = g.createLinearGradient(0, h, 0, 0);
  ice.addColorStop(0, "#c4faff");
  ice.addColorStop(0.2, "#5da2b977");
  ice.addColorStop(1, "#24729300");
  g.fillStyle = ice;
  g.globalAlpha = p.cold * 0.21;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#e0fcff";
  g.lineWidth = 1.4;
  // Frost grows along the cold brass edge, leaving the face exposed.
  for (let i = 0; i < 28; i++) {
    g.save();
    const side = i % 2;
    const rise = ((i * 17) % 29) / 29;
    g.translate(side * w, h * (0.94 - rise * 0.23 * (p.cold - 1)));
    g.rotate((side ? -1 : 1) * (0.5 + Math.sin(i * 18) * 0.59));
    const length = ((0.055 + ((i * 19) % 29) / 242) * h * (p.cold - 1)) / 2;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -length);
    for (let j = 1; j <= 4; j++) {
      const branch = -length * j * 0.17;
      for (const sign of [-1, 1]) {
        g.moveTo(0, branch);
        g.lineTo(sign * 0.15 * length, branch - length * 0.19);
      }
    }
    g.stroke();
    g.restore();
  }
  g.restore();
}

export function orderButton(
  c: Controller,
  id: string,
  label: string,
  x: number,
  y: number,
  action: () => void,
  w = 340,
  alert = false,
  sub = "",
) {
  const h = sub ? 110 : 92;
  c.t.add({
    id,
    x,
    y,
    w,
    h,
    action,
    paint(g) {
      g.save();
      const plate = new Path2D();
      plate.moveTo(3, h / 2);
      plate.lineTo(27, 6);
      plate.lineTo(w - 27, 6);
      plate.lineTo(w - 3, h / 2);
      plate.lineTo(w - 27, h - 6);
      plate.lineTo(27, h - 6);
      plate.closePath();
      g.shadowColor = "#010404";
      g.shadowBlur = 7;
      g.shadowOffsetY = 5;
      g.strokeStyle = "#180f08";
      g.lineWidth = 4;
      g.stroke(plate);
      g.shadowColor = "transparent";
      g.clip(plate);
      image(
        g,
        alert ? "abyss-copper.webp" : "abyss-verdigris.webp",
        0,
        0,
        w,
        h,
      );
      g.fillStyle = alert ? "#770903a1" : "#02514983";
      g.fillRect(0, 0, w, h);
      const brass = g.createLinearGradient(0, 0, 24, h);
      for (const [i, tone] of [
        "#643615",
        "#ffe4a0",
        "#aa6b2f",
        "#f7ce7d",
        "#58341d",
      ].entries())
        brass.addColorStop(i / 4, tone);
      g.strokeStyle = "#1e1009";
      g.lineWidth = 17;
      g.stroke(plate);
      g.strokeStyle = brass;
      g.lineWidth = 13;
      g.stroke(plate);
      g.strokeStyle = "#563118";
      g.lineWidth = 6;
      g.stroke(plate);
      g.fillStyle = brass;
      for (const px of [26, w - 26]) {
        g.beginPath();
        g.moveTo(px - 6, h / 2);
        g.lineTo(px, h / 2 - 11);
        g.lineTo(px + 6, h / 2);
        g.lineTo(px, h / 2 + 11);
        g.fill();
      }
      g.restore();
      text(g, label, w / 2, sub ? 39 : h / 2, w - 75, sub ? 29 : 34, "#fff0c4");
      if (sub) text(g, sub, w / 2, 73, w - 59, 25, ivory, "small");
    },
  });
}
export function cancel(
  c: Controller,
  x: number,
  y: number,
  action = () => c.select(""),
) {
  c.t.back = action;
  c.t.add({
    id: "putBack",
    x,
    y,
    w: 110,
    h: 90,
    action,
    paint(g) {
      image(g, "abyss-copper.webp", 26, 3, 58, 58, 29);
      ring(g, 55, 32, 28);
      image(g, "marker-close.webp", 36, 13, 38);
      text(
        g,
        c.panel === "choices" ? "Back" : "Cancel",
        55,
        75,
        105,
        24,
        ivory,
        "small",
      );
    },
  });
}

export function prop(
  c: Controller,
  id: Parameters<Controller["open"]>[0],
  label: string,
  key: string,
  x: number,
  y: number,
  big = false,
) {
  const d = big ? 140 : 76,
    w = big ? 230 : 134;
  c.t.add({
    id,
    x,
    y,
    w,
    h: d + 39,
    action: () => c.open(id),
    paint(g) {
      g.shadowBlur = 9;
      g.shadowOffsetY = 6;
      g.shadowColor = "black";
      if (id === "equipment") {
        g.save();
        g.translate(w / 2, d / 2);
        g.rotate(-0.16);
        image(g, key, -27, -37, 54, 74, 4);
        g.rotate(0.32);
        image(g, key, -14, -32, 54, 74, 4);
        g.restore();
      } else image(g, key, (w - d) / 2, 3, d, d, big ? d / 2 : 0);
      g.shadowColor = "transparent";
      if (big) ring(g, w / 2, d / 2 + 3, d / 2 - 1);
      text(
        g,
        label,
        w / 2,
        d + 20,
        w - 5,
        big ? 32 : 25,
        gold,
        big ? "title" : "small",
      );
    },
  });
}
export function belongings(c: Controller) {
  const { v, t } = c;
  t.add({
    id: "condition",
    x: 181,
    y: 75,
    w: 350,
    h: 143,
    paint(g) {
      image(g, "abyss-verdigris.webp", 14, 12, 116, 116, 58);
      ring(g, 72, 70, 56);
      text(
        g,
        v.practice ? "Drill" : v.tide === 8 ? "Final" : "Tide",
        72,
        48,
        90,
        25,
        gold,
      );
      text(g, String(v.practice?.step ?? v.tide), 72, 87, 82, 52);
      for (const [i, key] of ["hull", "brace"].entries()) {
        image(g, "marker-" + key + ".webp", 142, 13 + 45 * i, 47);
        text(
          g,
          i ? "Brace  " + v.brace : "Hull  " + v.hull + "/5",
          198,
          37 + 45 * i,
          145,
          30,
          !i && v.hull < 3 ? danger : ivory,
          "small",
          "left",
        );
      }
      if (v.rig)
        text(g, rigs[v.rig].name, 149, 123, 185, 24, gold, "small", "left");
    },
  });
  prop(c, "log", "Logbook", "mast-entries.webp", 1351, 70);
  prop(c, "notes", "Watch notes", "mast-rules.webp", 1216, 70);
  if (
    v.online &&
    (v.mode === "board" || (v.mode === "cards" && !v.acted.includes(v.me)))
  )
    prop(c, "signals", "Signals", "mast-pennant.webp", 1080, 70);
  if (v.assistSeats.length || v.helmAway)
    prop(c, "assist", "Crew cover", "mast-invites.webp", 355, 70);
}
