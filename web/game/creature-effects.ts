import type { GameObjects, Scene } from "phaser";
import type { CreatureReaction } from "./encounter-view.ts";

/** Original procedural maritime accents. The painted scene and all game
 * readings are stationary; the animated geometry occupies only the art crop. */
export class CreatureEffects {
  private readonly layer: GameObjects.Graphics;
  private active:
    (CreatureReaction & { age: number; receipt: boolean }) | undefined;

  constructor(scene: Scene) {
    this.layer = scene.add.graphics().setDepth(1);
  }

  start(reaction: CreatureReaction, receipt: boolean) {
    this.layer
      .setScale(receipt ? 0.9 : 0.5)
      .setPosition(receipt ? 80 : 790, receipt ? 0 : 36);
    this.active = { ...reaction, age: -reaction.delay, receipt };
  }

  reset() {
    this.active = undefined;
    this.layer.clear();
  }

  update(dt: number, enabled: boolean, receipt: boolean) {
    const g = this.layer.clear(),
      r = this.active;
    if (!r) return;
    if (!enabled || receipt !== r.receipt) {
      this.reset();
      return;
    }
    r.age += Math.min(dt, 50);
    if (r.age < 0) return;
    const t = Math.min(1, r.age / r.duration);
    if (t === 1) {
      this.reset();
      return;
    }
    // All strokes stay inside the right-hand art crop, not the title,
    // creature plate, cards or numeric receipt rows.
    const centerX = receipt ? 1247 : 1370;
    const centerY = receipt ? 252 : 150;
    const fade = Math.sin(Math.PI * t) * 0.76;
    const recoil = r.kind === "release",
      strike = r.kind === "attack";
    const direction = recoil ? 1 : -1;
    const travel = (t - 0.5) * direction * (strike ? 115 : 80);
    const x = centerX + travel,
      y = centerY;
    const subdued = r.kind === "miss" ? 0.4 : 1;
    const force = strike
      ? 1.0
      : r.kind === "prepare" || r.kind === "ward"
        ? 0.55
        : 0.76;
    if (r.kind === "prepare" || r.kind === "ward") {
      // Two taut wet ropes meet and hold. No halo implying invulnerability.
      for (let i = 0; i < 4; i++) {
        const slack = 28 * (1 - t);
        const offset = i * 3 - 5;
        g.lineStyle(i === 1 ? 2.7 : 1.2, 0xbfa681, fade * (0.74 - i * 0.1));
        g.lineBetween(
          centerX - 103,
          y - 25 + offset,
          centerX - 22,
          y + slack + offset,
        );
        g.lineBetween(
          centerX - 22,
          y + slack + offset,
          centerX + 83,
          y - 18 + offset,
        );
      }
      for (let i = 0; i < 7; i++) {
        const px = centerX - 18 + i * 5;
        g.fillStyle(0xd8c6a3, fade * 0.72).fillCircle(
          px,
          y + Math.sin(i * 2 + t * 6) * 6,
          1.2,
        );
      }
      return;
    }
    if (r.id === "maw") {
      // Foam shears off broken ribs in rough, irregular diagonal strokes.
      for (let i = 0; i < 11; i++) {
        const px = x + (i - 5) * 14 * force;
        const py = y + Math.sin(i * 2.3 + t * 6) * 18 * force;
        const len = (18 + ((i * 13) % 24)) * force;
        const tint = i % 3 === 0 ? 0xd3bd99 : 0xa4c6c0;
        g.lineStyle(
          i % 3 === 0 ? 2.4 : 1.25,
          tint,
          fade * subdued * (0.48 + 0.45 * Math.sin(i * 3 + 1) ** 2),
        );
        g.lineBetween(px, py, px + len, py - 8 * force);
        g.lineBetween(
          px + len,
          py - 8 * force,
          px + len + 11 * force,
          py + 3 * force,
        );
      }
      for (let i = 0; i < 20; i++) {
        const px = x + Math.sin(i * 4.3) * 98 * t * force;
        const py = y + Math.cos(i * 3.8) * 27 * t;
        g.fillStyle(0xd4d6bb, fade * subdued * 0.65).fillCircle(
          px,
          py,
          1.0 + (i % 3) * 0.4,
        );
      }
    } else if (r.id === "mimic") {
      // The false lantern collapses on attack, or dwindles away on release.
      const radius =
        (strike ? 1 - t : recoil ? 1 - t * 0.7 : 0.6 + t * 0.4) * 23;
      for (let i = 5; i >= 1; i--) {
        g.fillStyle(
          0xe1b368,
          fade * subdued * (0.035 + 0.025 * (6 - i)),
        ).fillEllipse(x, y, radius * i * 1.6, radius * i * 0.48);
      }
      g.fillStyle(0xf4d393, fade * subdued * 0.95).fillCircle(
        x,
        y,
        Math.max(1, radius * 0.25),
      );
      for (let i = 0; i < 9; i++) {
        const py = y + 11 + i * 2.4;
        const half = (5 + i * 3) * force * (1 - t * 0.45);
        const px = x + Math.sin(i * 2.9 + t * 8) * 8;
        g.lineStyle(
          1.5,
          0xd9b067,
          fade * subdued * (0.9 - i * 0.075),
        ).lineBetween(px - half, py, px + half, py);
      }
    } else {
      // Three narrow pressure waves: cool highlights and dispersed spray.
      for (let i = 0; i < 3; i++) {
        const width = (44 + t * 95 + i * 29) * force;
        const height = 10 + t * 34 + i * 6;
        g.lineStyle(
          1.8 - i * 0.3,
          0xb7d2dd,
          fade * subdued * (0.83 - i * 0.19),
        );
        g.strokeEllipse(x + direction * i * 7, y, width, height);
      }
      for (let i = 0; i < 13; i++) {
        const px = x + Math.sin(i * 3.2 + t * 2) * 80 * force;
        const py = y + Math.cos(i * 2.7) * 27;
        g.lineStyle(1, 0xd4e5e4, fade * subdued * 0.6).lineBetween(
          px,
          py,
          px + 4,
          py - 4,
        );
      }
    }
  }
}
