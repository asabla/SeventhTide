import { type Brush } from "./ink.ts";
import { stroke } from "../waterline/ink.ts";
export function plaque(g: Brush, w: number, h: number, active: boolean) {
  stroke(g, w, h, active ? "#aa351b" : "#102c30");
  return Math.min(20, w * 0.1);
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
