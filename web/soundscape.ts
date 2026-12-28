export type SeaState =
  "harbour" | "open" | "storm" | "breakers" | "crossing" | "shore" | "lost";

const profiles = {
  harbour: { surf: 0.22, wind: 0.13, cutoff: 520, swell: 0.13, score: 0.32 },
  open: { surf: 0.43, wind: 0.22, cutoff: 880, swell: 0.19, score: 0.42 },
  storm: { surf: 0.63, wind: 0.39, cutoff: 1550, swell: 0.3, score: 0.58 },
  breakers: { surf: 0.74, wind: 0.44, cutoff: 1760, swell: 0.37, score: 0.65 },
  crossing: { surf: 0.79, wind: 0.46, cutoff: 1930, swell: 0.43, score: 0.72 },
  shore: { surf: 0.18, wind: 0.09, cutoff: 540, swell: 0.11, score: 0.48 },
  lost: { surf: 0.11, wind: 0.12, cutoff: 220, swell: 0.08, score: 0.18 },
} satisfies Record<SeaState, Record<string, number>>;

export function seaProfile(state: SeaState) {
  return profiles[state];
}

function seededNoise(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 2147483648 - 1;
  };
}

/** Cyclic stereo noise: warm up the filter and overlap the seam, not a silent gap. */
export function oceanSamples(length: number, seed: number, memory: number) {
  const random = seededNoise(seed);
  const edge = Math.min(Math.floor(length / 4), 4096);
  const data = new Float32Array(length + edge);
  let last = 0;
  for (let i = -4096; i < data.length; i++) {
    last = last * memory + random() * (1 - memory);
    if (i >= 0) data[i] = last;
  }
  for (let i = 0; i < edge; i++) {
    const t = i / edge;
    data[i] = (data[i + length] ?? 0) * (1 - t) + (data[i] ?? 0) * t;
  }
  return data.slice(0, length);
}

function oceanBuffer(ctx: BaseAudioContext, memory: number, seed: number) {
  const length = Math.floor(ctx.sampleRate * 13);
  const b = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let i = 0; i < 2; i++)
    b.copyToChannel(oceanSamples(length, seed + i * 143, memory), i);
  return b;
}

/** A slow, original bowed-string texture. Overlapping envelopes make a continuous 24-second phrase. */
export function scoreSamples(sampleRate: number, channel: number) {
  const seconds = 24;
  const samples = new Float32Array(sampleRate * seconds);
  const chords = [
    [55, 82.41, 110],
    [55, 73.42, 110],
    [49, 73.42, 98],
    [55, 82.41, 110],
  ];
  for (const [k, chord] of chords.entries()) {
    for (const [voice, hz] of chord.entries()) {
      for (let i = 0; i < sampleRate * 8; i++) {
        const elapsed = i / sampleRate;
        const envelope = Math.sin((Math.PI * elapsed) / 8) ** 2;
        const phase =
          2 * Math.PI * hz * elapsed +
          0.24 * Math.sin(elapsed * (1.3 + voice * 0.42) + channel);
        const value =
          envelope *
          (Math.sin(phase) +
            0.21 * Math.sin(phase * 2.003) +
            0.08 * Math.sin(phase * 3)) *
          (voice === 0 ? 0.065 : 0.028);
        const offset = (k * 6 * sampleRate + i) % samples.length;
        samples[offset] = (samples[offset] ?? 0) + value;
      }
    }
  }
  return samples;
}

export function scoreBuffer(ctx: BaseAudioContext) {
  // The highest partial is below 400 Hz; a smaller buffer is ample and
  // inexpensive to prepare on the first user gesture.
  const sampleRate = 16000;
  const b = ctx.createBuffer(2, sampleRate * 24, sampleRate);
  for (let channel = 0; channel < 2; channel++)
    b.copyToChannel(scoreSamples(sampleRate, channel), channel);
  return b;
}

const scores = new WeakMap<BaseAudioContext, AudioBuffer>();
function cachedScore(ctx: BaseAudioContext) {
  const cached = scores.get(ctx);
  if (cached) return cached;
  const buffer = scoreBuffer(ctx);
  scores.set(ctx, buffer);
  return buffer;
}
export class Soundscape {
  private readonly voices: {
    source: AudioBufferSourceNode;
    filter: BiquadFilterNode;
    gain: GainNode;
  }[];
  private readonly swell: OscillatorNode;
  private readonly depth: GainNode;
  private readonly score: AudioBufferSourceNode;
  private readonly scoreGain: GainNode;
  private readonly scoreFilter: BiquadFilterNode;
  private readonly ctx: BaseAudioContext;
  constructor(ctx: BaseAudioContext, sea: AudioNode, music: AudioNode) {
    this.ctx = ctx;
    const voices = [
      { memory: 0.965, seed: 31, type: "lowpass", q: 0.45 },
      { memory: 0.45, seed: 97, type: "bandpass", q: 0.65 },
    ] as const;
    this.voices = voices.map(({ memory, seed, type, q }) => {
      const source = ctx.createBufferSource();
      source.buffer = oceanBuffer(ctx, memory, seed);
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(sea);
      source.start();
      return { source, filter, gain };
    });
    this.swell = ctx.createOscillator();
    this.depth = ctx.createGain();
    this.depth.gain.value = 0;
    const surf = this.voices[0];
    if (surf) this.swell.connect(this.depth).connect(surf.gain.gain);
    this.swell.start();
    this.score = ctx.createBufferSource();
    this.score.buffer = cachedScore(ctx);
    this.score.loop = true;
    this.scoreGain = ctx.createGain();
    this.scoreGain.gain.value = 0;
    this.scoreFilter = ctx.createBiquadFilter();
    this.scoreFilter.type = "lowpass";
    this.scoreFilter.Q.value = 0.6;
    this.score.connect(this.scoreFilter).connect(this.scoreGain).connect(music);
    this.score.start();
  }
  setState(state: SeaState, alternateScore = false) {
    const p = seaProfile(state);
    const now = this.ctx.currentTime;
    const [surf, wind] = this.voices;
    // Leave space for recorded water and the sustained low strings.
    // Scale the swell modulation with the surf to keep its depth constant.
    surf?.gain.gain.setTargetAtTime(p.surf * 0.5, now, 0.7);
    surf?.filter.frequency.setTargetAtTime(p.cutoff, now, 0.9);
    wind?.gain.gain.setTargetAtTime(p.wind * 0.36, now, 0.8);
    wind?.filter.frequency.setTargetAtTime(p.cutoff * 1.6, now, 1.2);
    this.swell.frequency.setTargetAtTime(p.swell, now, 0.9);
    this.depth.gain.setTargetAtTime(p.surf * 0.19, now, 0.9);
    this.scoreGain.gain.setTargetAtTime(
      alternateScore ? 0 : p.score * 1.5,
      now,
      1.6,
    );
    this.scoreFilter.frequency.setTargetAtTime(
      state === "lost"
        ? 130
        : state === "shore"
          ? 820
          : state === "crossing"
            ? 740
            : state === "breakers"
              ? 590
              : state === "storm"
                ? 470
                : 310,
      now,
      1.6,
    );
  }
  stop() {
    const now = this.ctx.currentTime;
    this.depth.gain.setTargetAtTime(0, now, 0.06);
    this.scoreGain.gain.setTargetAtTime(0, now, 0.08);
    this.score.stop(now + 0.5);
    this.score.addEventListener(
      "ended",
      () => {
        this.score.disconnect();
        this.scoreGain.disconnect();
        this.scoreFilter.disconnect();
        this.swell.disconnect();
        this.depth.disconnect();
      },
      { once: true },
    );
    this.swell.stop(now + 0.5);
    for (const voice of this.voices) {
      voice.gain.gain.setTargetAtTime(0, now, 0.08);
      voice.source.stop(now + 0.5);
      voice.source.addEventListener(
        "ended",
        () => {
          voice.source.disconnect();
          voice.filter.disconnect();
          voice.gain.disconnect();
        },
        { once: true },
      );
    }
  }
}
