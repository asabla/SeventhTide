import { contactShadow, shadowPose } from "./shadow.ts";
import { brush, type Surface } from "./surface.ts";
import { edgeInk, edgeProfile } from "./thickness.ts";

export function paintedSurface(canvas: HTMLCanvasElement): Surface {
  const g = brush(canvas, false);
  const mask = contactShadow();
  let scale = 1;
  return {
    resize(width, height, ratio, s) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      scale = s * ratio;
    },
    draw(faces) {
      g.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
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
        g.globalAlpha = f.opacity;
        if (f.depth && f.tilt > 0.01) {
          g.fillStyle = edgeInk;
          g.beginPath();
          for (const [x, y] of edgeProfile(f.w, f.h, f.tilt)) g.lineTo(x, y);
          g.closePath();
          g.fill();
        }
        g.scale(Math.cos(f.tilt), 1);
        g.drawImage(f.image, -f.w * 0.5, -f.h * 0.5, f.w, f.h);
        g.restore();
      }
    },
    dispose() {},
  };
}
