import { newEnding } from "../ending-plan.ts";
import { creatureReaction, type CreatureReaction } from "../encounter-view.ts";
import {
  newPublicPlay,
  newTideResult,
  publicPlayTiming,
  settlementTiming,
} from "../motion-plan.ts";
import { changeText, equipmentKey, toolKey, type GameView } from "../model.ts";
import { weatherProfile } from "../weather-plan.ts";
import { frame, gold, ink, ivory, picture, teal, text, wrap } from "./ink.ts";
import type { Table } from "./table.ts";
import { across } from "./table.ts";

// All times are offsets from a confirmed revision. No animation can authorize
// a move, hold a room poll or advance the voyage.
export class Director {
  private changedAt = 0;
  private reaction: CreatureReaction | undefined;
  private arrival = 0;
  private settlement = 0;
  endingAt: number | undefined;
  private table: Table;
  constructor(table: Table) {
    this.table = table;
  }
  sync(before: GameView | undefined, v: GameView) {
    const t = this.table;
    if (newEnding(before, v)) this.endingAt = t.clock;
    else if (!before || before.mode !== v.mode) this.endingAt = undefined;
    if (!before) {
      this.reaction = undefined;
      this.arrival = 0;
      this.settlement = 0;
      return;
    }
    const r = creatureReaction(before, v);
    if (r) {
      this.changedAt = t.clock;
      this.reaction = r;
    }
    if (newTideResult(before, v)) this.settlement = t.clock + 0.001;
    if (
      v.mode === "event" &&
      before.mode === "cards" &&
      v.plays.some((p) => newPublicPlay(before, v, p))
    )
      this.arrival = t.clock + 0.001;
  }
  world(v: GameView) {
    const t = this.table;
    const atSea = ["cards", "event", "board", "recover"].includes(v.mode);
    if (!atSea) return;
    const weather = weatherProfile(v);
    t.add({
      id: "horizon" + v.art,
      cache: v.art,
      x: 720,
      y: 56,
      w: 1270,
      h: 252,
      paint: (g) => {
        picture(g, v.art, 0, 0, 1270, 252);
        g.globalCompositeOperation = "destination-in";
        const fade = g.createRadialGradient(635, 105, 6, 635, 105, 632);
        fade.addColorStop(0, "#000d");
        fade.addColorStop(0.65, "#000a");
        fade.addColorStop(1, "#0000");
        g.fillStyle = fade;
        g.fillRect(0, 0, 1270, 252);
        const edge = g.createLinearGradient(0, 83, 0, 252);
        edge.addColorStop(0, "#000");
        edge.addColorStop(1, "#0000");
        g.fillStyle = edge;
        g.fillRect(0, 0, 1270, 252);
        g.globalCompositeOperation = "source-atop";
        g.fillStyle = "#05171b66";
        g.fillRect(0, 0, 1270, 252);
      },
    });
    const reaction = this.reaction;
    const creature =
      v.sighting?.id ??
      (reaction && t.clock - this.changedAt < 1400 ? reaction.id : undefined);
    if (creature) {
      const jaws = creature === "maw",
        choir = creature === "choir";
      const image = jaws
        ? "abyss-jaw.webp"
        : choir
          ? "abyss-chorister.webp"
          : "abyss-lure.webp";
      const count = jaws ? 2 : choir ? 4 : 1;
      for (let i = 0; i < count; i++) {
        const w = jaws ? 328 : choir ? 155 : 248;
        t.add({
          id: "visitor" + creature + i,
          cache: image,
          x: 1360,
          y: 410,
          w,
          h: w,
          paint: (g) => picture(g, image, 0, 0, w, w),
          animate: (f, time) => {
            const period = time * 0.001,
              elapsed = time - this.changedAt;
            const a = reaction
              ? Math.min(
                  1,
                  Math.max(0, (elapsed - reaction.delay) / reaction.duration),
                )
              : 0;
            const pulse = Math.sin(a * Math.PI);
            const attack = reaction?.kind === "attack" ? pulse : 0;
            const approach = v.sighting?.adverse ? 0.85 : 0.46;
            const depth =
              v.sighting?.state === "diverted"
                ? 0.13
                : v.sighting
                  ? approach
                  : 0;
            f.opacity *= Math.min(0.94, depth + pulse * 0.54);
            const phase = period * 1.3 + i;
            f.x = 1410 - 51 * depth + Math.sin(phase) * 17 - attack * 121;
            f.y = 439 + Math.cos(phase) * 15;
            if (jaws) {
              const jaw = i === 0 ? -1 : 1;
              f.y += jaw * (46 + 9 * Math.sin(period * 1.6) - attack * 46);
              f.angle =
                i * Math.PI +
                jaw * (0.18 + Math.sin(period) * 0.07 - attack * 0.22);
            } else if (choir) {
              f.x = i % 2 ? f.x : 1440 - f.x;
              f.y += i * 61 - 91;
              f.angle = Math.sin(phase) * 0.28;
            } else f.angle = 0.44 * Math.cos(phase);
          },
        });
      }
    }
    if (weather.rain > 0.3) {
      t.add({
        id: "rain",
        cache: "rain",
        x: 720,
        y: 405,
        w: 1750,
        h: 1460,
        paint: (g) => {
          g.lineWidth = 1.6;
          g.strokeStyle = "#c5e0e6";
          g.beginPath();
          for (let i = 0; i < 420; i++) {
            const x = (i * 751.33) % 1750,
              y = (i * i * 127.69) % 1460;
            g.moveTo(x, y);
            g.lineTo(x - 9, y + 19);
          }
          g.stroke();
        },
        animate: (f, time) => {
          const offset = (time * 0.002) % 1;
          f.opacity *= time
            ? weather.rain * 0.18 * Math.sin(offset * Math.PI)
            : 0;
          f.y += offset * 522 - 261;
          f.x -= offset * 203 - 101;
        },
      });
    }
  }
  feedback(v: GameView) {
    const t = this.table;
    if (v.mode === "event" && this.arrival && t.clock - this.arrival < 2100) {
      const start = this.arrival;
      v.plays.forEach((p, i) => {
        const timing = publicPlayTiming(i, p.actor === v.me, Boolean(p.card));
        const art = p.card
          ? equipmentKey(p.card, p.actor === v.swimmer)
          : toolKey(p.id);
        const changes = p.changes.map((delta) => changeText(v, delta));
        t.add({
          id: "impact" + p.actor,
          x: across(i, v.plays.length, 328),
          y: 695,
          w: 306,
          h: 128,
          paint: (g) => {
            frame(g, 306, 128, false, Boolean(p.card));
            picture(g, art, 10, 12, 93, 104, p.card ? 4 : 46);
            text(g, p.name, 198, 29, 181, 22, p.card ? ink : gold);
            wrap(
              g,
              changes.join(" · ") || "Played",
              198,
              79,
              177,
              17,
              p.card ? ink : ivory,
              3,
            );
          },
          animate: (f, time) => {
            const elapsed = time - start - timing.delay;
            f.opacity *= time
              ? Math.max(0, Math.min(1, elapsed / 135, (1850 - elapsed) / 335))
              : 0;
            const travel = Math.max(0, 1 - elapsed / 325);
            f.y += travel * 112;
            f.angle = 0.13 * travel;
          },
        });
      });
    }
    if (
      this.settlement &&
      t.clock - this.settlement < 2250 &&
      v.receipt &&
      !v.offerSeats.length &&
      v.mode === "board"
    ) {
      const start = this.settlement;
      const bill = v.receipt;
      const lines = [
        v.result?.choice ?? "Watch settled",
        "Hull " + bill.opening.hull + " → " + bill.after.hull,
        ...v.crew.map(
          (p, i) =>
            p.name +
            "  " +
            bill.opening.crew[i]?.cold +
            " → " +
            bill.after.crew[i]?.cold +
            " cold",
        ),
      ];
      t.add({
        id: "summary",
        x: 720,
        y: 686,
        w: 884,
        h: 74,
        paint: (g) => {
          frame(g, 884, 74);
          text(g, lines.join("     ·     "), 442, 37, 832, 26, teal, "small");
        },
        animate: (f, time) => {
          const age = time - start;
          f.opacity *= time
            ? Math.max(
                0,
                Math.min(1, age / settlementTiming(0).flow, (2150 - age) / 300),
              )
            : 0;
          f.y += Math.max(0, 1 - age / 300) * 30;
        },
      });
    }
  }
}
