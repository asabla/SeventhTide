import type { CreatureReaction, CreatureSighting } from "../encounter-view.ts";
// Depth is measured from the far rail of the raft. Only a public grip can
// reach the deck. A ward drives the same shape beyond the breaking water.
const distance = {
  gripping: 0,
  closing: 44,
  following: 102,
  crossing: 74,
  held: 149,
  diverted: 390,
};

type State = CreatureSighting["state"];

export function mawMotion(
  state: State,
  reaction: CreatureReaction | undefined,
  age: number,
  still: boolean,
) {
  const active = reaction?.id === "maw" && !still;
  const phase = active
    ? Math.min(1, Math.max(0, (age - reaction.delay) / reaction.duration))
    : 1;
  const pulse = phase < 1 ? Math.sin(Math.PI * phase) : 0;
  const leaving = state === "diverted";
  const exit = phase * phase * (3 - 2 * phase);
  const strike = active && reaction.kind === "attack" ? pulse : 0;
  const grip =
    active && reaction.kind === "prepare"
      ? -pulse
      : active && reaction.kind === "miss"
        ? pulse
        : 0;
  const away = leaving
    ? distance.diverted * exit
    : active && reaction.kind === "ward"
      ? distance.closing + (distance[state] - distance.closing) * exit
      : distance[state];
  return {
    reach:
      away -
      90 * strike -
      25 * grip +
      (active && reaction.kind === "approach" ? 120 * (1 - exit) : 0),
    light: leaving
      ? 1 - exit
      : state === "held"
        ? 0.38
        : state === "following"
          ? 0.72
          : 1,
    twist: grip * 0.12 + strike * 0.24,
  };
}
