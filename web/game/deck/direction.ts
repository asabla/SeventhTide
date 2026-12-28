import { newEnding } from "../ending-plan.ts";
import { creatureReaction, type CreatureReaction } from "../encounter-view.ts";
import { publicArrivals, newTideResult } from "../motion-plan.ts";
import type { GameView } from "../model.ts";
import { weatherProfile } from "../weather-plan.ts";
import { picture } from "./ink.ts";
import type { Table } from "./table.ts";
import { revealPlays, watchResult, type Reveal } from "./feedback.ts";

// All times are offsets from a confirmed revision. No animation can authorize
// a move, hold a room poll or advance the voyage.
export class Director {
  private changedAt = 0;
  private reaction: CreatureReaction | undefined;
  private reveal: Reveal | undefined;
  private settlement: number | undefined;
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
      this.reveal = undefined;
      this.settlement = undefined;
      return;
    }
    const r = creatureReaction(before, v);
    if (r) {
      this.changedAt = t.clock;
      this.reaction = r;
    }
    if (v.mode !== "board") this.settlement = undefined;
    else if (newTideResult(before, v)) this.settlement = t.clock;
    if (v.mode !== "event") this.reveal = undefined;
    else if (before.mode === "cards") {
      const arrivals = publicArrivals(before, v);
      this.reveal = arrivals.length ? { start: t.clock, arrivals } : undefined;
    }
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
    if (v.mode === "event" && this.reveal)
      revealPlays(this.table, v, this.reveal);
    if (v.mode === "board" && this.settlement !== undefined)
      watchResult(this.table, v, this.settlement);
  }
}
