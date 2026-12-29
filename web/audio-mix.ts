import type { Cue } from "./audio-foley.ts";

/** Each preference bus remains independent. Focus only attenuates the bed. */
export function createVoyageMixer(ctx: BaseAudioContext) {
  const master = ctx.createGain();
  const effects = ctx.createGain();
  const atmosphere = ctx.createGain();
  const music = ctx.createGain();
  const seaFocus = ctx.createGain();
  const scoreFocus = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -12;
  limiter.knee.value = 8;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.18;
  master.gain.value = 0;
  // The continuous surf was much louder than brief material impacts at
  // matching preference levels. Calibrate source families before mixing.
  const trim = (source: AudioNode, gain: number, destination: AudioNode) => {
    const node = ctx.createGain();
    node.gain.value = gain;
    source.connect(node).connect(destination);
  };
  trim(effects, 1.6, master);
  trim(atmosphere, 0.3, seaFocus);
  trim(music, 0.75, scoreFocus);
  seaFocus.connect(master);
  scoreFocus.connect(master);
  master.connect(limiter).connect(ctx.destination);
  return { master, effects, atmosphere, music, seaFocus, scoreFocus };
}

export interface TimedCue {
  cue: Cue;
  delay: number;
  pan?: number;
}

const strikingCues = new Set<Cue>([
  "hull-hit",
  "blocked",
  "maw-attack",
  "mimic-attack",
  "choir-attack",
  "maw-release",
  "mimic-release",
  "choir-release",
  "counter-tackle",
  "counter-missed",
  "crossing-bell",
  "finale-cable",
  "finale-signal",
  "finale-current",
  "buoy-chain",
  "buoy-echo",
  "victory",
  "defeat",
  "narrow-rescue",
  "hull-ending",
  "cold-ending",
  "combined-ending",
]);

/** A confirmed order has a brief acoustic foreground, not a second score. */
export function foregroundWindow(
  cues: readonly TimedCue[],
  effectsLevel: number,
) {
  const striking = cues.filter(({ cue }) => strikingCues.has(cue));
  if (!striking.length || effectsLevel <= 0) return undefined;
  const first = Math.max(0, Math.min(...striking.map(({ delay }) => delay)));
  const last = Math.max(...striking.map(({ delay }) => delay));
  const length = striking.some(({ cue }) =>
    [
      "victory",
      "defeat",
      "narrow-rescue",
      "hull-ending",
      "cold-ending",
      "combined-ending",
    ].includes(cue),
  )
    ? 2.5
    : 0.95;
  const strength = Math.min(1, effectsLevel);
  return {
    start: Math.max(0, first - 0.06),
    release: Math.max(first, last) + length,
    sea: 1 - 0.47 * strength,
    score: 1 - 0.61 * strength,
  };
}

// Some browsers implement scheduled gain changes without cancelAndHoldAtTime.
export function holdGain(
  param: {
    value: number;
    cancelScheduledValues(time: number): void;
    setValueAtTime(value: number, time: number): void;
    cancelAndHoldAtTime?(time: number): void;
  },
  time: number,
) {
  if (param.cancelAndHoldAtTime) {
    param.cancelAndHoldAtTime(time);
  } else {
    const current = param.value;
    param.cancelScheduledValues(time);
    param.setValueAtTime(current, time);
  }
}

export function setForeground(
  mixer: Pick<ReturnType<typeof createVoyageMixer>, "seaFocus" | "scoreFocus">,
  now: number,
  window: NonNullable<ReturnType<typeof foregroundWindow>>,
  previousRelease = now,
) {
  const start = now + window.start;
  const release = Math.max(previousRelease, now + window.release);
  for (const [param, gain] of [
    [mixer.seaFocus.gain, window.sea],
    [mixer.scoreFocus.gain, window.score],
  ] as const) {
    holdGain(param, start);
    param.setTargetAtTime(gain, start, 0.025);
    param.setTargetAtTime(1, release, 0.32);
  }
  return release;
}
