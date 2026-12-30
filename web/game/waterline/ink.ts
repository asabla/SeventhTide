import type { Brush } from "../deck/ink.ts";
export const cream = "#ffeac4",
  dark = "#09181b",
  red = "#ff986a",
  mint = "#91dfd2";
// Deterministic broken edges keep the same impression when a label changes.
export function stroke(g: Brush, w: number, h: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i <= 40; i++)
    g.lineTo(9 + ((w - 18) * i) / 40, 4 + Math.sin(i * 21) * 2);
  for (let i = 0; i <= 12; i++)
    g.lineTo(w - 9 + Math.sin(i * 2.7) * 8, 6 + (i * (h - 12)) / 12);
  for (let i = 40; i >= 0; i--)
    g.lineTo(9 + ((w - 18) * i) / 40, h - 4 + Math.sin(i * 76) * 2);
  for (let i = 12; i >= 0; i--)
    g.lineTo(9 + Math.sin(i * 2.4) * 8, 6 + (i * (h - 12)) / 12);
  g.fill();
}

export function script(
  g: Brush,
  str: string,
  x: number,
  y: number,
  width: number,
  size: number,
  color = cream,
) {
  g.fillStyle = color;
  g.font = "italic 700 " + size + "px Alegreya";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(str, x, y, width);
}

export function paper(g: Brush, w: number, h: number, active = false) {
  g.beginPath();
  g.roundRect(2, 2, w - 4, h - 4, 9);
  g.clip();
  g.fillStyle = cream;
  g.fillRect(0, 0, w, h);
  if (active) {
    g.lineWidth = 13;
    g.strokeStyle = "#ee7746";
    g.stroke();
  }
}
