// Orthographic concept. No type or readings on these layers.
const tau = 2 * Math.PI;
/**
 * @param {number} seed
 */
function sequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/**
 * @param {CanvasRenderingContext2D} g
 * @param {number} x
 * @param {number} y
 * @param {number} r
 * @param {string | CanvasGradient} tint
 */
function dot(g, x, y, r, tint) {
  g.fillStyle = tint;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.fill();
}

/**
 * @param {CanvasRenderingContext2D} g
 * @param {Path2D} path
 * @param {string | CanvasGradient | null} fill
 * @param {string} [stroke]
 */
function paint(g, path, fill, stroke, width = 1) {
  if (fill) {
    g.fillStyle = fill;
    g.fill(path);
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.stroke(path);
  }
}

/**
 * @param {CanvasGradient} brush
 * @param {Array<[number, string]>} stops
 */
function grad(brush, stops) {
  stops.forEach(([at, ink]) => brush.addColorStop(at, ink));
  return brush;
}

/**
 * @param {CanvasRenderingContext2D} g
 * @param {number} x
 * @param {number} y
 * @param {number} r
 * @param {string} color
 */
function glow(g, x, y, r, color) {
  dot(
    g,
    x,
    y,
    r,
    grad(g.createRadialGradient(x, y, 0, x, y, r), [
      [0, color],
      [1, color.slice(0, 7) + "00"],
    ]),
  );
}

// Jagged, inward-curving whalebone. A raised enamel edge catches the light.
/**
 * @param {CanvasRenderingContext2D} g
 * @param {number} length
 * @param {number} w
 * @param {() => number} rng
 */
function tooth(g, length, w, rng) {
  const skew = (rng() - 0.28) * w;
  const tip = new Path2D();
  tip.moveTo(-w * 0.54, -6);
  tip.quadraticCurveTo(-w * 0.31, length * 0.62, skew, length);
  tip.quadraticCurveTo(skew * 0.64 + w * 0.35, length * 0.48, w * 0.52, 0);
  tip.quadraticCurveTo(0, -19, -w * 0.54, -6);
  const enamel = grad(g.createLinearGradient(0, -6, 0, length), [
    [0, "#1c3736"],
    [0.16, "#656251"],
    [0.46, "#b4b198"],
    [1, "#eee5c6"],
  ]);
  paint(g, tip, enamel, "#04100e", 2);
  g.save();
  g.clip(tip);
  const crack = new Path2D();
  crack.moveTo(0, -2);
  crack.quadraticCurveTo(0, length * 0.14, skew + 1, length);
  crack.lineTo(w * 2, length);
  crack.lineTo(w * 2, -20);
  paint(g, crack, "#26241471");
  for (let i = 0; i < 42; i++) {
    const x = (rng() - 0.5) * w;
    g.fillStyle = rng() > 0.3 ? "#1f171246" : "#ffffee5c";
    g.fillRect(x, rng() * length * 0.79, rng() * 1.4, rng() * 15);
  }
  g.restore();
}

/**
 * @param {CanvasRenderingContext2D} g
 * @param {HTMLImageElement} sea
 */
export function paintMaw(g, sea) {
  const rng = sequence(499);
  g.save();
  g.translate(1270, 321);
  g.rotate(-0.16);
  g.scale(1, 1.08);
  const lip = 418;
  glow(g, 0, 0, 594, "#106866");
  dot(
    g,
    0,
    0,
    466,
    grad(g.createRadialGradient(0, 0, 0, 0, 0, 466), [
      [0, "#010204"],
      [0.5, "#020707"],
      [0.63, "#321514"],
      [0.71, "#060f12"],
      [0.78, "#5b2820"],
      [0.82, "#170c09"],
      [0.88, "#101612"],
      [0.92, "#395553"],
      [1, "#10252900"],
    ]),
  );
  for (let i = 0; i < 570; i++) {
    g.save();
    g.rotate(rng() * tau);
    const arc = new Path2D();
    arc.arc(0, 0, 248 + rng() * 210, 0, rng() * 0.34);
    paint(
      g,
      arc,
      null,
      rng() < 0.45 ? "#adcfc021" : "#0702019c",
      0.4 + rng() * 3,
    );
    g.restore();
  }
  for (let i = 0; i < 3; i++) {
    const n = [46, 66, 54][i];
    for (let j = 0; j < n; j++) {
      g.save();
      const depth = i === 2 ? 85 : rng() * 32 + 23;
      g.rotate(((j + 0.2 * rng()) * tau) / n + i * 0.3);
      g.translate(0, -lip + (2 - i) * 64 + (rng() - 0.5) * 14);
      g.rotate((rng() - 0.55) * 0.32);
      g.globalAlpha = [0.13, 0.34, 0.97][i];
      tooth(
        g,
        depth * (0.65 + 0.65 * rng()),
        [37, 31, 45][i] * (0.7 + rng() * 0.34),
        rng,
      );
      g.restore();
    }
  }
  g.globalCompositeOperation = "screen";
  g.globalAlpha = 0.22;
  g.save();
  g.beginPath();
  g.arc(0, 0, 473, 0, tau);
  g.arc(0, 0, 230, 0, tau, true);
  g.clip();
  g.drawImage(sea, -480, -480, 960, 960);
  g.restore();
  g.globalAlpha = 1;
  for (let i = 0; i < 280; i++) {
    g.save();
    g.rotate(rng() * tau);
    g.translate(0, -lip - rng() * 70);
    const bright = rng() < 0.35;
    for (let j = 0; j < 20; j++) {
      const d = (rng() - 0.5) * 19;
      dot(
        g,
        j * 1.9 + rng() * 15,
        d,
        rng() ** 4 * 3 + 0.4,
        bright ? "#baf4e48f" : "#9dc8bb42",
      );
    }
    g.restore();
  }
  g.restore();
}

/**
 * @param {() => number} rng
 * @param {number} y
 * @param {number} end
 */
function plank(rng, y, end) {
  const slab = new Path2D();
  slab.moveTo(-980, y);
  slab.lineTo(end - 120, y + rng() * 6);
  for (let i = 0; i < 11; i++) {
    slab.lineTo(end - rng() * 72, y + i * 9);
    slab.lineTo(end - 18 + rng() * 59, y + i * 9 + 4);
  }
  slab.lineTo(end - 18, y + 97);
  slab.lineTo(-980, y + 97 + rng() * 6);
  slab.closePath();
  return slab;
}

/**
 * @param {CanvasRenderingContext2D} g
 * @param {number} x
 * @param {number} y
 * @param {number} l
 * @param {number} a
 */
function lash(g, x, y, l, a, r = 11) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = "#000b";
  g.fillRect(-r + 3, 4, 2 * r + 5, l);
  g.fillStyle = grad(g.createLinearGradient(-r, 0, r, 0), [
    [0, "#221b19"],
    [0.22, "#bea47a"],
    [0.43, "#9b7955"],
    [1, "#251307"],
  ]);
  g.fillRect(-r, 0, 2 * r, l);
  for (let t = 0; t < l; t += r * 0.81) {
    const p = new Path2D();
    p.moveTo(-r, t + r * 0.72);
    p.quadraticCurveTo(r * 0.18, t + r * 0.45, r, t - r * 0.22);
    paint(g, p, null, "#251407da", 2.4);
    g.translate(0, 1.6);
    paint(g, p, null, "#e1c89d93", 0.8);
    g.translate(0, -1.6);
  }
  g.restore();
}

/**
 * @param {CanvasRenderingContext2D} g
 * @param {HTMLImageElement} oak
 */
export function paintRaft(g, oak, broken = false) {
  const rng = sequence(5721);
  g.save();
  g.translate(370, 595);
  g.rotate(-0.37);
  g.scale(1, 1.04);
  const ends = [482, 595, 507, 556, 440, 488, 451];
  ends.forEach((edge, i) => {
    const y = i * 100 - 294;
    const end = edge - (broken && i < 2 ? 485 : 0);
    const timber = plank(rng, y, end);
    g.save();
    g.shadowColor = "#03070afc";
    g.shadowBlur = 22;
    g.translate(0, 17);
    paint(g, timber, "#100e0b", "#30231a", 5);
    g.restore();
    paint(g, timber, "#766047", "#524135", 2);
    g.save();
    g.clip(timber);
    g.drawImage(
      oak,
      155,
      54 + 181 * (i % 4),
      1410,
      159,
      -970,
      y - 4,
      end + 1010,
      117,
    );
    g.fillStyle = grad(g.createLinearGradient(0, y, 0, y + 100), [
      [0, "#ffdea390"],
      [0.04, "#bf814139"],
      [0.23, "#48291a39"],
      [0.86, "#17151400"],
      [1, "#0e0706ab"],
    ]);
    g.fillRect(-940, y, 1660, 100);
    for (let j = 0; j < 280; j++) {
      const x = rng() * 1400 - 839;
      g.fillStyle = j % 7 === 0 ? "#ead9be47" : "#1007014a";
      g.fillRect(x, y + rng() * 100, 20 + rng() * 90, rng() * 1.65);
    }
    g.globalCompositeOperation = "screen";
    glow(g, end - 18, y + 30, 178, "#ddb98364");
    g.restore();
    for (const x of [-430, 340]) {
      if (x > end - 84) continue;
      dot(g, x, y + 19, 7, "#100900");
      dot(g, x - 1, y + 17, 5, "#694633");
      dot(g, x - 3, y + 15, 2, "#d7c6a9");
    }
  });
  for (const pos of [-277, 294]) {
    if (broken && pos > 0) continue;
    for (let i = 0; i < 4; i++)
      lash(g, pos + i * 12, -295, 694, 0.07 - i * 0.02, 7);
    lash(g, pos + 62, -275, 712, 0.03, 10);
    for (let i = 0; i < 4; i++) lash(g, pos - 16, -258 + i * 12, 98, -1.62, 7);
  }
  glow(g, 0, -94, 618, "#efa95a37");
  g.restore();
}
