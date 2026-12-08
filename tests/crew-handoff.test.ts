import assert from "node:assert/strict";
import test from "node:test";
import { start, play } from "@seventh-tide/rules";
import {
  orderStamp,
  crewPlayStatus,
  waitingHumans,
  handoffKey,
} from "../web/game/crew-handoff.ts";
import { projectGame } from "../web/game/model.ts";

await test("a rendered order cannot survive a new decision or change of helm", () => {
  const state = start(318, 23);
  const room = {
    id: "room",
    seat: 1,
    helmSeat: 0,
    courseSeat: 0,
    crewLaunched: true,
    tide: 1,
    phase: "cards" as const,
    revision: 2,
    offerRevision: 0,
    crewRevision: 1,
  };
  const stamp = orderStamp(state, room);
  const signaled = { ...room, crewRevision: 2 };
  assert.equal(
    orderStamp(state, signaled),
    stamp,
    "signals preserve the order",
  );
  for (const patch of [
    { revision: 3 },
    { helmSeat: 1 },
    { courseSeat: 1 },
    { offerRevision: 1 },
    { tide: 2 },
    { phase: "event" as const },
    { id: "rematch" },
  ])
    assert.notEqual(orderStamp(state, { ...room, ...patch }), stamp);
  assert.notEqual(orderStamp(play(state, "locker")), orderStamp(state));
});

await test("only unfinished human seats block the next watch, and covered seats are explicit", () => {
  const state = start(318, 23);
  const v = projectGame({
    state,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });
  const room = {
    ...v,
    online: true,
    humans: 2,
    joinedSeats: [0],
    acted: [0],
    coveredSeats: [],
    assistSeats: [1],
  };
  assert.deepEqual(waitingHumans(room), [v.crew[1]?.name]);
  assert.equal(crewPlayStatus(room, 1), "OPEN SEAT");
  assert.equal(
    crewPlayStatus({ ...room, acted: [0, 1], coveredSeats: [1] }, 1),
    "BOT COVER · PLAYED",
  );
  assert.deepEqual(waitingHumans({ ...room, acted: [0, 1] }), []);
  assert.ok(handoffKey(room));
  assert.equal(handoffKey({ ...room, assistSeats: [] }), "");
});
