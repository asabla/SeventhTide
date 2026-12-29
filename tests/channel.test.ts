import assert from "node:assert/strict";
import test from "node:test";
import { protocol, readDescription } from "../web/peer/channel.ts";
await test("direct offers require the current protocol, rules and a bounded description", () => {
  const offer = { version: protocol, type: "offer", sdp: "v=0" };
  assert.deepEqual(readDescription(JSON.stringify(offer)), {
    type: "offer",
    sdp: "v=0",
  });
  for (const bad of [
    { version: "old" },
    { type: "rollback" },
    { sdp: 32 },
    { sdp: "x".repeat(65536) },
  ])
    assert.throws(() => readDescription(JSON.stringify({ ...offer, ...bad })));
});
