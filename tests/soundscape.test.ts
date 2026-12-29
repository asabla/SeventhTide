import assert from "node:assert/strict";
import test from "node:test";
import { oceanSamples, scoreSamples, seaProfile } from "../web/soundscape.ts";

await test("sea voices have bounded, seamless, distinct stereo samples", () => {
  for (const memory of [0.45, 0.965]) {
    const left = oceanSamples(44100, 31, memory);
    const right = oceanSamples(44100, 174, memory);
    assert.equal(left.length, 44100);
    assert.notDeepEqual(left, right);
    assert.ok(left.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
    assert.ok(
      Math.abs((left[0] ?? 0) - (left.at(-1) ?? 0)) <= 2 * (1 - memory),
    );
    assert.ok(left.some((x) => Math.abs(x) > 0.01));
  }
  assert.ok(seaProfile("storm").wind > seaProfile("open").wind);
  assert.ok(seaProfile("shore").surf < seaProfile("open").surf);
  assert.ok(seaProfile("breakers").surf > seaProfile("storm").surf);
  assert.ok(seaProfile("crossing").swell > seaProfile("breakers").swell);
  assert.ok(seaProfile("crossing").score > seaProfile("breakers").score);
});

await test("the original score has a bounded stereo waveform and a smooth phrase seam", () => {
  const left = scoreSamples(16000, 0);
  const right = scoreSamples(16000, 1);
  assert.equal(left.length, 16000 * 24);
  assert.ok(left.every((x) => Number.isFinite(x) && Math.abs(x) < 0.5));
  assert.ok(left.some((x) => Math.abs(x) > 0.03));
  assert.notDeepEqual(left, right);
  assert.ok(Math.abs((left[0] ?? 0) - (left.at(-1) ?? 0)) < 0.04);
});

await test("confirmed impacts create a bounded foreground, not UI clicks or muted effects", async () => {
  const { foregroundWindow } = await import("../web/audio-mix.ts");
  for (const cue of ["lift", "tag-lift", "tag-return"] as const)
    assert.equal(foregroundWindow([{ cue, delay: 0 }], 1), undefined);
  assert.equal(
    foregroundWindow([{ cue: "hull-hit", delay: 0.3 }], 0),
    undefined,
  );
  const attack = foregroundWindow(
    [
      { cue: "hull-hit", delay: 0.3 },
      { cue: "maw-attack", delay: 0.6 },
    ],
    1,
  );
  assert.ok(attack);
  assert.equal(attack.start, 0.24);
  assert.ok(Math.abs(attack.release - 1.55) < 1e-9);
  assert.ok(attack.sea > 0 && attack.sea < 1);
  assert.ok(attack.score > 0 && attack.score < attack.sea);
  const ending = foregroundWindow([{ cue: "victory", delay: 0.72 }], 0.5);
  assert.ok(ending);
  assert.ok(Math.abs(ending.release - 3.22) < 1e-9);
  assert.ok(ending.sea > attack.sea);
});

await test("the recorded harbour score yields to the voyage and the swell tracks the storm", async () => {
  const { recordingLevels } = await import("../web/recordings.ts");
  assert.equal(recordingLevels("harbour", false).harbour, 0);
  assert.ok(recordingLevels("harbour", true).harbour > 0);
  const sailing = (["open", "storm", "breakers", "crossing"] as const).map(
    (state) => recordingLevels(state, true),
  );
  let previous = recordingLevels("harbour", true).water;
  for (const { water, harbour } of sailing) {
    assert.equal(harbour, 0);
    assert.ok(water > previous);
    previous = water;
  }
  for (const end of ["shore", "lost"] as const) {
    const { water, harbour } = recordingLevels(end, true);
    assert.ok(water > 0 && water < previous);
    assert.equal(harbour, 0);
  }
});

await test("mute and impact gains also work without cancelAndHoldAtTime", async () => {
  const { holdGain } = await import("../web/audio-mix.ts");
  const calls: number[][] = [];
  const param = {
    value: 0.6,
    cancelScheduledValues(time: number) {
      calls.push([time]);
      this.value = 1;
    },
    setValueAtTime(value: number, time: number) {
      calls.push([value, time]);
    },
  };
  holdGain(param, 2);
  assert.deepEqual(calls, [[2], [0.6, 2]]);
  holdGain(
    {
      ...param,
      cancelAndHoldAtTime(time: number) {
        calls.push([time]);
      },
    },
    3,
  );
  assert.deepEqual(calls, [[2], [0.6, 2], [3]]);
});
