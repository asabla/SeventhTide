import test from "node:test";
import assert from "node:assert/strict";
import { defaultRoster } from "@seventh-tide/rules";
import { createRoom } from "../shared/room-engine.ts";
import { Captain } from "../web/peer/captain.ts";
import { isOrder } from "../shared/orders.ts";

await test("the host waits for a connected and ready crew, accepts a command only once and binds its seat", () => {
  const room = createRoom("p-test", 2, defaultRoster, 0);
  const c = new Captain(
    { room, keys: ["host", "private"] },
    () => {},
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
  assert.throws(() => c.run(0, "launch"));
  c.receive(1, link, { id: "a", order: "seat" });
  c.leave(1);
  assert.throws(() => c.run(0, "launch"));
  c.connect(1, link);
  c.receive(1, link, { id: "b", order: "seat" });
  c.run(0, "launch");
  c.receive(1, link, {
    id: "c",
    order: { moveId: "spar", expectedRevision: 0 },
  });
  assert.equal(c.view().revision, 0);
  c.run(0, { moveId: "spar", expectedRevision: 0 });
  c.receive(1, link, {
    id: "c",
    order: { moveId: "spar", expectedRevision: 0 },
  });
  assert.equal(c.view().revision, 1);
  assert.ok(!JSON.stringify(sent).includes("private"));
  assert.ok(!isOrder({ moveId: "spar", expectedRevision: 0, seat: 0 }));
});
