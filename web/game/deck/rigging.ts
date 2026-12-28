import { ink, redInk } from "./ink.ts";
import type { Table } from "./table.ts";

// The cord meets the eyelet throughout the spring lift. A tool leaves its
// hanging place when dragged, so the line must not stretch across the scene.
export function cord(t: Table, id: string, anchorX: number) {
  const start = 282;
  t.add({
    id: "line:" + id,
    x: anchorX,
    y: start + 50,
    w: 9,
    h: 100,
    cache: "cord",
    paint(g) {
      g.fillStyle = ink;
      g.fillRect(0, 0, 9, 100);
      g.fillStyle = redInk;
      g.fillRect(2, 0, 5, 100);
    },
    animate(f) {
      const tag = t.pose(id);
      if (!tag || Math.abs(tag.x - anchorX) > 22 || tag.lift > 33) {
        f.opacity = 0;
        return;
      }
      const offset = tag.h / 2 - 7;
      const dx = tag.x + Math.sin(tag.angle) * offset - anchorX;
      const dy = tag.y - Math.cos(tag.angle) * offset - start;
      if (dy < 0) {
        f.opacity = 0;
        return;
      }
      f.x = anchorX + dx / 2;
      f.y = start + dy / 2;
      f.angle = -Math.atan2(dx, dy);
      f.h = Math.hypot(dx, dy);
    },
  });
}
