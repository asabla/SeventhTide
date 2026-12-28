import type { Table } from "../deck/table.ts";
import type { CreatureReaction } from "../encounter-view.ts";
import type { GameView } from "../model.ts";
import { bone, coal, hinge, printBlock } from "./block.ts";
import { ironMaw } from "./maw.ts";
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
  const impact = (time: number) => pulse(reaction, time, at);
  printBlock(
    t,
    "boat",
    [705, -20, 600, 360],
    (p) => boat(p, wet),
    (f, time) => {
      hinge(
        f,
        1000,
        275,
        0.016 * Math.sin(time * 0.00076) + impact(time) * 0.044,
      );
      f.y += Math.sin(time * 0.00124) * 3.5 - impact(time) * 9;
    },
    String(wet),
  );
  printBlock(t, "foam", [700, 266, 670, 108], surf, (f, time) => {
    f.x += Math.sin(time * 0.001) * 14;
    f.y += Math.sin(time * 0.00179) * 4;
  });
  if (v.art === "creature-maw.webp" || v.art === "under-raft.webp")
    ironMaw(t, impact);
  if (wet)
    printBlock(t, "swimmer", [777, 240, 147, 244], diver, (f, time) => {
      hinge(f, 856, 251, Math.sin(time * 0.00087) * 0.06);
      f.y += Math.sin(time * 0.00124) * 3.5 - impact(time) * 9;
    });
}
