import { cueNames, synthesizeCue } from "../../web/audio-foley.ts";

const report = document.querySelector("#report");
if (!report) throw new Error("Missing report");
let good = 0;
const rows: string[] = [];
for (const cue of cueNames) {
  try {
    const audio = new OfflineAudioContext(1, 48_000 * 4, 48_000);
    synthesizeCue(audio, audio.destination, cue);
    const result = await audio.startRendering();
    let peak = 0;
    let energy = 0;
    const samples = result.getChannelData(0);
    for (const sample of samples) {
      peak = Math.max(peak, Math.abs(sample));
      energy += sample * sample;
    }
    const rms = Math.sqrt(energy / samples.length);
    const pass =
      Number.isFinite(peak) && peak > 0.003 && peak < 1 && rms > 0.0001;
    if (pass) good++;
    rows.push(
      `${pass ? "PASS" : "FAIL"} ${cue.padEnd(12)} peak ${peak.toFixed(4)} rms ${rms.toFixed(5)}`,
    );
  } catch (error) {
    rows.push(`FAIL ${cue}: ${String(error)}`);
  }
  report.textContent = rows.join("\n");
}
report.textContent = `${good}/${cueNames.length} cues render with nonzero energy and no clipping\n\n${rows.join("\n")}`;

const { createVoyageMixer, foregroundWindow, setForeground } =
  await import("../../web/audio-mix.ts");
const { Soundscape } = await import("../../web/soundscape.ts");
const passage = [
  { cue: "flip", delay: 1.2, pan: -0.6 },
  { cue: "medallion", delay: 1.4, pan: 0.6 },
  { cue: "brace", delay: 1.7, pan: -0.65 },
  { cue: "maw-attack", delay: 2, pan: 0.7 },
  { cue: "hull-hit", delay: 2.36, pan: -0.65 },
  { cue: "cold", delay: 2.54, pan: -0.65 },
  { cue: "combined-ending", delay: 3.05, pan: 0.05 },
] as const;

async function renderMix(
  effects: number,
  sea: number,
  score: number,
  enabled = true,
) {
  const ctx = new OfflineAudioContext(2, 48_000 * 8, 48_000);
  const mixer = createVoyageMixer(ctx);
  mixer.master.gain.value = enabled ? 0.85 : 0;
  mixer.effects.gain.value = effects;
  mixer.atmosphere.gain.value = sea;
  mixer.music.gain.value = score;
  const soundscape = new Soundscape(ctx, mixer.atmosphere, mixer.music);
  soundscape.setState("crossing");
  const focus = foregroundWindow(passage, effects);
  if (focus) setForeground(mixer, 0, focus);
  for (const { cue, delay, pan } of passage) {
    const spatial = ctx.createStereoPanner();
    spatial.pan.value = pan;
    spatial.connect(mixer.effects);
    synthesizeCue(ctx, spatial, cue, delay);
  }
  return ctx.startRendering();
}

const mixes = [
  ["Default mix", 0.8, 0.6, 0.4, true],
  ["All buses full", 1, 1, 1, true],
  ["Effects only", 1, 0, 0, true],
  ["Sea only", 0, 1, 0, true],
  ["Score only", 0, 0, 1, true],
  ["Master muted", 1, 1, 1, false],
] as const;
const results: string[] = [];
const controls = document.querySelector("#mixes");
let listener: AudioContext | undefined;
let playing: AudioBufferSourceNode | undefined;
for (const [name, effects, sea, score, enabled] of mixes) {
  const buffer = await renderMix(effects, sea, score, enabled);
  let peak = 0;
  let sum = 0;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++)
    for (const sample of buffer.getChannelData(channel)) {
      peak = Math.max(peak, Math.abs(sample));
      sum += sample * sample;
    }
  const rms = Math.sqrt(sum / (buffer.length * buffer.numberOfChannels));
  const pass = enabled
    ? peak > 0.003 && peak < 0.95 && rms > 0.0001
    : peak === 0;
  results.push(
    `${pass ? "PASS" : "FAIL"} ${name}: peak ${peak.toFixed(4)}, RMS ${rms.toFixed(5)}`,
  );
  const button = document.createElement("button");
  button.textContent = `Audition ${name.toLowerCase()}`;
  button.addEventListener("click", () => {
    void audition();
  });
  async function audition() {
    listener ??= new AudioContext();
    await listener.resume();
    playing?.stop();
    const voice = listener.createBufferSource();
    voice.buffer = buffer;
    voice.connect(listener.destination);
    voice.addEventListener(
      "ended",
      () => {
        if (playing === voice) playing = undefined;
      },
      { once: true },
    );
    playing = voice;
    voice.start();
  }
  controls?.append(button);
}
report.textContent +=
  "\n\nStereo passage through the production mixer\n" + results.join("\n");
