import test from "node:test";
import assert from "node:assert/strict";
import { secret, envelope } from "../web/peer/signals.ts";
await test("the discovery service receives opaque, seat-bound offers", async () => {
  const token = secret();
  assert.match(token, /^[\w-]{43}$/);
  const a = await envelope("room", token),
    b = await envelope("room", secret()),
    other = await envelope("other", token);
  assert.notEqual(a.topic, b.topic);
  const data = await a.seal("private candidate");
  assert.ok(!data.includes("private candidate") && !a.topic.includes(token));
  assert.notEqual(data, await a.seal("private candidate"));
  assert.equal(await a.open(data), "private candidate");
  await assert.rejects(b.open(data));
  await assert.rejects(other.open(data));
  await assert.rejects(a.open(".".repeat(90000)));
});
