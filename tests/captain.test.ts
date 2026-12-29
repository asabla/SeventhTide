import test from "node:test";
import assert from "node:assert/strict";
import { defaultRoster } from "@seventh-tide/rules";
import { createRoom } from "../shared/room-engine.ts";
import { Captain } from "../web/peer/captain.ts";
import { isOrder } from "../shared/orders.ts";

await test("the host waits for a connected and ready crew, accepts a command only once and binds its seat", async () => {
  const room = createRoom("p-test", 2, defaultRoster, 0);
  const c = new Captain(
    { room, keys: ["host", "private"] },
    () => Promise.resolve(),
    () => {},
  );
  const sent: unknown[] = [];
  const link = {
    send: (v: unknown) => {
      sent.push(v);
    },
    close: () => assert.fail(),
  };
  c.connect(1, link);
  await assert.rejects(c.run(0, "launch"));
  await c.receive(1, link, { id: "a", order: "seat" });
  await c.leave(1);
  await assert.rejects(c.run(0, "launch"));
  c.connect(1, link);
  await c.receive(1, link, { id: "b", order: "seat" });
  await c.run(0, "launch");
  await c.receive(1, link, {
    id: "c",
    order: { moveId: "spar", expectedRevision: 0 },
  });
  assert.equal(c.view().revision, 0);
  await c.run(0, { moveId: "spar", expectedRevision: 0 });
  await c.receive(1, link, {
    id: "c",
    order: { moveId: "spar", expectedRevision: 0 },
  });
  assert.equal(c.view().revision, 1);
  assert.ok(!JSON.stringify(sent).includes("private"));
  assert.ok(!isOrder({ moveId: "spar", expectedRevision: 0, seat: 0 }));
});
await test("race two orders, resume the winner and recover after a failed write", async () => {
  const room = {
    ...createRoom("p-test", 2, defaultRoster, 0),
    joined_mask: 3,
    crew_launched: true,
  };
  let log = { room, keys: ["owner", "friend"] };
  let full = true;
  const captain = new Captain(
    log,
    (next) => {
      if (full) return Promise.reject(new Error("Storage full"));
      log = next;
      return Promise.resolve();
    },
    () => {},
  );
  const move = { expectedRevision: 0, moveId: "spar" };
  await assert.rejects(captain.run(0, move));
  assert.equal(captain.view().revision, 0);
  full = false;
  const race = await Promise.allSettled([
    captain.run(0, move),
    captain.run(0, move),
  ]);
  assert.deepEqual(
    race.map((r) => r.status),
    ["fulfilled", "rejected"],
  );
  const restored = new Captain(
    structuredClone(log),
    () => Promise.resolve(),
    () => {},
  );
  assert.deepEqual(restored.view(1), captain.view(1));
  await assert.rejects(restored.rematch("fresh"));
});
