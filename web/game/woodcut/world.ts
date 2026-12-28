import type { Table } from "../deck/table.ts";
import type { CreatureReaction } from "../encounter-view.ts";
import type { GameView } from "../model.ts";
import { bone, coal, hinge, printBlock } from "./block.ts";
import { printCreature } from "./creatures.ts";
import { harbour, rescue, broken, fatalCold } from "./landfall.ts";
import { motif } from "./watches.ts";
import { weatherProfile } from "../weather-plan.ts";
import { boat, diver, sky, surf, waves } from "./sea.ts";

export function pulse(
  reaction: CreatureReaction | undefined,
  time: number,
  start: number,
) {
  if (!reaction || !time) return 0;
  const phase = (time - start - reaction.delay) / reaction.duration;
  if (phase <= 0 || phase >= 1) return 0;
  const sign =
    reaction.kind === "attack"
      ? 1
      : reaction.kind === "approach" || reaction.kind === "miss"
        ? 0.35
        : -0.45;
  return Math.sin(Math.PI * phase) * sign;
}

export function printWorld(
  t: Table,
  v: GameView,
  reaction: CreatureReaction | undefined,
  at: number,
) {
  const wet =
    v.swimmer !== null && ["cards", "event", "recover"].includes(v.mode);
  // Extend solid inks through the unused area of any display. Only the
  // printed region uses a full-resolution texture. Never fade up the paper.
  printBlock(
    t,
    "paper",
    [0, 0, 4, 512],
    ({ g }) => {
      g.fillStyle = bone;
      g.fillRect(0, 0, 4, 256);
      g.fillStyle = coal;
      g.fillRect(0, 256, 4, 256);
    },
    (f) => {
      f.x = 720;
      f.y = 320;
      f.w = 12000;
      f.h = 3600;
      f.opacity = 1;
    },
  );
  printBlock(
    t,
    "sea",
    [-490, -110, 2420, 1210],
    (p) => {
      p.g.fillStyle = bone;
      p.g.fillRect(-490, -110, 2420, 1210);
      sky(p);
      waves(p);
    },
    (f) => {
      f.opacity = 1;
    },
  );

  const weather = weatherProfile(v);
  const impact = (time: number) => pulse(reaction, time, at);
  const damage = Math.max(0, Math.min(5, 5 - v.hull));
  const port = ["setup", "lobby", "join"].includes(v.mode);
  const afloat = v.mode !== "won" && (v.mode !== "lost" || v.hull > 0);
  if (port) {
    printBlock(t, "haven", [-110, 0, 1380, 900], harbour);
  } else if (!afloat) {
    printBlock(
      t,
      "landfall",
      [0, 0, 1410, 844],
      (p) => {
        if (v.mode === "won") rescue(p, v.art === "ending-narrow.webp");
        else broken(p, v.art === "ending-combined.webp");
      },
      undefined,
      v.art,
    );
  } else {
    printBlock(
      t,
      "boat",
      [705, -20, 600, 360],
      (p) => boat(p, wet, damage),
      (f, time) => {
        hinge(
          f,
          1000,
          275,
          (0.006 + 0.012 * weather.surge) * Math.sin(time * 0.00076) +
            impact(time) * 0.044,
        );
        f.y +=
          Math.sin(time * 0.00124) * 4 * weather.surge -
          impact(time) * 9 +
          damage * 2;
      },
      String(wet) + damage,
    );
    if (v.mode === "lost")
      printBlock(t, "scarf", [-20, 330, 688, 506], fatalCold);
    else if (!printCreature(t, v.art, impact)) {
      printBlock(
        t,
        "watch",
        [-310, 312, 1100, 650],
        motif(v.mode, v.art),
        (f, time) => {
          f.y += Math.sin(time * 0.00074) * 7;
          f.x += Math.sin(time * 0.0004) * 8;
        },
        v.mode + v.art,
      );
    }
  }
  printBlock(t, "foam", [700, 266, 670, 108], surf, (f, time) => {
    f.x += Math.sin(time * 0.001) * 14;
    f.y += Math.sin(time * 0.00179) * (4 + weather.surge * 3);
  });
  if (weather.rain > 0.3) {
    for (let i = 0; i < 2; i++) {
      printBlock(
        t,
        "squall" + i,
        [827, -100, 495, 415],
        ({ g, path, roll }) => {
          g.translate(827, -100);
          g.scale(0.5, 0.5);
          g.translate(-575, 275);
          for (let j = 0; j < 156; j++) {
            const x = 835 + roll(681),
              y = roll(674) - 271;
            path(`M${x} ${y}l-53 77 17 -29Z`, j % 3 === 0 ? bone : coal);
          }
        },
        (f, time) => {
          f.w *= 2;
          f.h *= 2;
          if (!time) {
            f.opacity = 0;
            return;
          }
          const progress = (time * 0.0018 + i * 0.5) % 1;
          f.opacity *= Math.sin(progress * Math.PI) ** 2 * weather.rain * 0.65;
          f.y += progress * 270;
          f.x -= progress * 106;
        },
        "",
        true,
      );
    }
  }
  if (wet)
    printBlock(t, "swimmer", [777, 240, 147, 244], diver, (f, time) => {
      hinge(f, 856, 251, Math.sin(time * 0.00087) * 0.06);
      f.y += Math.sin(time * 0.00124) * 3.5 - impact(time) * 9;
    });
}
