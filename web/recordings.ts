import type { Cue } from "./audio-foley.ts";
import { seaProfile, type SeaState } from "./soundscape.ts";

const tracks = {
  deck: new URL("./assets/shipboard.mp3", import.meta.url),
  water: new URL("./assets/swell.mp3", import.meta.url),
  harbour: new URL("./assets/adrift.mp3", import.meta.url),
};
type Track = keyof typeof tracks;
type Take = readonly [offset: number, duration: number, level: number];
const taps: Take[] = [
  [2.124, 0.31, 0.44],
  [3.605, 0.35, 0.37],
  [4.61, 0.39, 0.33],
];
const slides: Take[] = [
  [6.78, 0.57, 1.3],
  [7.72, 0.44, 1.4],
  [9.28, 0.45, 1.3],
];
const wood: Take[] = [
  [10.15, 0.62, 0.47],
  [11.55, 0.44, 0.47],
];
const takes: Partial<Record<Cue, Take[]>> = {
  lift: slides,
  deal: slides,
  flip: slides,
  page: slides,
  medallion: taps,
  drop: taps,
  latch: taps,
  card: taps,
  "hull-hit": wood,
  repair: wood,
  brace: wood,
};
// Keep the recorded swell in step with the wind and synthetic surf.
// Only replace the harbour score once its recording can play.
export function recordingLevels(state: SeaState, titleReady: boolean) {
  return {
    water: 2.8 * seaProfile(state).surf,
    harbour: state === "harbour" && titleReady ? 4 : 0,
  };
}

export class Recordings {
  private readonly clips = new Map<Track, AudioBuffer>();
  private readonly loading = new Set<Track>();
  private readonly loops = new Map<
    Track,
    { source: AudioBufferSourceNode; gain: GainNode }
  >();
  private readonly last = new Map<Cue, number>();
  private ctx: AudioContext;
  constructor(ctx: AudioContext) {
    this.ctx = ctx;
  }
  load(refresh: () => void) {
    for (const name of Object.keys(tracks)) {
      if (name !== "water" && name !== "harbour" && name !== "deck") continue;
      if (this.clips.has(name) || this.loading.has(name)) continue;
      this.loading.add(name);
      void fetch(tracks[name])
        .then((response) => {
          if (!response.ok) throw new Error("Missing audio");
          return response.arrayBuffer();
        })
        .then((bytes) => this.ctx.decodeAudioData(bytes))
        .then((decoded) => {
          this.clips.set(name, decoded);
          refresh();
        })
        .catch(() => {
          /* Procedural voices remain active. */
        })
        .finally(() => this.loading.delete(name));
    }
  }
  mix(state: SeaState, sea: AudioNode, music: AudioNode) {
    const levels = recordingLevels(state, this.clips.has("harbour"));
    this.loop("water", sea, levels.water);
    this.loop("harbour", music, levels.harbour);
    return levels.harbour > 0;
  }
  stop() {
    for (const name of this.loops.keys()) this.fadeOut(name, 0.045);
  }
  private fadeOut(name: Track, duration: number) {
    const loop = this.loops.get(name);
    if (!loop) return;
    loop.gain.gain.setTargetAtTime(0, this.ctx.currentTime, duration);
    loop.source.stop(this.ctx.currentTime + 6 * duration);
    this.loops.delete(name);
  }
  private loop(name: Track, bus: AudioNode, volume: number) {
    const buffer = this.clips.get(name);
    if (!buffer) return;
    let loop = this.loops.get(name);
    if (!volume) return this.fadeOut(name, 0.55);
    if (!loop) {
      const source = this.ctx.createBufferSource(),
        gain = this.ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain).connect(bus);
      source.addEventListener(
        "ended",
        () => {
          source.disconnect();
          gain.disconnect();
        },
        { once: true },
      );
      source.start();
      loop = { source, gain };
      this.loops.set(name, loop);
    }
    loop.gain.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.55);
  }
  play(cue: Cue, bus: AudioNode, start: number) {
    const buffer = this.clips.get("deck"),
      choices = takes[cue];
    if (!buffer || !choices?.length) return;
    const index = ((this.last.get(cue) ?? -1) + 1) % choices.length;
    this.last.set(cue, index);
    const take = choices[index];
    if (!take) return;
    const [offset, length, level] = take;
    const source = this.ctx.createBufferSource(),
      gain = this.ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = 0.965 + Math.random() * 0.07;
    source.connect(gain).connect(bus);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + 0.009);
    gain.gain.setTargetAtTime(0, start + length * 0.73, 0.015);
    source.start(start, offset, length);
    source.addEventListener(
      "ended",
      () => {
        source.disconnect();
        gain.disconnect();
      },
      { once: true },
    );
  }
}
