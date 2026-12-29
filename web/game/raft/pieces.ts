import { audioSettings } from "../../sound.ts";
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
// Print the engraving over the original colours without altering the ledger.
export function overprint(
  g: Brush,
  key: string,
  x: number,
  y: number,
  w: number,
  h: number,
  amount: number,
  anchor = 0.5,
) {
  image(g, key, x, y, w, h, 4, anchor);
  g.save();
  g.globalCompositeOperation = "overlay";
  g.globalAlpha = amount;
  picture(g, key, x, y, w, h, 4, anchor);
  g.restore();
}

export function stretch(g: Brush, key: string, w: number, h: number) {
  const img = illustration(key);
  if (img) g.drawImage(img, 0, 0, w, h);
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
  overprint(g, p.id + ".webp", x, y, w, h, 0.5, 0.16);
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
      // Preserve the compass roses at both ends. Only the enamel can stretch.
      const sheet = illustration("watch-order.webp");
      const cap = Math.min(50, w * 0.15);
      if (sheet) {
        const { naturalWidth: sw, naturalHeight: sh } = sheet;
        const rim = Math.round(sw * 0.12);
        g.drawImage(sheet, 0, 0, rim, sh, 0, 0, cap, h);
        g.drawImage(
          sheet,
          rim,
          0,
          sw - 2 * rim,
          sh,
          cap - 1,
          0,
          w - 2 * cap + 2,
          h,
        );
        g.drawImage(sheet, sw - rim, 0, rim, sh, w - cap, 0, cap, h);
      } else {
        g.fillStyle = "#042223";
        g.beginPath();
        g.roundRect(4, 6, w - 8, h - 12, 20);
        g.fill();
        g.strokeStyle = gold;
        g.lineWidth = 2;
        g.stroke();
      }
      if (alert) {
        g.save();
        g.globalCompositeOperation = "source-atop";
        const stain = g.createLinearGradient(0, 0, w, 0);
        stain.addColorStop(0, "#430a0100");
        stain.addColorStop(0.18, "#821707db");
        stain.addColorStop(0.82, "#821707db");
        stain.addColorStop(1, "#430a0100");
        g.fillStyle = stain;
        g.fillRect(0, h * 0.105, w, h * 0.765);
        g.restore();
      }
      const span = w - 2 * cap - 18;
      text(
        g,
        label,
        w / 2,
        sub ? 39 : h * 0.488,
        span,
        sub ? 28 : 33,
        "#fff0c4",
      );
      if (sub) text(g, sub, w / 2, 72, span, 25, ivory, "small");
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
      image(g, "abyss-copper.webp", 23, 1, 64, 64, 32);
      ring(g, 55, 33, 31);
      image(g, "marker-close.webp", 34, 12, 42);
      text(
        g,
        c.panel === "choices" ? "Back" : "Cancel",
        55,
        78,
        105,
        26,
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
  action = () => c.open(id),
  width = 134,
) {
  const d = big ? 136 : 72,
    w = big ? 230 : width;
  c.t.add({
    id,
    x,
    y,
    w,
    h: d + 44,
    action,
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
        d + 25,
        w - 5,
        big ? 32 : 25,
        gold,
        big ? "title" : "body",
      );
    },
  });
}
export function belongings(c: Controller, payment: boolean) {
  const { v, t } = c;
  t.add({
    id: "condition",
    x: 197,
    y: 88,
    w: 350,
    h: 143,
    paint(g) {
      shade(g, 350, 143);
      const tide = v.practice
        ? "Drill " + v.practice.step
        : v.tide === 8
          ? "Final crossing"
          : "Tide " + v.tide;
      g.letterSpacing = "2px";
      text(g, tide.toUpperCase(), 27, 31, 230, 31, gold, "title", "left");
      g.letterSpacing = "0px";
      for (const [i, key] of ["hull", "brace"].entries()) {
        const x = 23 + i * 148;
        image(g, "marker-" + key + ".webp", x, 54, 34);
        text(
          g,
          i ? "Brace " + v.brace : "Hull " + v.hull + "/5",
          x + 40,
          71,
          100,
          26,
          !i && v.hull < 3 ? danger : ivory,
          "body",
          "left",
        );
      }
      if (v.rig)
        text(g, rigs[v.rig].name, 28, 111, 235, 23, gold, "body", "left");
    },
  });
  // Keep the sound and menu slots fixed when signals appear or disappear.
  const header = (
    id: Parameters<Controller["open"]>[0],
    label: string,
    art: string,
    slot: number,
    action?: () => void,
  ) => prop(c, id, label, art, 1356 - slot * 118, 80, false, action, 112);
  const on = audioSettings().enabled;
  header("log", "Menu", "mast-entries.webp", 0);
  header(
    "sound",
    on ? "Sound on" : "Sound off",
    on ? "mast-bell.webp" : "mast-bell-muted.webp",
    1,
    () => c.toggleSound(),
  );
  if (payment) return;
  header("notes", "Watch notes", "mast-rules.webp", 2);
  if (
    v.online &&
    (v.mode === "board" || (v.mode === "cards" && !v.acted.includes(v.me)))
  )
    header("signals", "Signals", "mast-pennant.webp", 3);
  if (v.assistSeats.length || v.helmAway)
    prop(c, "assist", "Crew cover", "mast-invites.webp", 386, 84);
}
