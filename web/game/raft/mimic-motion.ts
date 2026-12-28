import type { CreatureReaction, CreatureSighting } from "../encounter-view.ts";

// The false light repeats the port lamp a fraction of a second late.
export function flame(time: number) {
  return 0.65 + 0.2 * Math.sin(time * 0.008) + 0.13 * Math.sin(time * 0.031);
}

// Anchor the flame, not the centre of the animal. A ward pushes it
// beyond the rail. Only a diversion extinguishes the light.
const distance = {
  gripping: 0,
  closing: 0.14,
  crossing: 0.26,
  following: 0.66,
  held: 0.94,
  diverted: 1,
};

export function mimicMotion(
  state: CreatureSighting["state"],
  reaction: CreatureReaction | undefined,
  start: number,
  time: number,
) {
  const active = time && reaction?.id === "mimic" ? reaction : undefined;
  const phase = active
    ? Math.max(0, Math.min(1, (time - start - active.delay) / active.duration))
    : 1;
  const ease = phase * phase * (3 - 2 * phase);
  const leaving = state === "diverted";
  const pulse = phase < 1 ? Math.sin(Math.PI * phase) : 0;
  const strike = active?.kind === "attack" ? pulse : 0;
  const recoil =
    active?.kind === "prepare" ? pulse : active?.kind === "miss" ? -pulse : 0;
  // A distant light must not jump to full size on the first frame of a counter.
  const from = active?.from
    ? distance[active.from]
    : leaving
      ? 0
      : active?.kind === "approach"
        ? 1
        : distance[state];
  const depth = from + (distance[state] - from) * ease - strike * 0.45;
  const scale = 1 - depth * 0.49;
  const opacity = leaving
    ? (1 - ease) * (1 - from * 0.46)
    : Math.min(1, 1 - depth * 0.46);
  return {
    x:
      1340 +
      26 * depth +
      18 * recoil -
      52 * strike +
      5 * Math.sin(time * 0.0016),
    y:
      310 -
      41 * depth +
      9 * Math.sin(time * 0.0021) +
      (leaving ? ease * 160 : 0),
    angle: 0.033 * Math.sin(time * 0.0018) + recoil * 0.11 - strike * 0.19,
    scale,
    opacity,
    light:
      opacity *
      Math.min(1, (time ? flame(time - 360) : flame(0)) + strike * 0.6),
  };
}
