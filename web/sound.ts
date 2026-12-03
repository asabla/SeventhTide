import { synthesizeCue, type Cue } from "./audio-foley.ts";
export type { Cue } from "./audio-foley.ts";

let audio: AudioContext | undefined;
let output: GainNode | undefined;
const preferenceKey = "seventh-tide-audio-v1";
export interface AudioSettings {
  enabled: boolean;
  effects: number;
  atmosphere: number;
}
const defaults: AudioSettings = {
  enabled: false,
  effects: 0.8,
  atmosphere: 0.6,
};
function level(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.min(1, value))
    : fallback;
}
function loadSettings(): AudioSettings {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(preferenceKey) ?? "{}",
    );
    if (!saved || typeof saved !== "object") return { ...defaults };
    return {
      enabled: "enabled" in saved && saved.enabled === true,
      effects: level(
        "effects" in saved ? saved.effects : undefined,
        defaults.effects,
      ),
      atmosphere: level(
        "atmosphere" in saved ? saved.atmosphere : undefined,
        defaults.atmosphere,
      ),
    };
  } catch {
    return { ...defaults };
  }
}
let settings = loadSettings();
let effects: GainNode | undefined;
let atmosphere: GainNode | undefined;
export function audioSettings() {
  return { ...settings };
}
function persist() {
  try {
    localStorage.setItem(preferenceKey, JSON.stringify(settings));
  } catch {
    /* Audio remains available without storage. */
  }
}
function mix() {
  if (!audio || !output || !effects || !atmosphere) return;
  const now = audio.currentTime;
  output.gain.setTargetAtTime(settings.enabled ? 0.85 : 0, now, 0.05);
  effects.gain.setTargetAtTime(settings.effects, now, 0.06);
  atmosphere.gain.setTargetAtTime(settings.atmosphere, now, 0.12);
}
export function setAudioLevel(bus: "effects" | "atmosphere", value: number) {
  settings = { ...settings, [bus]: level(value, settings[bus]) };
  persist();
  mix();
}
function activateAudio() {
  if (!settings.enabled || !window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    output = audio.createGain();
    effects = audio.createGain();
    atmosphere = audio.createGain();
    const limiter = audio.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.ratio.value = 5;
    output.gain.value = 0;
    effects.connect(output);
    atmosphere.connect(output);
    output.connect(limiter).connect(audio.destination);
    mix();
  }
  void audio.resume().then(
    () => {
      mix();
      setPursuitAmbiance(pursuit);
      updateSea();
    },
    () => undefined,
  );
}
if (typeof window !== "undefined") {
  // Resume a saved preference only after a trusted user gesture.
  const unlock = () => {
    if (settings.enabled && audio?.state !== "running") activateAudio();
  };
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void audio?.suspend().catch(() => undefined);
    else if (settings.enabled && audio) activateAudio();
  });
}
// Two seamless filtered-noise voices give the sea a continuous sense of depth.
type SeaState = "harbour" | "open" | "storm" | "shore" | "lost";
let seaState: SeaState = "harbour";
let sea:
  | {
      source: AudioBufferSourceNode;
      gain: GainNode;
      filter: BiquadFilterNode;
      swell: OscillatorNode;
      depth: GainNode;
    }
  | undefined;
export function setSeaAtmosphere(state: SeaState) {
  seaState = state;
  updateSea();
}
function updateSea() {
  if (!audio || !atmosphere) return;
  const ctx = audio;
  if (!settings.enabled) {
    if (sea) {
      const old = sea;
      old.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      old.source.stop(ctx.currentTime + 0.6);
      old.swell.stop(ctx.currentTime + 0.6);
      old.source.addEventListener(
        "ended",
        () => {
          old.source.disconnect();
          old.filter.disconnect();
          old.gain.disconnect();
          old.swell.disconnect();
          old.depth.disconnect();
        },
        { once: true },
      );
      sea = undefined;
    }
    return;
  }
  if (!sea) {
    const buffer = ctx.createBuffer(2, ctx.sampleRate * 12, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const samples = buffer.getChannelData(c);
      let last = 0;
      for (let i = 0; i < samples.length; i++) {
        last = last * 0.965 + (Math.random() * 2 - 1) * 0.035;
        // Crossfade the loop seam by tapering just the last 40 ms.
        const edge = ctx.sampleRate * 0.04;
        const fade = Math.min(1, i / edge, (samples.length - 1 - i) / edge);
        samples[i] = last * fade;
      }
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 0.45;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const swell = ctx.createOscillator();
    swell.frequency.value = 0.19;
    const depth = ctx.createGain();
    depth.gain.value = 0;
    swell.connect(depth).connect(gain.gain);
    source.connect(filter).connect(gain).connect(atmosphere);
    source.start();
    swell.start();
    sea = { source, gain, filter, swell, depth };
  }
  const profiles = {
    harbour: [0.24, 530, 0.12],
    open: [0.48, 980, 0.19],
    storm: [0.66, 1650, 0.27],
    shore: [0.2, 600, 0.12],
    lost: [0.11, 230, 0.08],
  } as const;
  const [volume, cutoff, rate] = profiles[seaState];
  const now = ctx.currentTime;
  sea.gain.gain.setTargetAtTime(volume, now, 0.7);
  sea.filter.frequency.setTargetAtTime(cutoff, now, 0.9);
  sea.swell.frequency.setTargetAtTime(rate, now, 0.9);
  sea.depth.gain.setTargetAtTime(volume * 0.36, now, 0.9);
}
let pursuit: "following" | "closing" | "drawn-off" | undefined;
let ambience: { gain: GainNode; voices: OscillatorNode[] } | undefined;

export function setPursuitAmbiance(stage: typeof pursuit) {
  if (settings.enabled && stage === pursuit && ambience) return;
  pursuit = stage;
  if (!audio || !atmosphere) return;
  const now = audio.currentTime;
  if (!settings.enabled || (stage !== "following" && stage !== "closing")) {
    if (ambience) {
      const { gain, voices } = ambience;
      gain.gain.setTargetAtTime(0, now, 0.1);
      voices[0]?.addEventListener("ended", () => gain.disconnect(), {
        once: true,
      });
      for (const voice of voices) voice.stop(now + 0.5);
      ambience = undefined;
    }
    return;
  }
  if (!ambience) {
    const ctx = audio;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(atmosphere);
    const voices = [0, 1].map(() => ctx.createOscillator());
    for (const voice of voices) {
      voice.type = "sine";
      voice.connect(gain);
      voice.start();
    }
    ambience = { gain, voices };
  }
  const pitches = stage === "closing" ? [54, 57] : [49, 49.7];
  ambience.voices.forEach((voice, i) =>
    voice.frequency.setTargetAtTime(pitches[i] ?? 49, now, 0.45),
  );
  ambience.gain.gain.setTargetAtTime(
    stage === "closing" ? 0.033 : 0.014,
    now,
    0.35,
  );
}

export function toggleAudio(preview: Cue = "brace") {
  if (!window.AudioContext) return false;
  settings = { ...settings, enabled: !settings.enabled };
  persist();
  mix();
  if (settings.enabled) {
    activateAudio();
    void audio?.resume().then(
      () => playCue(preview),
      () => undefined,
    );
  } else {
    setPursuitAmbiance(pursuit);
    updateSea();
  }
  return settings.enabled;
}
export function soundToggle(
  button: HTMLElement,
  indicator: HTMLElement,
  preview: () => Cue,
) {
  if (!window.AudioContext) {
    button.hidden = true;
    return;
  }
  button.setAttribute("aria-pressed", String(settings.enabled));
  indicator.textContent = settings.enabled ? "on" : "off";
  button.addEventListener("click", () => {
    const on = toggleAudio(preview());
    button.setAttribute("aria-pressed", String(on));
    indicator.textContent = on ? "on" : "off";
  });
}

export function playCue(cue: Cue, delay = 0) {
  if (
    !settings.enabled ||
    !audio ||
    !effects ||
    audio.state !== "running" ||
    document.hidden
  )
    return;
  synthesizeCue(audio, effects, cue, delay);
}
