import { coldLimit, type TideRoute } from "@seventh-tide/rules";
import type { GameView } from "../model.ts";
import {
  type Brush,
  illustration,
  text,
  wrap,
  ink,
  gold,
  ivory,
  redInk,
  greenInk,
} from "../deck/ink.ts";
import { edge, image, stretch } from "./pieces.ts";
import { courseReading } from "./course-reading.ts";

// A torn red pennant marks a fatal course even when the last line wraps.
// Keep the shape and the printed loss independent of colour.
function pennant(g: Brush) {
  g.save();
  g.translate(24, 4);
  g.shadowColor = "#120702";
  g.shadowBlur = 6;
  g.shadowOffsetY = 4;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(53, 0);
  g.lineTo(53, 78);
  g.lineTo(26, 64);
  g.lineTo(0, 78);
  g.closePath();
  g.fillStyle = "#521309";
  g.fill();
  g.clip();
  g.shadowColor = "transparent";
  image(g, "abyss-copper.webp", 0, 0, 53, 78);
  const fold = g.createLinearGradient(0, 0, 53, 0);
  fold.addColorStop(0, "#470800ef");
  fold.addColorStop(0.35, "#c4230bab");
  fold.addColorStop(0.84, "#710903d9");
  fold.addColorStop(1, "#390800db");
  g.fillStyle = fold;
  g.fillRect(0, 0, 53, 78);
  g.strokeStyle = "#f1ba6d";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(4, 0);
  g.lineTo(4, 70);
  g.lineTo(26, 58);
  g.lineTo(49, 70);
  g.lineTo(49, 0);
  g.stroke();
  g.translate(26, 32);
  g.fillStyle = "#ffebbc";
  g.beginPath();
  g.ellipse(0, -2, 16, 14, 0, 0, Math.PI * 2);
  g.fill();
  g.fillRect(-9, 6, 18, 11);
  g.fillStyle = "#41140d";
  for (const sign of [-1, 1]) {
    g.beginPath();
    g.ellipse(7 * sign, 0, 5.1, 4.6, -sign * 0.36, 0, Math.PI * 2);
    g.fill();
    g.fillRect(sign * 3 - 0.8, 12, 1.6, 5);
  }
  g.beginPath();
  g.moveTo(0, 3);
  g.lineTo(3, 9);
  g.lineTo(-3, 9);
  g.fill();
  g.restore();
}

export function courseCard(
  g: Brush,
  v: GameView,
  route: TideRoute,
  w: number,
  h: number,
  active: boolean,
  shared: boolean,
) {
  const r = courseReading(v, route);
  const mid = w / 2;
  g.save();
  g.beginPath();
  g.roundRect(0, 0, w, h, 13);
  g.clip();
  stretch(g, "abyss-face.webp", w, h);
  // Only the upper half of the crew frame is used, including the rope
  // moulding. The order and its consequences sit on different materials.
  g.save();
  g.beginPath();
  g.rect(0, 0, w, 181);
  g.clip();
  stretch(g, "watch-crew.webp", w, 335);
  // A slow image must leave the order and cost available. The art-ready
  // listener replaces the chart as soon as the requested print arrives.
  const print =
    r.art.startsWith("salvage:") || illustration(r.art)
      ? r.art
      : "abyss-back.webp";
  image(g, print, 11, 9, w - 22, 164, 9);
  const shadow = g.createLinearGradient(0, 98, 0, 174);
  shadow.addColorStop(0, "#07131200");
  shadow.addColorStop(0.6, "#041214e0");
  shadow.addColorStop(1, "#041214");
  g.fillStyle = shadow;
  g.fillRect(10, 98, w - 20, 78);
  text(g, route.name, mid, 149, w - 38, 33, gold);
  if (r.fatal) pennant(g);
  const marks = [r.flag, shared ? "" : r.shelter].filter(Boolean);
  if (marks.length) {
    const x = r.fatal ? 78 : 10;
    g.fillStyle = "#04151de3";
    g.fillRect(x, 12, w - x - 10, marks.length * 35);
    marks.forEach((s, i) =>
      text(g, s, (x + w - 10) / 2, 29 + 35 * i, w - x - 19, 24, ivory, "small"),
    );
  }
  g.restore();
  text(g, r.price, mid, 209, w - 42, 28, ink, "small");
  image(g, "marker-ink-cold.webp", 18, 232, 30);
  const step = (w - 61) / v.crew.length;
  for (const [i, p] of v.crew.entries()) {
    const cold = route.forecast.cold[p.seat] ?? 0;
    text(
      g,
      p.name + " " + cold,
      46 + (i + 0.5) * step,
      247,
      step - 4,
      26,
      cold >= coldLimit ? redInk : ink,
      "small",
    );
  }
  g.fillStyle = "#794a2777";
  g.fillRect(31, 271, w - 62, 1.5);
  wrap(
    g,
    r.outcome,
    mid,
    302,
    w - 39,
    28,
    r.fatal ? redInk : greenInk,
    2,
    "center",
    "small",
  );
  g.restore();
  edge(g, w, h, active);
}
