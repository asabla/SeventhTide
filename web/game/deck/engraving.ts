import { illustration, picture, text, ivory, type Brush } from "./ink.ts";

// The source has a fixed crown, a type band, an illustration and a foot.
// Stretch only the paper in the middle to accommodate the second role.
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
  const sheet = illustration("storm-card.webp");
  const side = Math.round(w * 0.062);
  const title = Math.round(w * 0.116);
  const crown = Math.round(w * 0.063);
  const top = title + crown;
  const base = h - foot;
  g.save();
  g.beginPath();
  g.roundRect(1, 1, w - 2, h - 2, 10);
  g.clip();
  g.fillStyle = "#081719";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#edd4a1";
  g.fillRect(0, base, w, foot);
  if (sheet) {
    const band = (start: number, end: number, y: number, height: number) => {
      // Source coordinates are in the original 1086 × 1448 print.
      const k = sheet.naturalHeight / 1448;
      g.drawImage(
        sheet,
        0,
        start * k,
        sheet.naturalWidth,
        (end - start) * k,
        0,
        y,
        w,
        height + 0.6,
      );
    };
    band(0, 116, 0, crown);
    band(116, 226, crown, title);
    band(226, 755, top, base - top);
    band(755, 1070, base, foot - 24);
    band(1070, 1448, h - 24, 24);
  }
  g.restore();
  picture(g, art, side, top + 2, w - side * 2, base - top - 5, 4, anchorY);
  text(
    g,
    name,
    w / 2,
    crown + title / 2,
    w * 0.765,
    Math.min(35, title * 0.89),
    ivory,
  );
  if (active) {
    g.beginPath();
    g.roundRect(3, 3, w - 6, h - 6, 9);
    g.strokeStyle = "#ffe197";
    g.lineWidth = 5;
    g.shadowColor = "#ffba40";
    g.shadowBlur = 15;
    g.stroke();
    g.shadowBlur = 0;
  }
  return base;
}

// Keep the end rivets circular at every width. Only the enamel stretches.
export function plaque(g: Brush, w: number, h: number, active: boolean) {
  const img = illustration("binnacle.webp");
  const d = Math.min(h * 0.89, w * 0.31);
  const bevel = d * 0.49;
  const y = (h - d) / 2;
  g.save();
  g.beginPath();
  g.moveTo(0, h / 2);
  g.lineTo(bevel, y);
  g.lineTo(w - bevel, y);
  g.lineTo(w, h / 2);
  g.lineTo(w - bevel, y + d);
  g.lineTo(bevel, y + d);
  g.closePath();
  g.fillStyle = active ? "#68180d" : "#092225";
  g.shadowColor = "#010707";
  g.shadowBlur = 12;
  g.shadowOffsetY = 6;
  g.fill();
  g.shadowColor = "transparent";
  g.clip();
  if (img) {
    const sy = active ? 9 : 181;
    const edge = d * 0.79;
    g.drawImage(img, 9, sy, 121, 154, 0, y, edge + 0.5, d);
    g.drawImage(img, 130, sy, 1276, 154, edge, y, w - 2 * edge + 0.5, d);
    g.drawImage(img, 1406, sy, 121, 154, w - edge, y, edge, d);
  }
  g.restore();
}

export function dial(g: Brush, x: number, y: number, d: number) {
  const img = illustration("binnacle.webp");
  g.save();
  g.beginPath();
  g.arc(x, y, d / 2, 0, Math.PI * 2);
  g.fillStyle = "#09191c";
  g.shadowColor = "#000";
  g.shadowBlur = 9;
  g.shadowOffsetY = 5;
  g.fill();
  g.shadowColor = "transparent";
  g.clip();
  if (img) g.drawImage(img, 456, 349, 615, 616, x - d / 2, y - d / 2, d, d);
  g.restore();
}
