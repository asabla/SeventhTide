import { contour } from "./thickness.ts";
import { brush, type Face } from "./surface.ts";

// Paint once per renderer. The box occupies the middle 80% of the mask,
// leaving space for the penumbra even when a card is turned edge-on.
export function contactShadow() {
  const mask = document.createElement("canvas");
  mask.width = mask.height = 240;
  const g = brush(mask);
  // Only the shadow falls on the canvas. A solid rectangle behind the
  // face would leave square corners beside the punched tag.
  g.shadowOffsetX = 240;
  g.shadowBlur = 14;
  g.shadowColor = "#000";
  g.beginPath();
  for (const [x, y] of contour) g.lineTo(-120 + 192 * x, 120 + 192 * y);
  g.closePath();
  g.fill();
  return mask;
}

export function shadowPose(
  f: Pick<Face, "w" | "h" | "lift" | "tilt" | "opacity">,
) {
  const spread = f.lift * 0.32;
  return {
    x: 2 + f.lift * 0.32,
    y: 7 + f.lift * 0.55,
    w: (f.w * Math.cos(f.tilt) + spread) * 1.25,
    h: (f.h + spread) * 1.25,
    opacity: f.opacity * (0.85 - f.lift * 0.006),
  };
}
