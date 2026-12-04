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
