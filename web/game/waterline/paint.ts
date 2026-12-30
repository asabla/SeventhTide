import { spray } from "./spray.ts";
export { target } from "./spray.ts";
import { text, ink, type Brush } from "../deck/ink.ts";
import type { Table } from "../deck/table.ts";
import water from "../../assets/waterline/watch.webp?url";
import end from "../../assets/waterline/settlement.webp?url";
import prints from "../../assets/waterline/prints.webp?url";

import { cream, dark, stroke, script } from "./ink.ts";
function load(src: string) {
  const image = new Image();
  image.src = src;
  return image;
}
const scene = load(water),
  ending = load(end),
  atlas = load(prints);
export function ready() {
  return Promise.all([
    scene.decode(),
    ending.decode(),
    atlas.decode(),
    document.fonts.load("italic 700 48px Alegreya"),
    document.fonts.load("700 36px Alegreya"),
    document.fonts.load('700 30px "Barlow Condensed"'),
  ]);
}

export function card(
  g: Brush,
  w: number,
  h: number,
  index: number,
  title: string,
  effect: string,
  cost: string,
  danger: boolean,
) {
  g.beginPath();
  g.roundRect(2, 2, w - 4, h - 4, 17);
  g.clip();
  g.fillStyle = cream;
  g.fillRect(0, 0, w, h);
  // Extend the unprinted paper grain through the title and price.
  for (let y = 0; y < h; y += 18)
    g.drawImage(atlas, 10, 492, 485, 18, 0, y, w, 18);
  const side = Math.min(w - 18, h * 0.57);
  g.drawImage(
    atlas,
    (index % 3) * 512,
    Math.floor(index / 3) * 512,
    512,
    512,
    (w - side) / 2,
    h * 0.155,
    side,
    side,
  );
  g.strokeStyle = "#472b1e";
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(10, 10, w - 20, h - 20, 12);
  g.stroke();
  script(g, title, w / 2, h * 0.1, w - 39, h * 0.124, ink);
  text(g, effect, w / 2, h * 0.765, w - 40, 31, ink, "small");
  g.translate(17, h * 0.813);
  stroke(g, w - 34, h * 0.145, danger ? "#af3520" : "#104540");
  script(g, cost, w / 2 - 17, h * 0.072, w - 76, h * 0.088);
}

export function view(t: Table, outcome: "watch" | "lost" | "safe") {
  const active = outcome === "watch";
  t.add({
    id: "sea",
    x: 720,
    y: 405,
    w: 2048,
    h: 1190,
    cache: outcome,
    paint(g) {
      const img = active ? scene : ending;
      const h = active ? img.height : img.height / 2;
      const y = outcome === "lost" ? h : 0;
      g.fillStyle = dark;
      g.fillRect(0, 0, 2048, 1190);
      g.translate(304, 190);
      g.drawImage(img, 0, y + 1, img.width, h - 2, 0, 0, 1440, 810);
      // Feather the page edges into ink on displays wider than the print.
      for (const side of [-1, 1]) {
        g.save();
        g.translate(side === 1 ? 1440 : 0, 0);
        g.scale(side, 1);
        const edge = g.createLinearGradient(-84, 0, 0, 0);
        edge.addColorStop(0, "#09181b00");
        edge.addColorStop(0.58, "#09181b49");
        edge.addColorStop(1, dark);
        g.fillStyle = edge;
        g.fillRect(-84, 0, 85, 810);
        g.restore();
      }
      if (!active) {
        const shade = g.createLinearGradient(0, 0, 680, 0);
        shade.addColorStop(0, "#081322cc");
        shade.addColorStop(1, "#08132200");
        g.fillStyle = shade;
        g.fillRect(0, 0, 690, 810);
      }
    },
  });
  if (!active) return;
  spray(t);
}
