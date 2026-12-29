import { indexedDB } from "fake-indexeddb";
Object.defineProperty(globalThis, "indexedDB", { value: indexedDB });
import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultRoster, withFourth } from "@seventh-tide/rules";
import { createRoom } from "../shared/room-engine.ts";
import { Captain } from "../web/peer/captain.ts";
import {
  activate,
  restore,
  pending,
  save,
  stage,
  retire,
  forget,
} from "../web/peer/storage.ts";
import { secret } from "../web/peer/signals.ts";
import { inviteSeat } from "../web/room.ts";

const fail = () => Promise.reject(new Error("quota"));
function crew() {
  const room = {
    ...createRoom("p-" + crypto.randomUUID(), 4, withFourth(defaultRoster), 0),
    crew_launched: true,
    joined_mask: 15,
  };
  const keys = [secret(), secret(), secret(), secret()] as const;
  const log = { room, keys: [...keys] };
  return {
    keys,
    log,
    c: new Captain(log, save, () => {}),
    guest: { id: room.id, token: keys[3] },
  };
}
await test("only the chosen guest can stage a replay and only a matching receipt activates it", async () => {
  const { keys, c, guest } = crew();
  const view = c.view(3);
  const spectator: unknown[] = [];
  c.connect(1, { close: () => assert.fail(), send: (m) => spectator.push(m) });
  let order = "";
  const link = {
    close: () => assert.fail(),
    send(m: unknown) {
      if (
        m &&
        typeof m === "object" &&
        "prepare" in m &&
        typeof m.prepare === "string" &&
        "log" in m
      ) {
        const ticket = m.prepare;
        order = ticket;
        void stage(guest, ticket, m.log, view).then(() =>
          c.receive(3, link, { prepared: ticket }),
        );
      }
    },
  };
  c.connect(3, link);
  await c.transfer(3, async (ticket, token) => {
    assert.equal(token, guest.token);
    assert.equal(ticket, order);
    assert.equal(await restore(guest), undefined);
    assert.equal((await pending(guest))?.ticket, ticket);
  });
  await assert.rejects(c.run(0, { moveId: "spar", expectedRevision: 0 }));
  await assert.rejects(activate({ ...guest, token: keys[2] }, order));
  await assert.rejects(activate(guest, crypto.randomUUID()));
  await activate(guest, order);
  await assert.rejects(activate(guest, order));
  assert.ok(!JSON.stringify(spectator).includes(keys[2]));
  const active = await restore(guest);
  assert.ok(active);
  const next = new Captain(active, save, () => {});
  assert.equal(next.view().seat, 3);
  assert.deepEqual(next.view().invites, keys.slice(0, 3));
  assert.deepEqual(next.view(0).invites, []);
  assert.deepEqual(
    next.view().invites.map((_, i) => inviteSeat(next.view(), i)),
    [0, 1, 2],
  );
  await assert.rejects(next.run(0, { moveId: "spar", expectedRevision: 0 }));
  await next.run(3, { moveId: "spar", expectedRevision: 0 });
  assert.equal(next.view(1).revision, 1);
  await retire(guest.id, order, keys[0]);
  assert.equal(await restore(guest), undefined);
  assert.equal((await pending(guest))?.sender, true);
  await forget(guest);
  assert.equal(await pending(guest), undefined);
});
await test("a failed release leaves one live host and a disconnected sailor cannot receive control", async () => {
  const { c } = crew();
  await assert.rejects(c.transfer(2, fail), /offline/);
  const link = {
    close: () => assert.fail(),
    send(m: unknown) {
      if (m && typeof m === "object" && "prepare" in m)
        void c.receive(2, link, { prepared: m.prepare });
    },
  };
  c.connect(2, link);
  await assert.rejects(c.transfer(2, fail), /quota/);
  await c.run(0, { moveId: "spar", expectedRevision: 0 });
  assert.equal(c.view().revision, 1);
});
