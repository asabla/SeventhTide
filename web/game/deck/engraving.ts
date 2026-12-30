import { illustration, gold, type Brush } from "./ink.ts";

export function plaque(g: Brush, w: number, h: number, active: boolean) {
  // Preserve the compass roses at both ends. Only the enamel can stretch.
  const sheet = illustration(active ? "watch-order.webp" : "voyage-clasp.webp");
  const cap = active ? Math.min(50, w * 0.15) : Math.min(35, w * 0.095);
  if (sheet) {
    const { naturalWidth: sw, naturalHeight: sh } = sheet;
    const rim = Math.round(sw * (active ? 0.12 : 0.08));
    g.drawImage(sheet, 0, 0, rim, sh, 0, 0, cap, h);
    g.drawImage(
      sheet,
      rim,
      0,
      sw - 2 * rim,
      sh,
      cap - 1,
      0,
      w - 2 * cap + 2,
      h,
    );
    g.drawImage(sheet, sw - rim, 0, rim, sh, w - cap, 0, cap, h);
  } else {
    g.fillStyle = "#042223";
    g.beginPath();
    g.roundRect(4, 6, w - 8, h - 12, 20);
    g.fill();
    g.strokeStyle = gold;
    g.lineWidth = 2;
    g.stroke();
  }
  return cap;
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
