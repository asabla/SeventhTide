import { text, ink, greenInk, type Brush } from "../deck/ink.ts";
import { overprint } from "../raft/pieces.ts";
import type { Player } from "../model.ts";
import { script, cream, paper } from "./ink.ts";

export function stamp(
  g: Brush,
  p: Player,
  w: number,
  h: number,
  role: string,
  detail: string,
  fatal = false,
) {
  paper(g, w, h);
  overprint(g, p.id + ".webp", 10, 10, w - 20, h - 99, 0.62, 0.18);
  g.fillStyle = fatal ? "#912917" : "#09181bd9";
  g.fillRect(10, h - 122, w - 20, 33);
  text(g, role, w / 2, h - 104, w - 28, 24, cream, "small");
  script(g, p.name, w / 2, h - 64, w - 16, 40, ink);
  text(g, detail, w / 2, h - 27, w - 20, 25, greenInk, "small");
}
