import { paper, script } from "../waterline/ink.ts";
import { ink, redInk, greenInk, illustration } from "../deck/ink.ts";
import { overprint } from "./pieces.ts";
import { coldLimit, type TideRoute } from "@seventh-tide/rules";
import type { GameView } from "../model.ts";
import { type Brush, text, wrap, ivory } from "../deck/ink.ts";
import { image } from "./pieces.ts";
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
  paper(g, w, h, active);
  const tile = ["watch-cut.webp", "watch-pry.webp", "watch-haul.webp"].indexOf(
    r.art,
  );
  const atlas = tile >= 0 ? illustration("prints.webp") : undefined;
  if (atlas) {
    const i = tile + 2,
      d = h * 0.476;
    g.drawImage(
      atlas,
      (i % 3) * 512,
      Math.floor(i / 3) * 512,
      512,
      512,
      (w - d) / 2,
      10,
      d,
      d,
    );
  } else if (r.art.startsWith("watch-")) {
    const img = illustration(r.art);
    if (img)
      g.drawImage(
        img,
        img.width * 0.055,
        img.height * 0.045,
        img.width * 0.89,
        img.height * 0.56,
        13,
        13,
        w - 26,
        h * 0.46,
      );
  } else overprint(g, r.art, 13, 13, w - 26, h * 0.46, 0.46);
  script(g, route.name, mid, h * 0.558, w - 36, 36, ink);
  g.fillStyle = "#543a2c88";
  g.fillRect(22, h * 0.62, w - 44, 2);
  if (r.fatal) pennant(g);
  // Fatal outcomes need both lines at the foot of the card. Keep the
  // creature's part of the cost beside the pennant, including in review.
  const foot = r.mimic && !r.fatal;
  const marks = [
    r.fatal ? r.mimic : "",
    r.flag,
    shared ? "" : r.shelter,
  ].filter(Boolean);
  if (marks.length) {
    const x = r.fatal ? 78 : 10;
    g.fillStyle = "#04151de3";
    g.fillRect(x, 12, w - x - 10, marks.length * 35);
    marks.forEach((s, i) =>
      text(g, s, (x + w - 10) / 2, 29 + 35 * i, w - x - 19, 24, ivory, "small"),
    );
  }
  text(
    g,
    r.price,
    mid,
    h * 0.688,
    w - 44,
    26,
    route.forecast.hull < v.hull ? redInk : ink,
    "body",
  );
  image(g, "marker-cold.webp", 21, h * 0.775 - 14, 28);
  const step = (w - 70) / v.crew.length;
  for (const [i, p] of v.crew.entries()) {
    const cold = route.forecast.cold[p.seat] ?? 0;
    text(
      g,
      p.name + " " + cold,
      49 + (i + 0.5) * step,
      h * 0.775,
      step - 7,
      24,
      cold >= coldLimit ? redInk : ink,
      "small",
    );
  }
  if (foot)
    text(
      g,
      r.mimic,
      mid,
      h * 0.85,
      w - 44,
      24,
      r.impact ? redInk : greenInk,
      "small",
    );
  wrap(
    g,
    r.outcome,
    mid,
    h * (foot ? 0.915 : 0.88),
    w - 44,
    foot ? 24 : 26,
    r.fatal ? redInk : greenInk,
    foot ? 1 : 2,
    "center",
    "title",
  );
}
