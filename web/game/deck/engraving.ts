import { cut } from "./stock.ts";
import { picture, text, ink, type Brush } from "./ink.ts";
import { printTag } from "./tag.ts";
import { coal, printTool, toolPrint } from "./tool-prints.ts";

export function engravedCard(
  g: Brush,
  w: number,
  h: number,
  name: string,
  art: string,
  foot: number,
  active: boolean,
  anchorY = 0.5,
) {
  const { base, title, rule, top, scale } = printTag(g, w, h, foot, active);
  const block = toolPrint(art);
  const side = w * 0.062;
  if (block) {
    printTool(g, block, w * 0.093, top, w * 0.814, rule - top - 2 * scale);
    g.fillStyle = coal;
    g.fillRect(side, rule, w - side * 2, 3 * scale);
    text(g, name, w / 2, (rule + base) / 2, w - side * 2, title, ink, "small");
  } else {
    // Crew banners cover the bottom of the portrait. Print its name above.
    text(g, name, w / 2, top + title * 0.23, w - side * 2, title, ink, "small");
    const start = top + title * 0.87;
    picture(g, art, side, start, w - side * 2, base - start - 3, 0, anchorY);
  }
  return base;
}

export function plaque(g: Brush, w: number, h: number, active: boolean) {
  g.save();
  g.translate(0, 2);
  cut(g, w, h - 4, active ? "#ac2a1a" : "#0b2227");
  g.strokeStyle = active ? "#efdfbbaa" : "#efdfbb66";
  g.lineWidth = 1.5;
  g.stroke();
  g.restore();
}

export function dial(g: Brush, x: number, y: number, d: number) {
  g.beginPath();
  g.arc(x, y, d * 0.48, 0, Math.PI * 2);
  g.fillStyle = "#0b2227";
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = "#efdfbb";
  g.stroke();
}
