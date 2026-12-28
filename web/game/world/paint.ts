import { brush } from "./surface.ts";
function painted(size: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(brush(canvas));
  return canvas;
}

export function compass() {
  const map = painted(256, (g) => {
    g.translate(128, 128);
    g.fillStyle = "#102929";
    g.beginPath();
    g.arc(0, 0, 128, 0, 7);
    g.fill();
    for (let i = 0; i < 64; i++) {
      g.fillStyle = i % 4 ? "#998763" : "#e6c087";
      g.fillRect(-1, -125, i % 4 ? 2 : 4, i % 4 ? 9 : 17);
      if (i % 8 === 0) {
        g.beginPath();
        g.moveTo(-14, -14);
        g.lineTo(0, i % 16 ? -61 : -77);
        g.lineTo(14, -14);
        g.fill();
      }
      if (i % 16 === 0) {
        g.font = "bold 29px Georgia";
        g.textAlign = "center";
        g.fillText("NESW".charAt(i / 16), 0, -80);
      }
      g.rotate(Math.PI / 32);
    }
  });
  return map;
}
export function halo() {
  const map = painted(128, (g) => {
    const radial = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    radial.addColorStop(0, "#ffdda0");
    radial.addColorStop(0.16, "#ff9b408a");
    radial.addColorStop(0.47, "#ff731435");
    radial.addColorStop(1, "#e6600000");
    g.fillStyle = radial;
    g.fillRect(0, 0, 128, 128);
  });
  return map;
}
