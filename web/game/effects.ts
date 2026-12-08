import type { GameObjects, Scene } from "phaser";
import type { GameView } from "./model.ts";
import { WIDTH, HEIGHT } from "./layout.ts";
import { RESOURCE_FLOW_MS } from "./motion-plan.ts";
import { stormStage, weatherIntensity } from "./survival-view.ts";

const mistKey = "weather:mist";
function mistTexture(scene: Scene) {
  if (scene.textures.exists(mistKey)) return;
  const texture = scene.textures.createCanvas(mistKey, 256, 256);
  if (!texture) return;
  const ctx = texture.getContext();
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, "rgba(150,196,186,0.45)");
  gradient.addColorStop(0.43, "rgba(96,150,145,0.23)");
  gradient.addColorStop(1, "rgba(56,105,106,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  texture.refresh();
}

/** A bounded, noninteractive sea layer below the playing surface. */
export class SeaWeather {
  private readonly wake: GameObjects.Graphics;
  private readonly rain: GameObjects.Graphics;
  private readonly light: GameObjects.Image;
  private readonly foam: GameObjects.Graphics;
  private readonly mist: GameObjects.Image[];
  private elapsed = 0;
  private intensity = 0.5;
  constructor(scene: Scene) {
    mistTexture(scene);
    this.mist = [0, 1, 2].map(() =>
      scene.add.image(0, 0, mistKey).setDisplaySize(740, 370).setAlpha(0),
    );
    this.wake = scene.add.graphics();
    this.rain = scene.add.graphics();
    this.foam = scene.add.graphics();
    this.light = scene.add
      .image(WIDTH - 150, 170, mistKey)
      .setDisplaySize(820, 510)
      .setTint(0xe3af64)
      .setAlpha(0);
  }
  update(dt: number, view: GameView | undefined, animated: boolean) {
    this.rain.clear();
    this.wake.clear();
    this.foam.clear();
    if (!animated) {
      this.light.setAlpha(0);
      this.mist.forEach((image) => image.setAlpha(0));
      return;
    }
    const sec = Math.min(dt, 50) / 1000;
    this.elapsed += sec;
    const target = weatherIntensity(view);
    this.intensity += (target - this.intensity) * Math.min(1, sec * 1.5);
    const t = this.elapsed,
      force = this.intensity;
    this.light.setAlpha(
      view?.mode === "won"
        ? 0.28
        : view?.mode === "lost"
          ? 0
          : 0.12 + 0.045 * Math.sin(t * 1.8) + 0.024 * Math.sin(t * 4.7),
    );
    // Broken surface foam follows the perimeter and leaves the chart still.
    for (let i = 0; i < 14; i++) {
      const phase = (t * 0.11 + i * 0.073) % 1;
      const y = ((i * 109 + t * 19) % (HEIGHT + 60)) - 30;
      const x =
        (i % 2 ? WIDTH - 60 : 24) +
        (i % 2 ? -1 : 1) * phase * (45 + force * 55);
      const alpha = Math.sin(phase * Math.PI) * 0.17 * force;
      for (let j = 0; j < 5; j++) {
        const xx = x + j * 4;
        const yy = y + j * 6 + Math.sin(t + j) * 3;
        this.foam
          .lineStyle(1.4, 0xc4d5c6, alpha * (1 - j / 6))
          .lineBetween(xx, yy, xx + 3 + j, yy + 4);
      }
    }
    this.mist.forEach((image, i) => {
      const phase = (t * 0.065 + i * 0.34) % 1;
      image.setPosition(
        i % 2 ? WIDTH - 90 - phase * 180 : 65 + phase * 130,
        ((i * 287 + t * 20) % (HEIGHT + 240)) - 120,
      );
      image.setAlpha(Math.sin(phase * Math.PI) * (0.18 + force * 0.24));
    });
    // A second wake approaches from the unoccupied outer chart, never over
    // cards. Its amplitude is a public creature-distance cue.
    const sighting = view?.sighting;
    const pursuit = sighting
      ? sighting.state === "diverted"
        ? "drawn-off"
        : sighting.adverse
          ? "closing"
          : "following"
      : view?.pursuit;
    if (
      view?.mode !== "won" &&
      view?.mode !== "lost" &&
      (pursuit === "following" || pursuit === "closing")
    ) {
      const close = pursuit === "closing";
      const phase = (t * (close ? 0.17 : 0.09)) % 1;
      const x = WIDTH - 55 - phase * (close ? 210 : 100);
      const y = 485 + Math.sin(t * 0.55) * 175;
      const fade = Math.sin(phase * Math.PI) * (close ? 0.65 : 0.36);
      const tint =
        view?.creature === "maw"
          ? 0xb49371
          : view?.creature === "mimic"
            ? 0xd3b66e
            : view?.creature === "choir"
              ? 0xaecbde
              : 0xa0c1ad;
      if (view?.creature === "mimic") {
        this.wake.fillStyle(0xd6ab55, fade * 0.13).fillEllipse(x, y, 95, 44);
        this.wake.fillStyle(0xffd68a, fade * 0.3).fillCircle(x, y, 8);
      }
      for (let i = 0; i < 11; i++) {
        const ripple = i / 10;
        this.wake
          .fillStyle(0x020a0b, fade * (1 - ripple) * 0.32)
          .fillEllipse(
            x + ripple * 40,
            y - 145 + ripple * 280,
            86 - ripple * 30,
            65,
          );
      }
      for (let i = 0; i < 3; i++) {
        const radius = 48 + phase * 94 + i * 24;
        for (let segment = 0; segment < 26; segment++) {
          const a = Math.PI * (0.65 + segment * 0.031);
          const r = radius + 4 * Math.sin(a * 9 + t * 2 + i);
          const next = a + 0.024;
          this.wake.lineStyle(
            1.5 - i * 0.35,
            tint,
            fade *
              (0.44 - i * 0.1) *
              (0.45 + 0.55 * Math.sin(segment * 1.73) ** 2),
          );
          this.wake.lineBetween(
            x + Math.cos(a) * r,
            y + Math.sin(a) * r,
            x + Math.cos(next) * (r + 1),
            y + Math.sin(next) * (r + 1),
          );
        }
      }
    }
    // Cold spray gathers at the outer edge from the first storm watch.
    if (
      view &&
      view.mode !== "won" &&
      view.mode !== "lost" &&
      stormStage(view) !== "open"
    ) {
      for (let i = 0; i < 28; i++) {
        const phase = (t * 0.14 + i * 0.167) % 1;
        const x = WIDTH - (13 + 86 * phase);
        const y = (i * 93 + t * 47) % HEIGHT;
        this.foam
          .lineStyle(1.2, 0xc6e1df, Math.sin(phase * Math.PI) * force * 0.2)
          .lineBetween(x, y, x + 8, y - 9);
      }
    }
    for (let i = 0; i < 64; i++) {
      const x = (((i * 137.9 - t * (45 + force * 33)) % WIDTH) + WIDTH) % WIDTH;
      const y = (i * 89.7 + t * (115 + force * 120)) % HEIGHT;
      const length = 12 + force * 17 + (i % 4) * 3;
      this.rain
        .lineStyle(
          i % 7 === 0 ? 1.35 : 0.8,
          0xb1dac8,
          (0.035 + (i % 3) * 0.019) * force,
        )
        .lineBetween(x, y, x - length * 0.43, y + length);
    }
    for (let i = 0; i < 28; i++) {
      const phase = (t * 0.23 + i * 0.143) % 1;
      const x = i % 2 ? 20 + phase * 130 : WIDTH - 20 - phase * 130;
      const y = (i * 83.1 + t * 34) % HEIGHT;
      this.rain
        .fillStyle(0xaadad0, Math.sin(phase * Math.PI) * force * 0.24)
        .fillCircle(x, y, 1 + phase * 1.8);
    }
  }
}

type Point = { x: number; y: number };
type Impulse = {
  from: Point;
  to?: Point;
  color: number;
  age: number;
  duration: number;
  kind: "stamp" | "water" | "flow" | "dust" | "frost" | "shelter";
};

/** Short-lived, noninteractive accents. No effect owns a gameplay transition. */
export class TableEffects {
  private readonly layer: GameObjects.Graphics;
  private impulses: Impulse[] = [];
  constructor(scene: Scene) {
    this.layer = scene.add.graphics().setDepth(2);
  }
  burst(
    x: number,
    y: number,
    color = 0xc9aa72,
    kind: Impulse["kind"] = "stamp",
    delay = 0,
  ) {
    this.add({
      from: { x, y },
      color,
      age: -delay,
      duration: kind === "water" || kind === "frost" ? 700 : 480,
      kind,
    });
  }
  flow(from: Point, to: Point, color: number, delay = 0) {
    this.add({
      from,
      to,
      color,
      age: -delay,
      duration: RESOURCE_FLOW_MS,
      kind: "flow",
    });
  }
  private add(impulse: Impulse) {
    this.impulses.push(impulse);
    if (this.impulses.length > 24) this.impulses.shift();
  }
  update(dt: number, enabled: boolean) {
    const g = this.layer.clear();
    if (!enabled) {
      this.impulses = [];
      return;
    }
    for (const e of this.impulses) {
      e.age += Math.min(dt, 50);
      if (e.age < 0) continue;
      const t = Math.min(1, e.age / e.duration);
      const fade = (1 - t) ** 2;
      if (e.kind === "flow" && e.to) {
        // Three small travelling glints, not a line across the table.
        for (let i = 0; i < 3; i++) {
          const f = Math.max(0, t - i * 0.045);
          const x = e.from.x + (e.to.x - e.from.x) * f;
          const y =
            e.from.y + (e.to.y - e.from.y) * f - 70 * Math.sin(f * Math.PI);
          g.fillStyle(e.color, Math.sin(f * Math.PI) * 0.8).fillCircle(
            x,
            y,
            3.4 - i * 0.65,
          );
        }
        continue;
      }
      if (e.kind === "frost" || e.kind === "shelter") {
        const radius = 12 + t * 45;
        g.lineStyle(1.8, e.color, fade * 0.9);
        for (let i = 0; i < 6; i++) {
          const angle = (i * Math.PI) / 3;
          const x = e.from.x + Math.cos(angle) * radius,
            y = e.from.y + Math.sin(angle) * radius;
          if (e.kind === "frost") {
            g.lineBetween(
              x,
              y,
              x + Math.cos(angle) * 12,
              y + Math.sin(angle) * 12,
            );
            g.lineBetween(
              x,
              y,
              x + Math.cos(angle + 1.1) * 6,
              y + Math.sin(angle + 1.1) * 6,
            );
            g.lineBetween(
              x,
              y,
              x + Math.cos(angle - 1.1) * 6,
              y + Math.sin(angle - 1.1) * 6,
            );
          } else {
            g.lineBetween(x - 6, y + 4, x, y - 5);
            g.lineBetween(x, y - 5, x + 6, y + 4);
          }
        }
        continue;
      }
      const radius = (e.kind === "water" ? 105 : 68) * t + 12;
      if (e.kind !== "dust") {
        g.lineStyle(2, e.color, fade * 0.8);
        if (e.kind === "water")
          g.strokeEllipse(e.from.x, e.from.y, radius * 2, radius * 0.7);
        else g.strokeCircle(e.from.x, e.from.y, radius);
      }
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12 + 0.4;
        const r = radius * (0.5 + (i % 4) * 0.18);
        g.fillStyle(e.color, fade * 0.85).fillCircle(
          e.from.x + Math.cos(a) * r,
          e.from.y +
            Math.sin(a) *
              r *
              (e.kind === "water" || e.kind === "dust" ? 0.36 : 1) -
            (e.kind === "dust" ? 22 * t : 0),
          (1.5 + (i % 3) * 0.45) * (1 - t * 0.35),
        );
      }
    }
    this.impulses = this.impulses.filter((e) => e.age < e.duration);
  }
}
