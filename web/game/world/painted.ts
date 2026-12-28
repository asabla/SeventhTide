import { brush } from "./surface.ts";
import { compass, halo } from "./paint.ts";
import ocean from "../../assets/abyss-table.webp";
import lamp from "../../assets/storm-lamp.webp";
import boards from "../../assets/oak-launch.webp";
import { approachWeather, weatherProfile } from "../weather-plan.ts";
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
  const [sea, deck, lantern] = await Promise.all([
    load(ocean),
    load(boards),
    load(lamp),
  ]);
  const dial = compass(),
    glow = halo(),
    g = brush(canvas, false);
  let scale = 1,
    time = 0,
    w = weatherProfile(undefined),
    target = w,
    damage = 0,
    heading = 0,
    needle = 0;
  return {
    sync(v) {
      target = weatherProfile(v);
      damage = v.mode === "setup" ? 0 : 5 - v.hull;
      heading = ((v.tide - 1) * Math.PI) / 4;
    },
    resize(width, height, ratio, s) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      scale = s * ratio;
    },
    draw(faces, dt, reduced) {
      w = approachWeather(w, target, reduced ? 10 : dt);
      if (!reduced) time += dt;
      const motion = reduced ? 0 : w.surge + 0.24;
      const swing = Math.sin(time * 1.9) * motion;
      g.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
      const width = canvas.width / scale,
        height = canvas.height / scale;
      g.drawImage(
        sea,
        -width * 0.52 + 5 * swing,
        -height * 0.515,
        width * 1.04,
        height * 1.03,
      );
      g.save();
      g.globalCompositeOperation = "screen";
      g.globalAlpha = 0.4 + w.surge * 0.22;
      g.drawImage(
        sea,
        -width * 0.54 - 18 * swing,
        -height * 0.54 + motion * 16 * Math.sin(time),
        width * 1.08,
        height * 1.08,
      );
      g.restore();
      if (w.dawn > 0) {
        const day = g.createLinearGradient(0, -height * 0.5, 0, 0);
        day.addColorStop(0, "#ffc179");
        day.addColorStop(1, "#fff2bf00");
        g.globalAlpha = w.dawn;
        g.fillStyle = day;
        g.fillRect(-width / 2, -height / 2, width, height / 2);
        g.globalAlpha = 1;
      }
      g.save();
      g.rotate(-swing * 0.007);
      g.translate(0, 3 * Math.sin(time * 1.37) * motion);
      g.drawImage(deck, -612, -342, 1224, 684);
      g.fillStyle = "rgba(1,9,16," + (0.18 + w.shadow * 0.29) + ")";
      g.fillRect(-width / 2, -height / 2, width, height);
      for (let i = 0; i < damage; i++) {
        g.save();
        g.translate(
          i % 2 ? -510 : 510,
          (i % 2 ? -1 : 1) * (277 - Math.floor(i / 2) * 55),
        );
        g.scale(i % 2 ? 1 : -1, 1);
        g.beginPath();
        g.moveTo(-50, -6);
        g.lineTo(57, 7);
        g.lineTo(38, -1);
        g.lineTo(175, 15);
        g.lineTo(21, -10);
        g.lineTo(41, 1);
        g.fillStyle = "#0d1316";
        g.strokeStyle = "#b48b60";
        g.stroke();
        g.fill();
        g.restore();
      }
      g.save();
      g.translate(-480.6, -260);
      g.rotate(-0.12 * swing);
      g.drawImage(lantern, -86.4, -34.2, 172.8, 172.8);
      g.globalCompositeOperation = "lighter";
      g.globalAlpha =
        0.44 + w.lantern * 0.63 + motion * 0.053 * Math.sin(time * 11);
      g.drawImage(glow, -144, -81, 288, 288);
      g.restore();
      g.translate(477.9, -189);
      g.drawImage(dial, -46, -46, 92, 92);
      needle +=
        (heading - swing * 0.072 - needle) *
        (reduced ? 1 : 1 - Math.exp(-dt * 5));
      g.rotate(needle);
      for (const color of ["#e54730", "#e8ba70"]) {
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(0, -36);
        g.lineTo(6, 1);
        g.lineTo(-6, 1);
        g.fill();
        g.rotate(Math.PI);
      }
      g.beginPath();
      g.arc(0, 0, 5, 0, 7);
      g.fill();
      g.restore();
      g.translate(-720, -405);
      for (const f of faces) {
        g.save();
        g.translate(f.x, f.y);
        g.rotate(f.angle);
        g.scale(Math.cos(f.tilt), 1);
        g.globalAlpha = f.opacity;
        if (f.depth) {
          g.fillStyle = "#6a4225";
          g.shadowBlur = scale * (7 + f.lift * 0.46);
          g.shadowColor = "#000e";
          g.shadowOffsetY = scale * (5 + f.lift * 0.45);
          g.beginPath();
          g.roundRect(-f.w * 0.5, -f.h * 0.5 + 3, f.w, f.h, 10);
          g.fill();
          g.shadowColor = "transparent";
        }
        g.drawImage(f.image, -f.w * 0.5, -f.h * 0.5, f.w, f.h);
        g.restore();
      }
    },
    dispose() {},
  };
}
