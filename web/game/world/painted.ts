import { contactShadow, shadowPose } from "./shadow.ts";
import { brush } from "./surface.ts";
import { deckPose } from "./deck-pose.ts";
import ocean from "../../assets/abyss-table.webp";

import boards from "../../assets/oak-launch.webp";

import type { Surface } from "./surface.ts";

async function load(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

// Orthographic Blender passes share the same logical coordinates as the meshes.
export async function paintedSurface(
  canvas: HTMLCanvasElement,
): Promise<Surface> {
  const [sea, deck] = await Promise.all([load(ocean), load(boards)]);
  const pose = deckPose(),
    g = brush(canvas, false);
  const mask = contactShadow();
  let scale = 1;
  return {
    sync: pose.sync.bind(pose),
    resize(width, height, ratio, s) {
      pose.resize(width / s, height / s);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      scale = s * ratio;
    },
    draw(faces, dt, reduced) {
      const { width, height, y, light, roll, time, weather } = pose.tick(
        dt,
        reduced,
      );
      g.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
      const h = canvas.height / scale;
      g.drawImage(sea, -width / 2 + Math.sin(time) * 4, -h / 2, width, h);
      g.save();
      g.translate(0, y);
      g.rotate(roll);
      g.drawImage(deck, -width / 2, -height / 2, width, height);
      g.globalCompositeOperation = "screen";
      const flame = g.createRadialGradient(
        -width * 0.435,
        -135,
        0,
        -width * 0.435,
        -135,
        319,
      );
      flame.addColorStop(0, "#ff883d");
      flame.addColorStop(1, "#e6601400");
      g.globalAlpha = light * 0.16 + weather.dawn * 0.05;
      g.fillStyle = flame;
      g.fillRect(-width / 2, -height / 2, width, height);
      g.restore();
      g.translate(-720, -405);
      for (const f of faces) {
        if (f.depth) {
          const shade = shadowPose(f);
          g.save();
          g.translate(f.x + shade.x, f.y + shade.y);
          g.rotate(f.angle);
          g.globalAlpha = shade.opacity;
          g.drawImage(mask, -shade.w / 2, -shade.h / 2, shade.w, shade.h);
          g.restore();
        }
        g.save();
        g.translate(f.x, f.y);
        g.rotate(f.angle);
        g.scale(Math.cos(f.tilt), 1);
        g.globalAlpha = f.opacity;
        if (f.depth) {
          g.fillStyle = "#6a4225";
          g.beginPath();
          g.roundRect(-f.w * 0.5, -f.h * 0.5 + 3, f.w, f.h, 10);
          g.fill();
        }
        g.drawImage(f.image, -f.w * 0.5, -f.h * 0.5, f.w, f.h);
        g.restore();
      }
    },
    dispose() {},
  };
}
