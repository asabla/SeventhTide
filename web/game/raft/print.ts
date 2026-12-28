import { DECISION_BOTTOM } from "../course-layout.ts";
import {
  type Brush,
  pictureSource,
  font,
  text,
  gold,
  ivory,
  danger,
} from "../deck/ink.ts";
import { shade, overprint } from "./pieces.ts";
import type { Controller } from "../deck/controller.ts";

export const foil = "#edbf72";
export const seaGlass = "#a3d8c0";
export const vermilion = "#ff9076";

// Preserve the lower ornament at the foot of the print. Only unprinted
// stock is extended to leave enough space for the live readings.
export function broadside(g: Brush, w: number, h: number, art: string) {
  g.fillStyle = "#061216";
  g.fillRect(0, 0, w, h);
  const plate = pictureSource(art);
  if (plate && art.startsWith("watch-")) {
    const { naturalWidth: sw, naturalHeight: sh } = plate;
    const seam = Math.round(sh * 0.68);
    const top = Math.round(h * 0.54);
    const trim = Math.round(sh * 0.075),
      foot = Math.round((w * trim) / sw);
    g.drawImage(plate, 0, 0, sw, seam, 0, 0, w, top);
    g.drawImage(
      plate,
      0,
      seam,
      sw,
      sh - seam - trim,
      0,
      top - 1,
      w,
      h - top - foot + 2,
    );
    g.drawImage(plate, 0, sh - trim, sw, trim, 0, h - foot, w, foot);
    return;
  }
  if (plate) overprint(g, art, 6, 6, w - 12, h * 0.54, 0.72);
  else compass(g, w, h);
  const bottom = g.createLinearGradient(0, h * 0.36, 0, h * 0.56);
  bottom.addColorStop(0, "#06121600");
  bottom.addColorStop(1, "#061216");
  g.fillStyle = bottom;
  g.fillRect(5, h * 0.36, w - 10, h * 0.21);
  border(g, w, h);
}

function border(g: Brush, w: number, h: number) {
  g.save();
  const metal = g.createLinearGradient(0, 0, w, h);
  metal.addColorStop(0, "#ffdf95");
  metal.addColorStop(0.4, "#9d692c");
  metal.addColorStop(0.75, "#efb851");
  metal.addColorStop(1, "#79502d");
  g.strokeStyle = metal;
  for (const pad of [4, 8]) {
    g.beginPath();
    g.roundRect(pad, pad, w - 2 * pad, h - 2 * pad, 6);
    g.lineWidth = pad === 4 ? 2 : 1;
    g.stroke();
  }
  g.restore();
}

// A hairline and a compass point separate a name from the text below.
export function rule(g: Brush, x: number, y: number, width: number) {
  g.save();
  g.translate(x, y);
  const brass = g.createLinearGradient(-width / 2, 0, width / 2, 0);
  brass.addColorStop(0, "#d4a76200");
  brass.addColorStop(0.5, "#fbd08a");
  brass.addColorStop(1, "#d4a76200");
  g.fillStyle = brass;
  g.fillRect(-width / 2, -0.75, width, 1.5);
  g.rotate(Math.PI / 4);
  g.fillRect(-3, -3, 6, 6);
  g.restore();
}

export function heading(
  c: Controller,
  title: string,
  detail: string,
  critical = false,
) {
  c.t.add({
    id: "decision",
    x: 720,
    y: DECISION_BOTTOM - 76,
    w: 1010,
    h: 152,
    paint(g) {
      shade(g, 1010, 152);
      g.letterSpacing = "2px";
      // Guest signals and crew cover occupy the inner header slots.
      const inner =
        c.v.assistSeats.length ||
        c.v.helmAway ||
        (c.v.online && c.v.mode === "board");
      const span = inner ? 470 : 712;
      const caps = title.toUpperCase();
      g.font = font(43, "title");
      const compact = g.measureText(caps).width > span * 1.08;
      if (compact) g.letterSpacing = "0px";
      text(
        g,
        compact ? title : caps,
        505,
        49,
        span,
        compact ? 40 : 43,
        critical ? danger : gold,
      );
      g.letterSpacing = "0px";
      rule(g, 505, 84, 444);
      // Split long readings near their middle so a tool name or a cost
      // does not end up alone on the second line.
      g.font = font(28, "body");
      const width = g.measureText(detail).width;
      if (width <= 1060) text(g, detail, 505, 123, 874, 28, ivory, "body");
      else {
        let split = 0;
        let score = width;
        for (const match of detail.matchAll(/\s+/g)) {
          const left = detail.slice(0, match.index);
          const bias = left.endsWith(".") || left.endsWith("·") ? 100 : 0;
          const error = Math.abs(g.measureText(left).width - width / 2) - bias;
          if (error < score) {
            score = error;
            split = match.index;
          }
        }
        text(
          g,
          detail.slice(0, split).replace(/\s*·$/, ""),
          505,
          106,
          874,
          26,
          ivory,
          "body",
        );
        text(
          g,
          detail.slice(split).replace(/^\s*·?\s*/, ""),
          505,
          134,
          874,
          26,
          ivory,
          "body",
        );
      }
    },
  });
}

// The deck and illustrations can still be loading when resuming a watch.
function compass(g: Brush, w: number, h: number) {
  g.save();
  g.translate(w / 2, h * 0.27);
  g.strokeStyle = foil;
  g.beginPath();
  g.arc(0, 0, w * 0.18, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 8; i++) {
    g.rotate(Math.PI / 4);
    const tip = w * (i % 2 ? 0.22 : 0.15);
    g.beginPath();
    g.moveTo(-7, 0);
    g.lineTo(0, -tip);
    g.lineTo(7, 0);
    g.stroke();
    g.lineTo(0, 0);
    g.lineTo(0, -tip);
    g.fillStyle = foil;
    g.fill();
  }
  g.restore();
}
