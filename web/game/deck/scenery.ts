import type { GameView } from "../model.ts";
import { weatherProfile } from "../weather-plan.ts";
import { image } from "../raft/pieces.ts";
import type { Table } from "./table.ts";

import { illustration, type Brush } from "./ink.ts";
// The two settlement images form a column. Other scene sheets have two
// rows and two columns. Inset the source rectangle to avoid edge bleed.
function painting(g: Brush, art: string) {
  const [atlas = "", tile] = art.split("#");
  if (tile) {
    const img = illustration(atlas);
    if (img) {
      const cols = atlas === "settlement.webp" ? 1 : 2;
      const w = img.naturalWidth / cols,
        h = img.naturalHeight / 2,
        index = Number(tile);
      g.drawImage(
        img,
        (index % cols) * w + 3,
        Math.floor(index / cols) * h + 3,
        w - 6,
        h - 6,
        261,
        128,
        1458,
        824,
      );
    }
  } else image(g, art, 261, 128, 1458, 824);
  if (
    art === "currents.webp#3" ||
    art === "passages.webp#0" ||
    art === "passages.webp#3"
  ) {
    const sky = g.createLinearGradient(0, 135, 0, 500);
    sky.addColorStop(0, "#090d1bf5");
    sky.addColorStop(0.55, "#090d1bac");
    sky.addColorStop(1, "#090d1b00");
    g.fillStyle = sky;
    g.fillRect(0, 0, 1980, 500);
  }
  const fade = g.createLinearGradient(255, 0, 1725, 0);
  for (const [x, a] of [
    [0, "ff"],
    [0.06, "33"],
    [0.19, "00"],
    [0.84, "00"],
    [0.95, "33"],
    [1, "ff"],
  ] as const)
    fade.addColorStop(x, "#031119" + a);
  g.fillStyle = fade;
  g.fillRect(0, 0, 1980, 1080);
}
export function rescueLine(v: GameView) {
  return (
    v.mode === "cards" &&
    v.sighting?.id === "maw" &&
    v.sighting.state === "gripping" &&
    v.crew.length === 3 &&
    v.crew[v.swimmer ?? -1]?.id === "ivo" &&
    ["mara", "nell"].every((id) => v.crew.some((p) => p.id === id))
  );
}
function sceneArt(v: GameView) {
  switch (v.mode) {
    case "setup":
    case "join":
    case "lobby":
      return "harbour.webp";
    case "cards":
      if (rescueLine(v)) return "watch.webp";
      if (v.course === "course-open") return "currents.webp#2";
      if (v.course === "course-refuge") return "currents.webp#1";
      return "currents.webp#0";
    case "recover":
      return v.moves.some((m) => m.id.startsWith("sever-"))
        ? "passages.webp#2"
        : "currents.webp#3";
    case "event":
    case "board":
      return "passages.webp#2";
    case "chart":
      return "passages.webp#1";
    case "salvage":
      return "passages.webp#0";
    case "won":
      return v.crew.length === 3 &&
        ["ivo", "mara", "nell"].every((id) => v.crew.some((p) => p.id === id))
        ? "settlement.webp#0"
        : "passages.webp#3";
    case "lost":
      return "settlement.webp#1";
    default:
      return v.art;
  }
}

// Keep the sky clear behind the order and the instruments. The painting
// extends beyond the table so the horizon survives a wider phone display.
export function scenery(t: Table, v: GameView, impact?: number) {
  const art = sceneArt(v);
  const weather = weatherProfile(v);
  t.add({
    id: "seascape",
    cache: art,
    x: 720,
    y: 405,
    w: 1980,
    h: 1080,
    paint(g) {
      g.fillStyle = "#031119";
      g.fillRect(0, 0, 1980, 1080);
      painting(g, art);
    },
    animate(f, time) {
      f.opacity = 1;
      if (time && impact !== undefined) {
        const age = time - impact;
        if (age >= 0 && age < 460)
          f.y += 10 * Math.sin(age * 0.04) * (1 - age / 460) ** 2;
      }
      f.y += Math.sin(time * 0.0008) * weather.surge * 5;
    },
  });
  if (!weather.rain) return;
  for (let i = 0; i < 2; i++)
    t.add({
      id: "rain" + i,
      cache: "rain",
      x: 720,
      y: 300,
      w: 1050,
      h: 580,
      loop: true,
      paint(g) {
        g.strokeStyle = "#b6d2cf";
        g.lineWidth = 0.85;
        g.beginPath();
        for (let j = 0; j < 320; j++) {
          const x = (j * 733) % 1050,
            y = (j * j * 17 + j * 61) % 580;
          g.moveTo(x, y);
          g.lineTo(x - 3 - (j % 6), y + 7 + (j % 12));
        }
        g.stroke();
      },
      animate(f, time) {
        const phase = (time * 0.0015 + i * 0.5) % 1;
        f.w *= 2;
        f.h *= 2;
        f.y += phase * 240;
        f.x -= phase * 110;
        f.opacity = time
          ? Math.sin(phase * Math.PI) ** 2 * (0.06 + weather.rain * 0.27)
          : 0;
      },
    });
}
