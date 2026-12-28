import { coal, bone, blood } from "./palette.ts";
export { coal, bone, blood };
import type { Brush } from "../deck/ink.ts";
import type { Table } from "../deck/table.ts";
import type { Face } from "../world/surface.ts";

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

// A small repeat of dry pigment survives both rendering paths. Apply it
// directly to the wet paint on a cache miss, without a screen-sized overlay.
let specks: HTMLCanvasElement | undefined;
function tooth(g: Brush, left: number, top: number, w: number, h: number) {
  if (!specks) {
    const sheet = document.createElement("canvas");
    sheet.width = sheet.height = 193;
    const c = sheet.getContext("2d");
    if (!c) return;
    const { roll } = burin(c);
    const pixels = c.createImageData(193, 193);
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data[i] = 11;
      pixels.data[i + 1] = 34;
      pixels.data[i + 2] = 39;
      pixels.data[i + 3] = roll(11) ? roll(24) : roll(110);
    }
    c.putImageData(pixels, 0, 0);
    specks = sheet;
  }
  const tile = g.createPattern(specks, "repeat");
  if (tile) {
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = tile;
    g.fillRect(left, top, w, h);
  }
}

export function printBlock(
  table: Table,
  id: string,
  [left, top, w, h]: Bounds,
  draw: (p: Pen) => void,
  animate?: Motion,
  cache = "",
  loop = false,
) {
  table.add({
    id: "block-" + id,
    x: left + w / 2,
    y: top + h / 2,
    w,
    h,
    cache,
    loop,
    paint(g) {
      g.translate(-left, -top);
      g.save();
      draw(burin(g));
      g.restore();
      if (w > 16) tooth(g, left, top, w, h);
    },
    ...(animate ? { animate } : {}),
  });
}
