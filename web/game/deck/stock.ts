import { brush } from "../world/surface.ts";

// Keep source art intact for the ledger. Quantise the smaller print once,
// when the corresponding picture is ready. Don't read back the game canvas.
const prints = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
export function impression(img: HTMLImageElement) {
  const prior = prints.get(img);
  if (prior) return prior;
  const sheet = document.createElement("canvas");
  const scale = Math.min(1, 768 / img.naturalWidth);
  sheet.width = Math.round(img.naturalWidth * scale);
  sheet.height = Math.round(img.naturalHeight * scale);
  const g = brush(sheet);
  g.drawImage(img, 0, 0, sheet.width, sheet.height);
  const pixels = g.getImageData(0, 0, sheet.width, sheet.height);
  const d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    const x = (i / 4) % sheet.width,
      y = Math.floor(i / 4 / sheet.width);
    const hatch = (x + y * 2) % 7 < 2 ? -14 : 4;
    const light =
      (d[i] ?? 0) * 0.25 +
      (d[i + 1] ?? 0) * 0.62 +
      (d[i + 2] ?? 0) * 0.13 +
      hatch;
    const t =
      light < 38
        ? 0
        : light < 68
          ? 0.14
          : light < 95
            ? 0.38
            : light < 124
              ? 0.67
              : light < 166
                ? 0.87
                : 1;
    d[i] = 11 + 228 * t;
    d[i + 1] = 34 + 189 * t;
    d[i + 2] = 39 + 148 * t;
  }
  g.putImageData(pixels, 0, 0);
  prints.set(img, sheet);
  return sheet;
}
let flecks: HTMLCanvasElement | undefined;
function fibre() {
  if (flecks) return flecks;
  const paper = document.createElement("canvas");
  paper.width = paper.height = 192;
  const g = brush(paper);
  let seed = 341;
  function roll() {
    seed = Math.imul(seed, 16807) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 8200; i++) {
    g.fillStyle = roll() > 0.5 ? "#0714181d" : "#fff7dd2b";
    g.fillRect(roll() * 192, roll() * 192, roll() * 1.7, roll() * 1.7);
  }
  flecks = paper;
  return paper;
}
export function cut(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  fill: string,
) {
  g.beginPath();
  g.moveTo(2, 3);
  g.lineTo(w * 0.37, 1);
  g.lineTo(w * 0.67, 3);
  g.lineTo(w - 4, 1);
  g.lineTo(w - 1, h * 0.22);
  g.lineTo(w - 5, h * 0.65);
  g.lineTo(w - 2, h - 3);
  g.lineTo(w * 0.52, h - 1);
  g.lineTo(w * 0.2, h - 4);
  g.lineTo(1, h - 2);
  g.lineTo(4, h * 0.58);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.fillStyle = g.createPattern(fibre(), "repeat") ?? fill;
  g.fill();
}
