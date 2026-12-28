import { challengeInfo } from "@seventh-tide/rules";
import type { Controller } from "./controller.ts";
import { picture, text, gold, ivory, type Brush } from "./ink.ts";
import { across } from "./table.ts";

function lettering(g: Brush, title: string) {
  g.save();
  g.font = "700 91px Alegreya";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const gilt = g.createLinearGradient(0, 17, 0, 93);
  gilt.addColorStop(0, "#ffe8ac");
  gilt.addColorStop(0.35, "#fff4d8");
  gilt.addColorStop(0.7, "#ecbf7e");
  gilt.addColorStop(1, "#b57837");
  g.lineWidth = 5;
  g.strokeStyle = "#160e09";
  g.shadowColor = "#000";
  g.shadowBlur = 18;
  g.strokeText(title, 450, 59, 726);
  g.shadowBlur = 0;
  g.fillStyle = "#673813";
  g.fillText(title, 450, 61, 726);
  g.fillStyle = gilt;
  g.fillText(title, 450, 57, 726);
  g.restore();
}

// Keep the ship and lantern inside the shared landscape area. Fade the
// painting into the moving ocean at the sides and into the oak below.
export function port(c: Controller) {
  const { v, t } = c;
  const charter = challengeInfo(v.challengeId);
  const title = v.mode === "lobby" ? "Muster the crew" : "SEVENTH TIDE";
  t.add({
    id: "port",
    x: 720,
    y: 328,
    w: 1616,
    h: 808,
    cache: "harbour",
    paint(g) {
      picture(g, "night-harbour.webp", 0, 0, 1616, 808);
      g.globalCompositeOperation = "source-atop";
      const dusk = g.createLinearGradient(0, 68, 0, 222);
      dusk.addColorStop(0, "#031015ef");
      dusk.addColorStop(1, "#03101500");
      g.fillStyle = dusk;
      g.fillRect(0, 0, 1616, 222);
      g.globalCompositeOperation = "destination-in";
      const fall = g.createLinearGradient(0, 0, 0, 808);
      fall.addColorStop(0, "#0000");
      fall.addColorStop(0.15, "#000");
      fall.addColorStop(0.68, "#000");
      fall.addColorStop(1, "#0000");
      g.fillStyle = fall;
      g.fillRect(0, 0, 1616, 808);
      const edge = g.createLinearGradient(0, 0, 1616, 0);
      edge.addColorStop(0, "#0000");
      edge.addColorStop(0.12, "#000");
      edge.addColorStop(0.88, "#000");
      edge.addColorStop(1, "#0000");
      g.fillStyle = edge;
      g.fillRect(0, 0, 1616, 808);
    },
  });
  // Centre on the painted lighthouse lens at (1558, 251).
  t.add({
    id: "beacon",
    x: 1331,
    y: 151,
    w: 252,
    h: 252,
    cache: "beacon",
    paint(g) {
      const flame = g.createRadialGradient(126, 126, 0, 126, 126, 126);
      flame.addColorStop(0, "#fffada");
      flame.addColorStop(0.14, "#ffca7099");
      flame.addColorStop(0.42, "#ff983e40");
      flame.addColorStop(1, "#f46b0900");
      g.fillStyle = flame;
      g.fillRect(0, 0, 252, 252);
    },
    animate(f, time) {
      f.opacity *= time
        ? 0.2 + 0.74 * Math.pow(0.5 + 0.5 * Math.cos(time * 0.00124), 6)
        : 0.4;
    },
  });
  if (c.panel) return;
  t.add({
    id: "portTitle",
    x: 720,
    y: 92,
    w: 900,
    h: 180,
    cache: JSON.stringify([title, charter?.name]),
    paint(g) {
      lettering(g, title);
      text(
        g,
        charter?.name ??
          "Bring all three sailors through the breakers and the crossing",
        450,
        116,
        676,
        27,
        ivory,
      );
      text(
        g,
        "At watch’s end, 0 hull or 5 cold on any sailor ends the voyage.",
        450,
        151,
        660,
        23,
        gold,
        "small",
      );
    },
  });
}

export function harbourTools(c: Controller) {
  const { v, t } = c;
  const items: [string, string, () => void][] = [
    ["Practice", "mast-practice", () => c.open("practice")],
    ["Contracts", "mast-pennant", () => c.open("contracts")],
    ["Journal", "mast-rules", () => c.open("history")],
  ];
  if (v.resume)
    items.push(["Return to crew", "mast-invites", () => c.s.resume()]);
  items.forEach(([label, mark, action], i) =>
    t.add({
      id: "tool" + i,
      x: across(i, items.length, 239),
      y: 761,
      w: 230,
      h: 82,
      cache: label,
      action,
      paint(g) {
        picture(g, mark + ".webp", 14, 6, 70, 70);
        text(g, label, 91, 41, 134, 26, ivory, "title", "left");
      },
    }),
  );
}
