import type { CreatureReaction, CreatureSighting } from "../encounter-view.ts";
import type { Table } from "../deck/table.ts";
import type { Brush } from "../deck/ink.ts";
import { stretch } from "./pieces.ts";
import { mawMotion } from "./maw-motion.ts";

function chasm(g: Brush, w: number, h: number) {
  stretch(g, "watch-abyss.webp", w, h);
  g.globalCompositeOperation = "destination-in";
  // Fade only the water. Keep the circular throat intact even at full extension.
  const edges = g.createLinearGradient(0, 0, w, 0);
  edges.addColorStop(0, "transparent");
  edges.addColorStop(0.22, "white");
  edges.addColorStop(0.78, "white");
  edges.addColorStop(1, "transparent");
  g.fillStyle = edges;
  g.fillRect(0, 0, w, h);
  const foam = g.createLinearGradient(0, 0, 0, h);
  foam.addColorStop(0, "transparent");
  foam.addColorStop(0.16, "white");
  foam.addColorStop(0.68, "white");
  foam.addColorStop(0.86, "transparent");
  g.fillStyle = foam;
  g.fillRect(0, 0, w, h);
}

// The coiled line belongs to the limb texture, so it turns with the arm.
// Coordinates refer to the unreflected 265 x 398 illustration.
function binding(g: Brush, width: number) {
  g.save();
  g.scale(width / 265, width / 265);
  g.translate(140, 194);
  g.rotate(1.1);
  g.shadowColor = "#080907";
  g.shadowBlur = 4;
  g.shadowOffsetY = 4;
  for (const offset of [-9, 0, 9]) {
    g.save();
    g.translate(0, offset);
    g.rotate(offset * 0.008);
    g.translate(-34, -12);
    stretch(g, "mast-rope.webp", 68, 24);
    g.restore();
  }
  g.restore();
}

export function ironMaw(
  t: Table,
  sight: CreatureSighting | undefined,
  r: CreatureReaction | undefined,
  start: number,
) {
  const state = sight?.id === "maw" ? sight.state : "diverted";
  const withdrawing =
    r?.id === "maw" &&
    (r.kind === "release" || r.kind === "attack") &&
    t.clock - start < r.delay + r.duration;
  if (state === "diverted" && !withdrawing) return;
  const pose = (time: number) => mawMotion(state, r, time - start, !time);
  const w = 1040,
    h = 334;
  t.add({
    id: "maw",
    x: 720,
    y: 22,
    w,
    h,
    cache: "undertow",
    paint: (g) => chasm(g, w, h),
    animate(f, time) {
      const m = pose(time);
      f.y += Math.sin(time * 0.0014) * 4 - m.reach * 0.23;
      f.angle = Math.sin(time * 0.00085) * 0.013;
      f.opacity *= m.light * 0.61;
    },
  });
  // The small point at the bottom of the spiral is a light below the surface.
  t.add({
    id: "fathom",
    x: 728,
    y: 60,
    w: 146,
    h: 146,
    cache: "lumen",
    paint(g) {
      const light = g.createRadialGradient(73, 73, 0, 73, 73, 73);
      light.addColorStop(0, "#fff8cd");
      light.addColorStop(0.04, "#e9c780");
      light.addColorStop(0.21, "#83efd65c");
      light.addColorStop(1, "#28898000");
      g.fillStyle = light;
      g.fillRect(0, 0, 146, 146);
    },
    animate(f, time) {
      const m = pose(time);
      f.y += Math.sin(time * 0.0014) * 4 - m.reach * 0.23;
      f.opacity *= m.light * (0.53 + 0.42 * Math.cos(time * 0.0024));
    },
  });
  // The roots disappear below the sea. The two limbs rotate independently
  // around those roots, with the longer arm reaching in from off starboard.
  for (const { id, x, y, length, angle, mirror, phase } of [
    {
      id: "port",
      x: 313,
      y: -46,
      length: 350,
      angle: -0.22,
      mirror: true,
      phase: 0,
    },
    {
      id: "starboard",
      x: 1490,
      y: 132,
      length: 555,
      angle: 0.56,
      mirror: false,
      phase: 1.9,
    },
  ]) {
    const width = (length * 2) / 3;
    const tied =
      state === "gripping" &&
      (mirror ? sight?.tackle?.line : sight?.tackle?.hook);
    t.add({
      id: "grip:" + id,
      x,
      y,
      w: width,
      h: length,
      cache: tied ? id + ":bound" : id,
      paint(g) {
        if (mirror) {
          g.translate(width, 0);
          g.scale(-1, 1);
        }
        g.shadowColor = "#000e";
        g.shadowBlur = 14;
        g.shadowOffsetY = 12;
        stretch(g, "watch-grip.webp", width, length);
        g.shadowColor = "transparent";
        if (tied) binding(g, width);
        const mist = g.createLinearGradient(0, 0, 0, length);
        mist.addColorStop(0, "transparent");
        mist.addColorStop(0.19, "white");
        g.globalCompositeOperation = "destination-in";
        g.fillStyle = mist;
        g.fillRect(0, 0, width, length);
      },
      animate(f, time) {
        const m = pose(time);
        const bend = Math.sin(time * 0.0017 + phase) * (tied ? 0.012 : 0.045);
        const turn = angle + bend + (mirror ? -1 : 1) * m.twist;
        // Even at rest the tip can curl past the root. Pull the
        // entire limb beyond the rail when the creature is at sea.
        const retract = Math.max(0, m.reach);
        const extension = length / 2 - m.reach - retract;
        f.x = x - Math.sin(turn) * extension + (mirror ? 0 : retract * 1.8);
        f.y = y + Math.cos(turn) * extension;
        f.angle = turn;
        f.opacity *= m.light;
      },
    });
  }
}
