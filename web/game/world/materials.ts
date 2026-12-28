import { brush } from "./surface.ts";
import {
  BufferGeometry,
  CanvasTexture,
  Mesh,
  MeshStandardMaterial,
  Float32BufferAttribute,
  SRGBColorSpace,
  type Object3D,
} from "three";

// Quarter-sawn oak. Vary the grain around knots before cutting the board UVs.
// The same relief field provides the wet specular ridges and the dark pores.
function oak() {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 768;
  const g = brush(canvas);
  let seed = 1898;
  function sample() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  g.fillStyle = "#674634";
  g.fillRect(0, 0, canvas.width, canvas.height);
  const knots = Array.from(
    { length: 22 },
    () => [sample() * 1536, sample() * 768] as const,
  );
  for (let i = 0; i < 4700; i++) {
    const y = sample() * 768,
      x = sample() * 1850 - 314,
      w = 2 + sample() ** 3 * 390,
      strength = sample();
    g.beginPath();
    for (let j = x; j <= x + w; j += 5) {
      let r =
        y + 2 * Math.sin(j / 44 + y / 17) + 4 * Math.cos(j / 123 + y / 40);
      for (const [kx, ky] of knots) {
        const d = (j - kx) ** 2 / 3400 + (y - ky) ** 2 / 1600;
        if (d < 5) r += (Math.sign(y - ky) * 7) / (1 + d * 3);
      }
      g.lineTo(j, r + sample() * 0.52);
    }
    g.strokeStyle = sample() > 0.59 ? "#f5cb92" : "#160e0b";
    g.globalAlpha = 0.04 + strength ** 3 * 0.47;
    g.lineWidth = 0.25 + sample() ** 3 * 2;
    g.stroke();
  }
  g.globalAlpha = 1;
  const pixels = g.getImageData(0, 0, 1536, 768);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const shift = sample() * 30 - 15;
    for (let c = 0; c < 3; c++)
      pixels.data[i + c] = (pixels.data[i + c] ?? 0) + shift;
  }
  g.putImageData(pixels, 0, 0);
  const grain = new CanvasTexture(canvas);
  grain.colorSpace = SRGBColorSpace;
  return grain;
}

function isMesh(o: Object3D): o is Mesh {
  return o instanceof Mesh;
}
export function finishLaunch(model: Object3D) {
  const grain = oak();
  model.traverse((o) => {
    if (!isMesh(o) || !(o.material instanceof MeshStandardMaterial)) return;
    const m = o.material;
    if (m.name === "Flame") {
      m.emissive.set(0xff9a32);
      m.emissiveIntensity = 2;
    }
    if (m.name !== "Timber") return;
    m.color.set(0xdec8ae);
    m.map = grain;
    m.bumpMap = grain;
    m.bumpScale = 0.046;
    m.roughness = 0.54;
    if (!(o.geometry instanceof BufferGeometry)) return;
    const geometry = o.geometry;
    const position = geometry.getAttribute("position");
    const uv = new Float32Array(position.count * 2);
    for (let i = 0; i < position.count; i++) {
      uv[i * 2] = 0.5 + position.getX(i) / 13.4;
      uv[i * 2 + 1] =
        0.5 + (position.getY(i) + (o.parent?.position.y ?? 0)) / 7.5;
    }
    o.geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  });
}
