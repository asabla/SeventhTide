import { Recordings } from "./recordings.ts";
import type { CreatureId } from "@seventh-tide/rules";
import { synthesizeCue, type Cue } from "./audio-foley.ts";
import {
  createVoyageMixer,
  foregroundWindow,
  holdGain,
  setForeground,
  type TimedCue,
} from "./audio-mix.ts";
import { Soundscape, type SeaState } from "./soundscape.ts";
export type { Cue } from "./audio-foley.ts";

let recordings: Recordings | undefined;
let audio: AudioContext | undefined;
let output: GainNode | undefined;
const preferenceKey = "seventh-tide-audio-v1";
export interface AudioSettings {
  enabled: boolean;
  effects: number;
  atmosphere: number;
  music: number;
}
const defaults: AudioSettings = {
  enabled: false,
  effects: 0.8,
  atmosphere: 0.6,
  music: 0.4,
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
      music: level("music" in saved ? saved.music : undefined, defaults.music),
    };
  } catch {
    return { ...defaults };
  }
}
let settings = loadSettings();
let effects: GainNode | undefined;
let atmosphere: GainNode | undefined;
let music: GainNode | undefined;
let mixer: ReturnType<typeof createVoyageMixer> | undefined;
let foregroundRelease = 0;
const pending = new Set<StereoPannerNode>();
const lastCue = new Map<Cue, number>();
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
  if (!audio || !output || !effects || !atmosphere || !music) return;
  const now = audio.currentTime;
  output.gain.setTargetAtTime(settings.enabled ? 0.85 : 0, now, 0.05);
  effects.gain.setTargetAtTime(settings.effects, now, 0.06);
  atmosphere.gain.setTargetAtTime(settings.atmosphere, now, 0.12);
  music.gain.setTargetAtTime(settings.music, now, 0.12);
}
export function setAudioLevel(
  bus: "effects" | "atmosphere" | "music",
  value: number,
) {
  settings = { ...settings, [bus]: level(value, settings[bus]) };
  persist();
  mix();
  if (bus === "effects" && settings.effects === 0) discardCues();
}
export function resetAudioLevels() {
  settings = { ...defaults, enabled: settings.enabled };
  persist();
  mix();
}
function releaseForeground() {
  if (!audio || !mixer) return;
  const now = audio.currentTime;
  foregroundRelease = now;
  for (const { gain } of [mixer.seaFocus, mixer.scoreFocus]) {
    holdGain(gain, now);
    gain.setTargetAtTime(1, now, 0.08);
  }
}
function discardCues() {
  releaseForeground();
  for (const voice of pending) voice.disconnect();
  pending.clear();
  lastCue.clear();
}
function activateAudio() {
  if (!settings.enabled || !window.AudioContext || document.hidden) return;
  if (!audio) {
    audio = new AudioContext();
    recordings = new Recordings(audio);
    mixer = createVoyageMixer(audio);
    ({ master: output, effects, atmosphere, music } = mixer);
    mix();
  }
  recordings?.load(updateSea);
  void audio.resume().then(
    () => {
      mix();
      setPursuitAmbiance(pursuit, pursuitCreature);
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
  // Touch and pen receive user activation on release. Capture it before
  // the table commits the play and asks for its first cue.
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "mouse") unlock();
    },
    { passive: true },
  );
  window.addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerType !== "mouse") unlock();
    },
    { passive: true, capture: true },
  );
  window.addEventListener("keydown", unlock);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      discardCues();
      void audio?.suspend().catch(() => undefined);
    } else if (settings.enabled && audio) activateAudio();
  });
}
let seaState: SeaState = "harbour";
let sea: Soundscape | undefined;
export function setSeaAtmosphere(state: SeaState) {
  if (state === seaState) return;
  seaState = state;
  updateSea();
}
function updateSea() {
  if (!audio || !atmosphere || !music) return;
  if (!settings.enabled) {
    sea?.stop();
    recordings?.stop();
    sea = undefined;
    return;
  }
  sea ??= new Soundscape(audio, atmosphere, music);
  sea.setState(seaState, recordings?.mix(seaState, atmosphere, music));
}
let pursuit: "following" | "closing" | "drawn-off" | undefined;
let pursuitCreature: CreatureId | undefined;
let ambience: { gain: GainNode; voices: OscillatorNode[] } | undefined;

export function setPursuitAmbiance(
  stage: typeof pursuit,
  creature?: CreatureId,
) {
  if (
    settings.enabled &&
    stage === pursuit &&
    creature === pursuitCreature &&
    ambience
  )
    return;
  pursuit = stage;
  pursuitCreature = creature;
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
  const pitches =
    creature === "maw"
      ? stage === "closing"
        ? [39, 42]
        : [38, 38.7]
      : creature === "mimic"
        ? stage === "closing"
          ? [82, 85]
          : [79, 79.7]
        : creature === "choir"
          ? stage === "closing"
            ? [55, 82]
            : [49, 73.5]
          : stage === "closing"
            ? [54, 57]
            : [49, 49.7];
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
    discardCues();
    setPursuitAmbiance(pursuit, pursuitCreature);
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

export function playCue(cue: Cue, delay = 0, pan = 0) {
  if (
    !settings.enabled ||
    settings.effects === 0 ||
    !audio ||
    !effects ||
    audio.state !== "running" ||
    document.hidden
  )
    return;
  const startsAt = audio.currentTime + Math.max(0, delay);
  const debounce = cue === "buoy-chain" || cue === "buoy-echo" ? 1.5 : 0.045;
  const previous = lastCue.get(cue) ?? -Infinity;
  if (Math.abs(startsAt - previous) < debounce) return;
  lastCue.set(cue, Math.max(startsAt, previous));
  // Fast repeated gestures must not create an unbounded number of live voices.
  if (pending.size >= 32) {
    const oldest = pending.values().next().value;
    if (oldest && pending.delete(oldest)) oldest.disconnect();
  }
  const spatial = audio.createStereoPanner();
  spatial.pan.value = Math.max(-1, Math.min(1, pan));
  spatial.connect(effects);
  pending.add(spatial);
  synthesizeCue(audio, spatial, cue, delay);
  recordings?.play(cue, spatial, startsAt);
  // Muting or hiding the tab disconnects the scheduled sounds immediately.
  window.setTimeout(
    () => {
      if (pending.delete(spatial)) spatial.disconnect();
    },
    (delay + 4) * 1000,
  );
}

/** Confirmed voyage cues share the resource-animation clock. UI clicks never duck the bed. */
export function playVoyageCues(cues: readonly TimedCue[]) {
  if (
    !settings.enabled ||
    settings.effects === 0 ||
    !audio ||
    !mixer ||
    audio.state !== "running" ||
    document.hidden
  )
    return;
  const focus = foregroundWindow(cues, settings.effects);
  if (focus)
    foregroundRelease = setForeground(
      mixer,
      audio.currentTime,
      focus,
      foregroundRelease,
    );
  for (const { cue, delay, pan } of cues) playCue(cue, delay, pan);
}
