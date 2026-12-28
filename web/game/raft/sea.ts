import { illustration, picture, type Brush } from "../deck/ink.ts";
import type { Table } from "../deck/table.ts";
import type { GameView } from "../model.ts";
import type { CreatureReaction } from "../encounter-view.ts";

function glow(g: Brush, x: number, y: number, r: number, color: string) {
  const light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, "transparent");
  g.fillStyle = light;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function deck(g: Brush, hull: number) {
  // Continue the sea outside the safe area on tall and extra-wide displays.
  g.save();
  const raft = illustration("watch-raft.webp");
  if (!raft) {
    g.restore();
    return;
  }
  g.translate(320, 175);
  g.drawImage(raft, -40, -55, 1520, 920);
  const vignette = g.createRadialGradient(720, 440, 290, 720, 440, 844);
  vignette.addColorStop(0, "#040e1560");
  vignette.addColorStop(0.7, "#030e1938");
  vignette.addColorStop(1, "#01090edb");
  g.fillStyle = vignette;
  g.fillRect(-40, -55, 1520, 920);
  // Split successive timbers inward from the lashings as hull is lost.
  for (let i = 0; i < 5 - hull; i++) {
    g.save();
    g.translate(i % 2 ? 1440 : 0, [541, 470, 766, 588, 408][i] ?? 0);
    if (i % 2) g.scale(-1, 1);
    g.beginPath();
    g.moveTo(-40, -31);
    g.lineTo(91, -14);
    g.lineTo(78, -6);
    g.lineTo(155, -10);
    g.lineTo(174, 1);
    g.lineTo(270, 3);
    g.lineTo(153, 9);
    g.lineTo(120, 1);
    g.lineTo(47, 23);
    g.lineTo(-40, 33);
    g.shadowColor = "#020508";
    g.shadowBlur = 10;
    g.strokeStyle = "#563620";
    g.lineWidth = 7;
    g.stroke();
    g.shadowBlur = 0;
    g.strokeStyle = "#98663e";
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = "#030c11";
    g.fill();
    g.clip();
    picture(g, "abyss-table.webp", -47, -52, 330, 116, 0, 0.5, true);
    for (let j = 0; j < 12; j++) {
      const x = 42 + ((j * 57) % 129),
        y = j % 2 ? 12 : -14;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 14, y);
      g.lineTo(x + 36 + (j % 5) * 6, y * 0.17);
      g.fillStyle = j % 3 ? "#462816" : "#754325";
      g.fill();
    }
    g.restore();
  }
  g.globalCompositeOperation = "destination-out";
  for (const [x, y] of [
    [1520, 0],
    [0, 920],
  ] as const) {
    const fade = g.createLinearGradient(-40, -55, x - 40, y - 55);
    fade.addColorStop(0, "black");
    fade.addColorStop(0.065, "transparent");
    fade.addColorStop(0.935, "transparent");
    fade.addColorStop(1, "black");
    g.fillStyle = fade;
    g.fillRect(-41, -56, 1522, 922);
  }
  g.restore();
  g.globalCompositeOperation = "destination-over";
  picture(g, "abyss-table.webp", 0, 0, 2080, 1160, 0, 0.5, true);
}
export function atSea(
  t: Table,
  v: GameView,
  reaction: CreatureReaction | undefined,
  start: number,
  impact: number | undefined,
) {
  t.add({
    id: "sea",
    x: 720,
    y: 405,
    w: 2080,
    h: 1160,
    cache: String(v.hull),
    paint: (g) => deck(g, v.hull),
    animate(f, time) {
      if (!time || impact === undefined) return;
      const age = time - impact;
      if (age >= 0 && age < 460)
        f.y += 10 * Math.sin(age * 0.04) * (1 - age / 460) ** 2;
    },
  });
  t.add({
    id: "flame",
    x: 124,
    y: 267,
    w: 510,
    h: 510,
    cache: "lamp",
    paint(g) {
      glow(g, 255, 255, 250, "#ff92277a");
      glow(g, 255, 255, 42, "#fff4c2");
    },
    animate(f, time) {
      f.opacity =
        0.65 + 0.2 * Math.sin(time * 0.008) + 0.13 * Math.sin(time * 0.031);
    },
  });
  const sight = v.sighting;
  const retreat = reaction?.kind === "release" || reaction?.kind === "attack";
  const maw = sight?.id === "maw" && sight.state !== "diverted";
  if (
    maw ||
    (retreat &&
      reaction.id === "maw" &&
      t.clock - start < reaction.duration + reaction.delay)
  ) {
    t.add({
      id: "maw",
      x: 720,
      y: 87,
      w: 626,
      h: 208,
      cache: "maw",
      paint(g) {
        g.shadowBlur = 18;
        g.shadowColor = "#01070c";
        g.shadowOffsetY = 12;
        picture(g, "watch-maw.webp", 0, 0, 626, 208, 0, 0.5, true);
      },
      animate(f, time) {
        const r = reaction?.id === "maw" ? reaction : undefined;
        const progress =
          r && time
            ? Math.min(1, Math.max(0, (time - start - r.delay) / r.duration))
            : 1;
        const strike = Math.sin(progress * Math.PI);
        f.y +=
          Math.sin(time * 0.002) * 5 +
          (r?.kind === "attack" ? 70 : r?.kind === "approach" ? 42 : -20) *
            strike;
        f.angle = Math.sin(time * 0.0015) * 0.012;
        if (!maw) {
          f.y -= progress ** 2 * 245;
          f.opacity *= 1 - progress ** 3;
        }
      },
    });
  } else if (sight?.state !== "diverted") {
    const art = sight ? "creature-" + sight.id + ".webp" : v.art;
    t.add({
      id: "surf",
      x: 720,
      y: 79,
      w: 860,
      h: 275,
      cache: art,
      paint(g) {
        picture(g, art, 0, 0, 860, 275, 0, 0.5, true);
        g.globalCompositeOperation = "destination-in";
        // Scale the mask around its own centre. All four edges must
        // reach zero alpha before the edge of the source painting.
        g.translate(430, 137.5);
        g.scale(3.12, 1);
        const fog = g.createRadialGradient(0, 0, 45, 0, 0, 137);
        fog.addColorStop(0, "white");
        fog.addColorStop(1, "transparent");
        g.fillStyle = fog;
        g.fillRect(-139, -139, 278, 278);
      },
      animate(f, time) {
        const elapsed = time - start;
        const pulse =
          time && reaction && elapsed > reaction.delay
            ? Math.sin(
                Math.PI *
                  Math.min(1, (elapsed - reaction.delay) / reaction.duration),
              )
            : 0;
        f.y +=
          Math.sin(time * 0.0016) * 6 +
          (reaction?.kind === "attack" ? 47 : -29) * pulse;
      },
    });
  }
  // Two staggered sheets of spray. Translate cached textures instead of
  // regenerating particles on each frame of the Canvas fallback.
  for (let layer = 0; layer < 2; layer++)
    t.add({
      id: "spray" + layer,
      x: 720,
      y: 286,
      w: 1940,
      h: 1050,
      cache: "mist",
      loop: true,
      paint(g) {
        g.strokeStyle = "#c1eef587";
        g.lineWidth = 1 + layer * 0.6;
        g.beginPath();
        for (let i = 0; i < 124; i++) {
          const x = (i * 373) % 1940,
            y = (i * 257) % 1050;
          g.moveTo(x, y);
          g.lineTo(x - 3 - layer * 4, y + 12 + layer * 11);
        }
        g.stroke();
      },
      animate(f, time) {
        const phase = (time / (932 - layer * 358) + layer / 2) % 1;
        f.y += phase * 444;
        f.x -= phase * 131;
        f.opacity *= Math.sin(Math.PI * phase) * 0.36;
      },
    });
}
