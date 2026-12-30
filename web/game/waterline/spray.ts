import type { Table } from "../deck/table.ts";
export function spray(t: Table) {
  // Short ballistic arcs on either side of the swimmer break over the rope.
  for (let i = 0; i < 14; i++) {
    const distance = (i % 2 ? 1 : -1) * (32 + ((i * 29) % 80));
    t.add({
      id: "spray" + i,
      x: i % 2 ? 1275 : 1002,
      y: i % 2 ? 395 : 364,
      w: 12,
      h: 17,
      cache: "foam",
      loop: true,
      paint(g) {
        g.fillStyle = "#efffff";
        g.beginPath();
        g.ellipse(6, 9, 2 + (i % 3), 6, 0.57, 0, Math.PI * 2);
        g.fill();
      },
      animate(f, ms) {
        const a = (ms / (1140 + i * 61) + i * 0.371) % 1;
        f.x += distance * a;
        f.y -= 4 * a * (1 - a) * (50 + i * 6);
        f.opacity *= ms ? Math.sin(a * Math.PI) ** 2 * 0.9 : 0;
        f.angle = a * 4;
      },
    });
  }
}

export function target(t: Table) {
  t.add({
    id: "cast",
    x: 775,
    y: 387,
    w: 472,
    h: 176,
    paint(g) {
      g.fillStyle = "#ff601f";
      g.beginPath();
      g.moveTo(5, 153);
      g.bezierCurveTo(182, 35, 301, 191, 419, 41);
      g.lineTo(373, 44);
      g.lineTo(464, 10);
      g.lineTo(438, 99);
      g.lineTo(432, 57);
      g.bezierCurveTo(306, 220, 153, 72, 8, 173);
      g.fill();
      g.strokeStyle = "#ff9e54";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(58, 132);
      g.bezierCurveTo(168, 72, 303, 192, 425, 42);
      g.stroke();
    },
    animate(f, ms) {
      if (ms) f.x += 4 * Math.sin(ms / 280);
    },
  });
}
