import type { Brush } from "../deck/ink.ts";
import type { Table } from "../deck/table.ts";
import type { Face } from "../world/surface.ts";

export const coal = "#0b2227",
  bone = "#efdfbb",
  blood = "#bb3121";

// All paths are in the same 1440 × 810 frame. A separate seed per plate
// keeps its hatch marks in place if another plate is added or removed.
export function burin(g: Brush) {
  let seed = 43;
  function roll(n: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  }
  const impress = g.fill.bind(g);
  function path(d: string, colour = coal) {
    g.fillStyle = colour;
    impress(new Path2D(d));
  }
  function dot(x: number, y: number, r: number, colour = coal) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = colour;
    g.fill();
  }
  function line(d: string, width = 2, colour = coal) {
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.stroke(new Path2D(d));
  }
  function hatch(d: string, cut: () => void) {
    g.save();
    g.clip(new Path2D(d));
    cut();
    g.restore();
  }
  return { g, roll, path, dot, line, hatch };
}
export type Pen = ReturnType<typeof burin>;
export type Bounds = [left: number, top: number, width: number, height: number];
type Motion = (f: Face, time: number) => void;

// The centre of a cropped plate must follow the arc around its actual hinge.
export function hinge(
  f: Pick<Face, "x" | "y" | "angle">,
  x: number,
  y: number,
  angle: number,
) {
  const dx = f.x - x,
    dy = f.y - y;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  f.x = x + dx * c - dy * s;
  f.y = y + dx * s + dy * c;
  f.angle += angle;
}

export function printBlock(
  table: Table,
  id: string,
  [left, top, w, h]: Bounds,
  draw: (p: Pen) => void,
  animate?: Motion,
  cache = "",
) {
  table.add({
    id: "block-" + id,
    x: left + w / 2,
    y: top + h / 2,
    w,
    h,
    cache,
    paint(g) {
      g.translate(-left, -top);
      draw(burin(g));
    },
    ...(animate ? { animate } : {}),
  });
}
