import { coal, bone } from "../woodcut/palette.ts";
import { cut, impression } from "./stock.ts";
import { brush } from "../world/surface.ts";
import { assets } from "../art.ts";
const names = new Map(assets.map((a) => [a.name, a.url]));
const ready = new Set<string>();
const pictures = new Map<string, HTMLImageElement>();
const failed = new Set<string>();
export const ivory = bone,
  gold = "#f4dfb9",
  teal = "#acd5ca",
  danger = "#ff9781",
  ink = coal,
  redInk = "#a32617",
  greenInk = "#104944";
export type Brush = CanvasRenderingContext2D;

export function illustration(name: string) {
  const img = preparePicture(name);
  if (!img) return undefined;
  if (ready.has(name)) return img;
  pending.add(name);
  return undefined;
}

export function pictureSource(key: string) {
  return illustration(key.startsWith("salvage:") ? "storm-salvage.webp" : key);
}

export function picture(
  g: Brush,
  key: string,
  x: number,
  y: number,
  w: number,
  h: number,
  round = 0,
  anchorY = 0.5,
  original = false,
) {
  const salvage = key.startsWith("salvage:");
  const img = pictureSource(key);
  if (!img) return;
  const sw = img.naturalWidth;
  const row = salvage
    ? Math.max(0, ["locker", "canvas", "spar"].indexOf(key.slice(8)))
    : 0;
  const step = img.naturalHeight / (salvage ? 3 : 1);
  // Inset the printed scene to keep the adjacent row out of the filter.
  const inset = salvage ? 3 : 0;
  const sh = step - 2 * inset;
  const scale = Math.max(w / sw, h / sh);
  g.save();
  g.beginPath();
  g.roundRect(x, y, w, h, round);
  g.clip();
  const printed = original ? img : impression(img);
  const ratio = printed.width / sw;
  g.drawImage(
    printed,
    ((sw - w / scale) / 2) * ratio,
    (step * row + inset + (sh - h / scale) * anchorY) * ratio,
    (w / scale) * ratio,
    (h / scale) * ratio,
    x,
    y,
    w,
    h,
  );
  g.restore();
}

const pending = new Set<string>();
export function print(
  w: number,
  h: number,
  paint: (g: Brush) => void,
  sheet = document.createElement("canvas"),
) {
  const scale = Math.min(1.6, 2048 / w);
  if (sheet.width !== Math.ceil(w * scale)) sheet.width = Math.ceil(w * scale);
  if (sheet.height !== Math.ceil(h * scale))
    sheet.height = Math.ceil(h * scale);
  const g = brush(sheet);
  g.clearRect(0, 0, sheet.width, sheet.height);
  g.save();
  g.scale(scale, scale);
  pending.clear();
  paint(g);
  g.restore();
  return { sheet, missing: new Set(pending) };
}

type Style = "title" | "small" | "body";
export function font(size: number, style: Style) {
  return (
    (style === "body" ? "400 " : "700 ") +
    size +
    "px " +
    (style === "small" ? '"Barlow Condensed"' : "Alegreya")
  );
}

export function text(
  g: Brush,
  str: string,
  x: number,
  y: number,
  width: number,
  size: number,
  color = ivory,
  style: Style = "title",
  align: CanvasTextAlign = "center",
) {
  g.font = font(size, style);
  g.textAlign = align;
  g.textBaseline = "middle";
  if (color !== ink && color !== redInk && color !== greenInk) {
    g.shadowColor = "#02090b";
    g.shadowBlur = 2;
    g.shadowOffsetY = 2;
  }
  g.fillStyle = color;
  g.fillText(str, x, y, width);
  g.shadowColor = "transparent";
  g.shadowBlur = 0;
  g.shadowOffsetY = 0;
}

export function wrap(
  g: Brush,
  str: string,
  x: number,
  y: number,
  w: number,
  size: number,
  color = ink,
  lines = 2,
  align: CanvasTextAlign = "center",
  style: Style = "body",
) {
  g.font = font(size, style);
  const rows: string[] = [];
  let line = "";
  for (const word of str.split(" ")) {
    const next = line ? line + " " + word : word;
    if (g.measureText(next).width > w && rows.length < lines - 1 && line) {
      rows.push(line);
      line = word;
    } else line = next;
  }
  rows.push(line);
  rows.forEach((s, i) =>
    text(
      g,
      s,
      x,
      y + size * 1.04 * (i - (rows.length - 1) / 2),
      w,
      size,
      color,
      style,
      align,
    ),
  );
}

export function frame(
  g: Brush,
  w: number,
  h: number,
  active = false,
  paper = false,
) {
  cut(g, w, h, paper ? ivory : active ? "#9e3022" : "#0b2227");
  g.strokeStyle = paper ? ink : active ? ivory : "#b2baa578";
  g.lineWidth = active ? 4 : 1.75;
  g.stroke();
}

export function preparePicture(name: string) {
  const url = names.get(name);
  if (!url || failed.has(name)) return undefined;
  const cached = pictures.get(name);
  if (cached) return cached;
  const img = new Image();
  img.addEventListener("load", () => {
    ready.add(name);
    window.dispatchEvent(new CustomEvent("art-ready", { detail: name }));
  });
  img.addEventListener("error", () => failed.add(name));
  img.src = url;
  pictures.set(name, img);
  return img;
}
