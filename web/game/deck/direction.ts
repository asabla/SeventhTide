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
    const atSea = [
      "salvage",
      "cards",
      "event",
      "board",
      "chart",
      "recover",
    ].includes(v.mode);
    if (!atSea) return;
    const weather = weatherProfile(v);
    const atHand = !v.practice?.complete;
    const reaction = this.reaction;
    // Leave the left of the painting in shadow for the current objective.
    // The wash runs over the lip of the model so the scene has no straight cutoff.
    t.add({
      id: "horizon",
      cache: v.art + atHand,
      x: 720,
      y: 132,
      w: 1880,
      h: 560,
      paint: (g) => {
        // The choir's faces and the mimic's light sit near the top edge.
        // Frame these paintings inside the 16:9 safe area, even on a phone.
        const high =
          v.art === "creature-choir.webp" || v.art === "creature-mimic.webp";
        const left = high ? 438 : 150;
        const top = high ? 165 : 0;
        const width = high ? 912 : 1430;
        picture(g, v.art, left, top, width, 560 - top);
        g.globalCompositeOperation = "source-atop";
        const shade = g.createLinearGradient(150, 0, 1580, 0);
        shade.addColorStop(0, "#031215fd");
        shade.addColorStop(0.24, "#031215d7");
        shade.addColorStop(0.53, "#0312151f");
        shade.addColorStop(0.77, "#03121500");
        shade.addColorStop(1, "#031215b0");
        g.fillStyle = atHand ? shade : "#041517b0";
        g.fillRect(0, 0, 1880, 560);
        const dusk = g.createRadialGradient(1527, 197, 0, 1527, 197, 171);
        dusk.addColorStop(0, "#061317ea");
        dusk.addColorStop(1, "#06131700");
        g.fillStyle = dusk;
        g.fillRect(0, 0, 1880, 560);
        g.globalCompositeOperation = "destination-in";
        const edges = g.createLinearGradient(left, 0, left + width, 0);
        edges.addColorStop(0, "#0000");
        edges.addColorStop(high ? 0.23 : 0.09, "#000");
        edges.addColorStop(high ? 0.83 : 0.9, "#000");
        edges.addColorStop(1, "#0000");
        g.fillStyle = edges;
        g.fillRect(0, 0, 1880, 560);
        const fade = g.createLinearGradient(0, top, 0, 560);
        fade.addColorStop(0, "#0000");
        fade.addColorStop(high ? 0.11 : 0.21, "#000");
        fade.addColorStop(0.72, "#000");
        fade.addColorStop(1, "#0000");
        g.fillStyle = fade;
        g.fillRect(0, 0, 1880, 560);
      },
      animate: (f, time) => {
        const beat =
          reaction && time
            ? Math.sin(
                Math.PI *
                  Math.min(
                    1,
                    Math.max(
                      0,
                      (time - this.changedAt - reaction.delay) /
                        reaction.duration,
                    ),
                  ),
              )
            : 0;
        const attack = reaction?.kind === "attack" ? beat : 0;
        f.y += Math.sin(time * 0.00088) * 4 + beat * 6;
        f.x += Math.sin(time * 0.00063) * 7 - attack * 36;
        f.w += attack * 85;
        f.h += attack * 22;
      },
    });
    t.add({
      id: "lamplight",
      cache: "lamp" + weather.shadow,
      x: 720,
      y: 578,
      w: 2050,
      h: 650,
      paint: (g) => {
        const wash = g.createLinearGradient(0, 0, 0, 650);
        wash.addColorStop(0, "#01111400");
        wash.addColorStop(0.24, "#03131477");
        wash.addColorStop(0.55, "#010a0b55");
        wash.addColorStop(1, "#010708e8");
        g.fillStyle = wash;
        g.fillRect(0, 0, 2050, 650);
        g.globalAlpha = 1 - weather.shadow * 0.56;
        const pool = g.createRadialGradient(910, 315, 0, 910, 315, 460);
        pool.addColorStop(0, "#ffaf522b");
        pool.addColorStop(1, "#ed9a4600");
        g.fillStyle = pool;
        g.fillRect(0, 0, 2050, 650);
      },
    });
    // A low band of spray separates the horizon from the card faces.
    t.add({
      id: "spray",
      cache: "spray",
      x: 720,
      y: 302,
      w: 2000,
      h: 264,
      paint(g) {
        g.scale(1, 0.38);
        for (let i = 0; i < 24; i++) {
          const x = 75 + i * 79;
          const y = 320 + Math.sin(i * 31) * 83;
          const mist = g.createRadialGradient(x, y, 0, x, y, 220);
          mist.addColorStop(0, "#93c4be32");
          mist.addColorStop(1, "#51798b00");
          g.fillStyle = mist;
          g.fillRect(x - 220, y - 220, 440, 440);
        }
      },
      animate(f, time) {
        f.x += Math.sin(time * 0.00039) * weather.drift * 64;
        f.y += Math.sin(time * 0.00072) * weather.surge * 18;
        f.opacity *= weather.mist * 0.65;
      },
    });
    if (weather.rain > 0.3) {
      // Interleave two showers so the storm never blinks off at the loop.
      for (const layer of [0, 1])
        t.add({
          id: "rain" + layer,
          cache: "rain" + layer,
          x: 720,
          y: 405,
          // A half-size rain texture keeps both layers below 7 MiB each.
          w: 980,
          h: 650,
          loop: true,
          paint(g) {
            g.scale(0.5, 0.5);
            g.lineWidth = layer ? 1.6 : 1;
            g.strokeStyle = "#c5e0e6";
            g.beginPath();
            const length = layer ? 22 : 14;
            for (let i = 0; i < 340; i++) {
              const x = (i * 751.33 + layer * 208) % 1960;
              const y = (i * i * 127.69 + layer * 237) % 1300;
              g.moveTo(x, y);
              g.lineTo(x - length * 0.39, y + length);
            }
            g.stroke();
          },
          animate(f, time) {
            f.w *= 2;
            f.h *= 2;
            const offset = (time * 0.002 + layer * 0.5) % 1;
            f.opacity *= time
              ? weather.rain *
                (layer ? 0.14 : 0.11) *
                Math.sin(offset * Math.PI) ** 2
              : 0;
            const fall = (offset - 0.5) * (layer ? 460 : 356);
            f.y += fall;
            f.x -= fall * 0.39;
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
          x: across(i, v.plays.length, 315, 535),
          y: 421,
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
            f.y -= travel * 40;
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
        x: 535,
        y: 388,
        w: 828,
        h: 62,
        paint: (g) => {
          frame(g, 828, 62);
          text(g, lines.join("     ·     "), 414, 31, 796, 26, teal, "small");
        },
        animate: (f, time) => {
          const age = time - start;
          f.opacity *= time
            ? Math.max(
                0,
                Math.min(1, age / settlementTiming(0).flow, (2150 - age) / 300),
              )
            : 0;
        },
      });
    }
  }
}
