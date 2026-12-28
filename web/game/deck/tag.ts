import { blood, bone, coal } from "./tool-prints.ts";

// A long caption or second role borrows room from the picture. Keep the
// heading and punched hole legible even on a short, public copy of the tool.
export function tagLayout(w: number, h: number, foot: number) {
  const base = h - foot;
  const scale = Math.min(w / 221, base / 223);
  const title = Math.min(35 * scale, base * 0.18);
  const rim = 7 * scale;
  const eyelet = 25 * scale;
  const rule = base - (title * 64) / 35;
  const top = 46 * scale;
  return { base, scale, title, rim, eyelet, rule, top };
}

export function printTag(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  foot: number,
  active: boolean,
) {
  const frame = tagLayout(w, h, foot);
  const { scale: k, rim, eyelet } = frame;
  const edge = rim / 2;
  g.save();
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(edge + 3 * k, 42 * k);
  g.lineTo(edge + 41 * k, edge);
  g.lineTo(w - edge - 41 * k, edge);
  g.lineTo(w - edge, 41 * k);
  g.lineTo(w - edge - 2 * k, h - edge - 4 * k);
  g.lineTo(edge, h - edge);
  g.closePath();
  g.fillStyle = bone;
  g.fill();
  g.strokeStyle = active ? blood : coal;
  g.lineWidth = rim;
  g.stroke();
  g.fillStyle = coal;
  g.beginPath();
  g.arc(w / 2, eyelet, 11 * k, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = blood;
  g.lineWidth = 5 * k;
  g.beginPath();
  g.moveTo(w / 2, 0);
  g.lineTo(w / 2, eyelet);
  g.stroke();
  g.restore();
  return frame;
}
