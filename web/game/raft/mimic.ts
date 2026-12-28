import type { CreatureReaction, CreatureSighting } from "../encounter-view.ts";
import type { Table } from "../deck/table.ts";
import type { Brush } from "../deck/ink.ts";
import { stretch } from "./pieces.ts";
import { mimicMotion } from "./mimic-motion.ts";

function light(g: Brush, radius: number) {
  const glow = g.createRadialGradient(
    radius,
    radius,
    0,
    radius,
    radius,
    radius,
  );
  glow.addColorStop(0, "#fffecc");
  glow.addColorStop(0.08, "#ffcf6390");
  glow.addColorStop(0.28, "#ff861747");
  glow.addColorStop(1, "#ff740000");
  g.fillStyle = glow;
  g.fillRect(0, 0, radius * 2, radius * 2);
}

export function lanternMimic(
  t: Table,
  sight: CreatureSighting | undefined,
  r: CreatureReaction | undefined,
  start: number,
) {
  const state = sight?.id === "mimic" ? sight.state : "diverted";
  if (
    state === "diverted" &&
    (r?.id !== "mimic" ||
      !["release", "attack"].includes(r.kind) ||
      t.clock - start >= r.delay + r.duration)
  )
    return;
  const pose = (time: number) => mimicMotion(state, r, start, time);
  // Flame at (180,120) on the 300 x 450 plate. Swing the bell and its
  // hanging lights around this point, keeping the glow inside the cage.
  t.add({
    id: "mimic",
    x: 1310,
    y: 415,
    w: 300,
    h: 450,
    cache: "bell",
    paint(g) {
      g.shadowColor = "#010908";
      g.shadowBlur = 15;
      g.shadowOffsetY = 9;
      stretch(g, "watch-mimic.webp", 300, 450);
    },
    animate(f, time) {
      const m = pose(time),
        c = Math.cos(m.angle),
        s = Math.sin(m.angle);
      f.x = m.x - (30 * c + 105 * s) * m.scale;
      f.y = m.y + (105 * c - 30 * s) * m.scale;
      f.angle = m.angle;
      f.w *= m.scale;
      f.h *= m.scale;
      f.opacity *= m.opacity;
    },
  });
  t.add({
    id: "lure",
    x: 1340,
    y: 310,
    w: 376,
    h: 376,
    cache: "lure",
    paint: (g) => light(g, 188),
    animate(f, time) {
      const m = pose(time);
      f.x = m.x;
      f.y = m.y;
      f.w *= m.scale;
      f.h *= m.scale;
      f.opacity *= m.light;
    },
  });
  // Points of light travel down the lure in sequence, lagging the lamp.
  for (const [i, [x, y]] of (
    [
      [-18, 122],
      [-59, 200],
      [-96, 208],
      [-113, 238],
      [-19, 280],
    ] as const
  ).entries()) {
    t.add({
      id: "wick" + i,
      x: 1340,
      y: 310,
      w: 61,
      h: 61,
      cache: "bead",
      paint: (g) => light(g, 30.5),
      animate(f, time) {
        const m = pose(time),
          c = Math.cos(m.angle),
          s = Math.sin(m.angle);
        f.x = m.x + (x * c - y * s) * m.scale;
        f.y = m.y + (x * s + y * c) * m.scale;
        f.opacity *=
          m.opacity *
          (time ? (0.5 + 0.5 * Math.cos(time * 0.004 - i * 0.72)) ** 4 : 0.45);
      },
    });
  }
}
