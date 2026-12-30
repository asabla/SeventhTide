import type { GameView } from "../model.ts";
import { weatherProfile } from "../weather-plan.ts";
import { image } from "../raft/pieces.ts";
import type { Table } from "./table.ts";

function sceneArt(v: GameView) {
  switch (v.mode) {
    case "setup":
    case "join":
    case "lobby":
      return "night-harbour.webp";
    case "salvage":
      return "broken-hulk.webp";
    case "chart":
      return "abyss-chart.webp";
    default:
      return v.art;
  }
}

// Keep the sky clear behind the order and the instruments. The painting
// extends beyond the table so the horizon survives a wider phone display.
export function scenery(t: Table, v: GameView) {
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
      // Frame the lighthouse between the instruments and the crew.
      if (art === "night-harbour.webp") image(g, art, 68, 76, 1690, 868);
      else image(g, art, 0, 0, 1980, 1080, 0, 0.42);
      const dusk = g.createLinearGradient(0, 0, 0, 1080);
      dusk.addColorStop(0.075, "#020b11ff");
      dusk.addColorStop(0.24, "#031016b8");
      dusk.addColorStop(0.35, "#06141925");
      dusk.addColorStop(0.68, "#06141952");
      dusk.addColorStop(0.87, "#010810ff");
      g.fillStyle = dusk;
      g.fillRect(0, 0, 1980, 1080);
      const rim = g.createLinearGradient(0, 0, 1980, 0);
      rim.addColorStop(0.04, "#020a11ff");
      rim.addColorStop(0.18, "#03121855");
      rim.addColorStop(0.5, "#03121800");
      rim.addColorStop(0.785, "#03121822");
      rim.addColorStop(0.887, "#020a11ff");
      g.fillStyle = rim;
      g.fillRect(0, 0, 1980, 1080);
    },
    animate(f, time) {
      f.opacity = 1;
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
