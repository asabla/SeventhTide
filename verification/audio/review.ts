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
