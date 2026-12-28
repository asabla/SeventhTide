import { brush } from "../world/surface.ts";
import { assets } from "../art.ts";
const names = new Map(assets.map((a) => [a.name, a.url]));
const ready = new Set<string>();
const pictures = new Map<string, HTMLImageElement>();
const failed = new Set<string>();
export const ivory = "#f8eaca",
  gold = "#e3b87c",
  teal = "#91dfce",
  danger = "#ff977f",
  ink = "#2b1d16",
  redInk = "#812415",
  greenInk = "#104944";
export type Brush = CanvasRenderingContext2D;

export function illustration(name: string) {
  const img = preparePicture(name);
  if (!img) return undefined;
  if (ready.has(name)) return img;
  pending.add(name);
  return undefined;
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
) {
  const salvage = key.startsWith("salvage:");
  const img = illustration(salvage ? "storm-salvage.webp" : key);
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
  g.drawImage(
    img,
    (sw - w / scale) / 2,
    step * row + inset + (sh - h / scale) * anchorY,
    w / scale,
    h / scale,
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
function font(size: number, style: Style) {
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
    g.shadowBlur = 6;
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
  const radius = paper ? 11 : 8;
  g.beginPath();
  g.roundRect(1, 1, w - 2, h - 2, radius);
  g.fillStyle = paper ? "#e0c596" : active ? "#6a3018" : "#102526";
  g.fill();
  g.save();
  g.clip();
  if (paper) picture(g, "abyss-face.webp", 0, 0, w, h);
  else {
    picture(
      g,
      active ? "abyss-copper.webp" : "abyss-verdigris.webp",
      0,
      0,
      w,
      h,
    );
    const shade = g.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, "#ffdf922d");
    shade.addColorStop(0.08, "#090d1222");
    shade.addColorStop(1, "#070a0a91");
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
  }
  g.restore();
  const rim = g.createLinearGradient(0, 0, w, h);
  rim.addColorStop(0, "#f0ca82");
  rim.addColorStop(0.3, "#815635");
  rim.addColorStop(0.7, active ? "#ffe09b" : "#c89b5b");
  rim.addColorStop(1, "#704735");
  g.strokeStyle = rim;
  g.lineWidth = active ? 4 : 2;
  g.beginPath();
  g.roundRect(2, 2, w - 4, h - 4, radius);
  g.stroke();
  g.strokeStyle = paper ? "#452a19" : "#e7c68a77";
  g.lineWidth = 1;
  g.beginPath();
  g.roundRect(6, 6, w - 12, h - 12, radius - 3);
  g.stroke();
  if (!paper)
    for (const x of [11, w - 11])
      for (const y of [11, h - 11]) {
        g.beginPath();
        g.arc(x, y, 2.4, 0, 7);
        g.fillStyle = "#c59e63";
        g.fill();
      }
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
