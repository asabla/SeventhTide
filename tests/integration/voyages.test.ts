import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import test, { type TestContext } from "node:test";
import { Pool } from "pg";
import { isSnapshot } from "../../web/room.ts";
import { projectGame } from "../../web/game/model.ts";
import {
  start,
  play,
  moves,
  rulesVersion,
  currentEvent,
  encounterNarrative,
  previewRoutes,
  previewActions,
  watchForecast,
  previewWatchActions,
  actionAvailability,
  encounterRequirements,
  isCrewRoster,
  crewMember,
  challengeSeed,
  handPreview,
  type Voyage,
} from "@seventh-tide/rules";
import { courseSeat, playWithBots, seatMoves } from "@seventh-tide/rules/crew";
import { profiles, sail } from "../../verification/voyage/sail.ts";
import {
  currentTerminalReplays,
  currentCharterReplays,
} from "../fixtures/outcomes-v34.ts";
import { unmarked } from "../fixtures/landfall-pursuit.ts";
import { undertowHistory, undertowSeed } from "../fixtures/undertow.ts";

import {
  pursuitSeed,
  pursuitOpening,
  pursuitExposed,
} from "../fixtures/sea-pursuit.ts";

const databaseUrl = process.env.TEST_DATABASE_URL;
if (!databaseUrl)
  throw new Error("Set TEST_DATABASE_URL to a test PostgreSQL database.");

await test("a returning guest can see the marked landing routes and only the host can commit one", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 2 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  const history =
    "canvas swim-0 float-0 lash-1 lash-2 hull swim-1 float-1 feed-0-1 lash-2 dive swim-2 float-2 feed-1-2 lash-0 hull swim-0 float-0 feed-2-0 lash-1 dive swim-1 float-1 feed-0-1 lash-2 dive swim-2 line-2 feed-1-2 lash-0 dive swim-0 float-0 feed-2-0 lash-1".split(
      " ",
    );
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  await pool.query(
    "UPDATE voyages SET seed=$1, moves=$2, rules_version=3 WHERE id=$3",
    [4203543429, history, room.id],
  );
  const url = base + "/" + room.id;
  const view = await readSnapshot(
    await fetch(url, { headers: { Authorization: "Bearer " + guest } }),
  );
  assert.equal(view.channelMarked, true);
  assert.deepEqual(view.choices, []);
  assert.ok(isRecord(view.event) && Array.isArray(view.event.landingRoutes));
  assert.deepEqual(
    view.event.landingRoutes,
    moves(history.reduce(play, start(4203543429, 3))).map(
      ({ name, detail }) => ({
        name,
        detail,
      }),
    ),
  );
  const land = (token: string) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({
        expectedRevision: history.length,
        moveId: "channel",
      }),
    });
  assert.equal((await land(guest)).status, 422);
  assert.equal((await readSnapshot(await land(room.token))).phase, "won");
});

await test("pursuit and the bell diversion agree across all crew seats", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3 }),
    }),
  );
  const host = room.token;
  assert.ok(typeof host === "string" && Array.isArray(room.invites));
  const [ivo, nell] = room.invites as unknown[];
  assert.ok(typeof ivo === "string" && typeof nell === "string");
  const history = [...pursuitOpening, pursuitExposed, "swim-1 feed-1-2"]
    .join(" ")
    .split(" ");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  await pool.query(
    "UPDATE voyages SET seed=$1, moves=$2, rules_version=$3 WHERE id=$4",
    [pursuitSeed, history, 22, room.id],
  );
  const url = base + "/" + room.id;
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const act = (token: string, revision: number, moveId: string) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expectedRevision: revision, moveId }),
    });
  const before = await read(nell);
  for (const token of [host, ivo, nell]) {
    const view = await read(token);
    assert.equal(view.seaPursuit, "closing");
    assert.equal(
      view.choices.some(({ id }) => id === "bell-2"),
      token === nell,
    );
  }
  assert.equal((await act(host, before.revision, "bell-2")).status, 422);
  const diverted = await readSnapshot(
    await act(nell, before.revision, "bell-2"),
  );
  assert.equal(diverted.seaPursuit, "drawn-off");
  assert.equal(diverted.guard, before.guard);
  for (const token of [host, ivo, nell]) {
    const view = await read(token);
    assert.equal(view.seaPursuit, "drawn-off");
    assert.deepEqual(view.plays, diverted.plays);
  }
  const ready = await readSnapshot(
    await act(host, diverted.revision, "lash-0"),
  );
  const next = await readSnapshot(await act(host, ready.revision, "hull"));
  assert.equal(next.seaPursuit, undefined);
  const expected = [...history, "bell-2", "lash-0", "hull"].reduce(
    play,
    start(pursuitSeed, 22),
  );
  assert.deepEqual(next.tideResult, expected.tideResult);
  assert.deepEqual(next.crew, expected.crew);
  for (const token of [ivo, nell]) {
    const view = await read(token);
    assert.equal(view.seaPursuit, undefined);
    assert.deepEqual(view.tideResult, next.tideResult);
  }
});

await test("the Second Wake route is public after the bell and only the host can commit it", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 2 }),
    }),
  );
  const host = room.token;
  assert.ok(typeof host === "string" && Array.isArray(room.invites));
  const guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  const url = base + "/" + room.id;
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  await pool.query(
    "UPDATE voyages SET seed=456, moves=$1, rules_version=23 WHERE id=$2",
    [["locker", "swim-1"], room.id],
  );
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const act = (token: string, expectedRevision: number, moveId: string) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ expectedRevision, moveId }),
    });
  assert.equal((await read(guest)).wake, "following");
  assert.equal(
    (await readSnapshot(await act(host, 2, "bell-0"))).wake,
    "drawn-off",
  );
  const event = await readSnapshot(await act(guest, 3, "float-1"));
  assert.equal(event.phase, "event");
  assert.deepEqual(event.choices, []);
  assert.ok(isRecord(event.event) && Array.isArray(event.event.routes));
  assert.ok(
    event.event.routes.some(
      (route: unknown) =>
        isRecord(route) &&
        route.id === "decoy" &&
        route.name === "Haul in on the echo",
    ),
  );
  assert.equal((await act(guest, event.revision, "decoy")).status, 422);
  const next = await readSnapshot(await act(host, event.revision, "decoy"));
  assert.equal(next.phase, "board");
  assert.equal(next.wake, undefined);
  assert.ok(isRecord(next.tideResult));
  assert.deepEqual(next.tideResult.route, { kind: "decoy" });
  assert.deepEqual((await read(guest)).tideResult, next.tideResult);
});

await test("the crew hears the same buoy cadence and the host settles the chain route", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 2 }),
    }),
  );
  const host = room.token;
  assert.ok(typeof host === "string" && Array.isArray(room.invites));
  const guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  const url = base + "/" + room.id;
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  const history = ["locker", "swim-1", "mitts-0", "float-1", "lash-2"];
  await pool.query(
    "UPDATE voyages SET seed=256, moves=$1, rules_version=23 WHERE id=$2",
    [history, room.id],
  );
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const views = await Promise.all([read(host), read(guest)]);
  for (const view of views) {
    assert.equal(view.phase, "event");
    assert.equal(view.buoy, "chain");
    assert.ok(isRecord(view.event) && Array.isArray(view.event.routes));
    assert.ok(
      view.event.routes.some(
        (route: unknown) =>
          isRecord(route) &&
          route.id === "chain" &&
          route.name === "Follow the chain" &&
          isRecord(route.forecast) &&
          route.forecast.ration === 2,
      ),
    );
  }
  assert.deepEqual(views[1].choices, []);
  const follow = (token: string) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({
        expectedRevision: history.length,
        moveId: "chain",
      }),
    });
  assert.equal((await follow(guest)).status, 422);
  const next = await readSnapshot(await follow(host));
  assert.equal(next.phase, "board");
  assert.equal(next.buoy, undefined);
  assert.ok(isRecord(next.tideResult));
  assert.deepEqual(next.tideResult.route, { kind: "chain", cold: 1 });
  assert.equal(next.tideResult.ration, 2);
  assert.deepEqual((await read(guest)).tideResult, next.tideResult);
});

await test("guests can recommend, change, and withdraw routes until the host settles the tide", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const host = room.token;
  const ivo: unknown = room.invites[0];
  const nell: unknown = room.invites[1];
  assert.ok(typeof ivo === "string" && typeof nell === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  const url = base + "/" + room.id;
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const request = (
    token: string,
    endpoint: string,
    method: string,
    body: object,
  ) =>
    fetch(url + "/" + endpoint, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  const recommend = (
    token: string,
    expectedRevision: number,
    routeId: string | null,
  ) =>
    request(token, "route-recommendation", "PUT", {
      expectedRevision,
      routeId,
    });
  const commit = (token: string, expectedRevision: number, moveId: string) =>
    request(token, "moves", "POST", { expectedRevision, moveId });

  assert.deepEqual(room.routeRecommendations, [null, null, null]);
  assert.equal((await recommend(ivo, 0, "hull")).status, 409);
  assert.equal((await recommend("", 0, "hull")).status, 401);
  const history = ["locker", "swim-1", "mitts-0", "float-1", "lash-2"];
  await pool.query(
    "UPDATE voyages SET seed=256, moves=$1, rules_version=23 WHERE id=$2",
    [history, room.id],
  );
  const revision = history.length;
  assert.equal((await recommend(host, revision, "chain")).status, 403);
  assert.equal((await recommend(nell, revision - 1, "hull")).status, 409);
  assert.equal((await recommend(ivo, revision, "decoy")).status, 422);
  const simultaneous = await Promise.all([
    recommend(ivo, revision, "chain"),
    recommend(nell, revision, "hull"),
  ]);
  for (const response of simultaneous) {
    assert.equal(response.status, 200);
    assert.equal((await readSnapshot(response)).revision, revision);
  }
  const shared = await read(host);
  assert.equal(shared.crewRevision, 2);
  assert.deepEqual(shared.routeRecommendations, [null, "chain", "hull"]);
  assert.deepEqual(
    (await read(nell)).routeRecommendations,
    shared.routeRecommendations,
  );
  const repeat = await readSnapshot(await recommend(ivo, revision, "chain"));
  assert.equal(repeat.crewRevision, shared.crewRevision);
  const changed = await readSnapshot(await recommend(ivo, revision, "hull"));
  assert.deepEqual(changed.routeRecommendations, [null, "hull", "hull"]);
  const cleared = await readSnapshot(await recommend(nell, revision, null));
  assert.deepEqual(cleared.routeRecommendations, [null, "hull", null]);
  assert.equal((await commit(ivo, revision, "hull")).status, 422);
  const [resolution, late] = await Promise.all([
    commit(host, revision, "chain"),
    recommend(nell, revision, "hull"),
  ]);
  assert.equal(resolution.status, 200);
  assert.ok(late.status === 200 || late.status === 409);
  const next = await readSnapshot(resolution);
  assert.equal(next.phase, "board");
  assert.equal(next.revision, revision + 1);
  assert.deepEqual((await read(ivo)).routeRecommendations, [null, null, null]);
  assert.ok(isRecord(next.tideResult));
  assert.deepEqual(next.tideResult.route, { kind: "chain", cold: 1 });
  const nextTide = [
    [host, "swim-0"],
    [host, "float-0"],
    [ivo, "lash-1"],
    [nell, "lash-2"],
  ] as const;
  for (const [offset, [actor, moveId]] of nextTide.entries())
    assert.equal(
      (await commit(actor, next.revision + offset, moveId)).status,
      200,
    );
  const nextDecision = await read(host);
  assert.equal(nextDecision.phase, "event");
  assert.ok(nextDecision.choices.length);
  assert.equal((await recommend(ivo, revision, "hull")).status, 409);
  assert.deepEqual((await read(host)).routeRecommendations, [null, null, null]);
});

await test("friends see the tools set by each seat and the host commits the unlocked route", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 2 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const host = room.token;
  const guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  await pool.query(
    "UPDATE voyages SET seed=96, moves=$1, rules_version=23 WHERE id=$2",
    [["spar", "swim-0"], room.id],
  );
  const url = base + "/" + room.id;
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const move = (token: string, expectedRevision: number, moveId: string) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expectedRevision, moveId }),
    });
  assert.deepEqual((await read(host)).underRaft, { line: false, hook: false });
  const hook = await readSnapshot(await move(guest, 2, "hook-1"));
  assert.deepEqual(hook.underRaft, { line: false, hook: true });
  assert.deepEqual((await read(host)).underRaft, hook.underRaft);

  const ready = await readSnapshot(await move(host, hook.revision, "line-0"));
  assert.equal(ready.phase, "event");
  assert.deepEqual(ready.underRaft, { line: true, hook: true });
  const friend = await read(guest);
  assert.deepEqual(friend.choices, []);
  assert.deepEqual(friend.event, ready.event);
  assert.ok(isRecord(friend.event) && Array.isArray(friend.event.routes));
  const firstRoute: unknown = friend.event.routes[0];
  assert.ok(isRecord(firstRoute));
  assert.equal(firstRoute.id, "pry");
  assert.equal((await move(guest, friend.revision, "pry")).status, 422);

  const after = await readSnapshot(await move(host, ready.revision, "pry"));
  assert.equal(after.phase, "board");
  assert.equal(after.hull, ready.hull);
  assert.equal(after.underRaft, undefined);
  assert.ok(isRecord(after.tideResult));
  assert.deepEqual(after.tideResult.route, { kind: "pry" });
});

await test("the locker reveal is public and a guest swap can only settle once", async (t) => {
  const { address } = await launch(t);
  const base = address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 2 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const host = room.token;
  const guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  const history =
    "spar swim-0 float-0 line-1 lash-2 hull swim-0 feed-0-0 lash-1 line-2 hull swim-1 feed-0-1 anchor-1 patch-2".split(
      " ",
    );
  await pool.query(
    "UPDATE voyages SET seed=0, moves=$1, rules_version=22 WHERE id=$2",
    [history, room.id],
  );
  const url = base + "/" + room.id;
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const send = (token: string, route: string, method: string, body: object) =>
    fetch(url + "/" + route, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

  const decision = await read(host);
  const friend = await read(guest);
  assert.ok(isRecord(friend.lockerFind));
  assert.equal(friend.lockerFind.id, "line");
  assert.deepEqual(friend.lockerFind, decision.lockerFind);
  assert.equal(
    (
      await send(guest, "route-recommendation", "PUT", {
        expectedRevision: decision.revision,
        routeId: "haul-locker",
      })
    ).status,
    200,
  );
  const waiting = await readSnapshot(
    await send(host, "moves", "POST", {
      expectedRevision: decision.revision,
      moveId: "haul-locker",
    }),
  );
  assert.equal(waiting.phase, "recover");
  assert.deepEqual(waiting.choices, []);
  assert.deepEqual(waiting.routeRecommendations, [null, null, null]);
  assert.ok(Array.isArray(waiting.hands));
  assert.deepEqual(waiting.hands[1], []);
  assert.deepEqual(waiting.assistSeats, [1]);
  const choosing = await read(guest);
  assert.deepEqual(
    choosing.choices.map(({ id }) => id),
    ["stow-kettle", "stow-patch", "keep-hand"],
  );
  assert.equal(
    (
      await send(host, "moves", "POST", {
        expectedRevision: waiting.revision,
        moveId: "stow-patch",
      })
    ).status,
    422,
  );

  const responses = await Promise.all([
    send(guest, "moves", "POST", {
      expectedRevision: waiting.revision,
      moveId: "stow-patch",
    }),
    send(host, "moves", "POST", {
      expectedRevision: waiting.revision,
      assistSailor: 1,
    }),
  ]);
  assert.deepEqual(
    responses.map(({ status }) => status).toSorted((a, b) => a - b),
    [200, 409],
  );
  const after = await read(guest);
  assert.equal(after.revision, waiting.revision + 1);
  assert.equal(after.tide, 4);
  assert.equal(after.phase, "board");
  assert.equal(after.lockerFind, undefined);
  assert.ok(Array.isArray(after.hands) && Array.isArray(after.hands[1]));
  const cards: unknown[] = after.hands[1];
  assert.deepEqual(
    cards.map((card) => {
      assert.ok(isRecord(card));
      return card.id;
    }),
    ["kettle", "line"],
  );
  assert.ok(isRecord(after.tideResult));
  assert.deepEqual(after.tideResult.route, {
    kind: "haul-locker",
    cold: 1,
    find: "Sounding line",
    stowed: true,
  });
});

await test("a friend can ring the bell and recommend the echo crossing to the host", async (t) => {
  const { address } = await launch(t);
  const base = address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 2 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const host = room.token;
  const guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  await pool.query(
    "UPDATE voyages SET seed=$1, moves=$2, rules_version=17 WHERE id=$3",
    [
      unmarked.seed,
      [...unmarked.history, ...unmarked.plays.slice(0, 2)],
      room.id,
    ],
  );
  const url = base + "/" + room.id;
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const send = (
    token: string,
    resource: string,
    method: string,
    body: object,
  ) =>
    fetch(url + "/" + resource, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

  const cards = await read(guest);
  assert.equal(cards.reefPursuit, "following");
  const rung = await readSnapshot(
    await send(guest, "moves", "POST", {
      expectedRevision: cards.revision,
      moveId: "bell-1",
    }),
  );
  assert.equal(rung.phase, "event");
  assert.equal(rung.reefPursuit, "drawn-off");
  assert.equal(rung.guard, 0);
  assert.deepEqual(rung.choices, []);
  const decision = await read(host);
  assert.deepEqual(rung.event, decision.event);
  assert.ok(isRecord(decision.event) && Array.isArray(decision.event.routes));
  const forecastRoute: unknown = decision.event.routes[0];
  assert.ok(isRecord(forecastRoute));
  assert.deepEqual(forecastRoute.forecast, {
    hull: 4,
    cold: [4, 2, 2],
    ration: 1,
    outcome: "won",
  });
  assert.deepEqual(
    decision.choices.map(({ id }) => id),
    ["echo-crossing", "hull", "dive"],
  );
  assert.equal(
    (
      await send(guest, "route-recommendation", "PUT", {
        expectedRevision: decision.revision,
        routeId: "echo-crossing",
      })
    ).status,
    200,
  );
  assert.deepEqual((await read(host)).routeRecommendations, [
    null,
    "echo-crossing",
    null,
  ]);
  assert.equal(
    (
      await send(guest, "moves", "POST", {
        expectedRevision: decision.revision,
        moveId: "echo-crossing",
      })
    ).status,
    422,
  );
  const ashore = await readSnapshot(
    await send(host, "moves", "POST", {
      expectedRevision: decision.revision,
      moveId: "echo-crossing",
    }),
  );
  assert.equal(ashore.phase, "won");
  assert.ok(isRecord(ashore.tideResult));
  assert.deepEqual(ashore.tideResult.route, { kind: "echo-crossing", lost: 1 });
  const friend = await read(guest);
  assert.deepEqual(friend.tideResult, ashore.tideResult);
  assert.deepEqual(friend.routeRecommendations, [null, null, null]);
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

interface Snapshot extends Record<string, unknown> {
  id: string;
  revision: number;
  choices: { id: string }[];
}

async function readSnapshot(response: Response): Promise<Snapshot> {
  const value: unknown = await response.json();
  assertSnapshot(value);
  return value;
}

function assertSnapshot(value: unknown): asserts value is Snapshot {
  assert.ok(isRecord(value));
  assert.ok(typeof value.id === "string");
  assert.ok(
    typeof value.revision === "number" && Number.isInteger(value.revision),
  );
  assert.ok(
    Array.isArray(value.choices) &&
      value.choices.every(
        (choice: unknown) => isRecord(choice) && typeof choice.id === "string",
      ),
  );
}

async function launch(t: TestContext) {
  const child = spawn(process.execPath, ["server/start.ts"], {
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      PORT: "0",
      HOST: "127.0.0.1",
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const exited = once(child, "exit");
  async function stop() {
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await exited;
  }
  t.after(stop);
  const lines = createInterface({ input: child.stdout });
  // Fastify logs its bound port after database migration and HTTP startup.
  for await (const line of lines) {
    const log: unknown = JSON.parse(line);
    if (!isRecord(log) || typeof log.msg !== "string") continue;
    const address = log.msg.match(/^Server listening at (http:\/\/\S+)$/)?.[1];
    if (address) {
      child.stdout.resume();
      return { address, stop };
    }
  }
  throw new Error("Server exited before it accepted connections.");
}

await test("crew signatures belong to their seats and a guest lull is public through replay", async (t) => {
  const { address } = await launch(t);
  const base = address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3 }),
    }),
  );
  const host = room.token;
  assert.ok(typeof host === "string" && Array.isArray(room.invites));
  const ivo: unknown = room.invites[0];
  const nell: unknown = room.invites[1];
  assert.ok(typeof ivo === "string" && typeof nell === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  const history = ["locker", "swim-0"];
  await pool.query(
    "UPDATE voyages SET seed=256, moves=$1, rules_version=19 WHERE id=$2",
    [history, room.id],
  );
  const url = base + "/" + room.id;
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const act = (token: string, expectedRevision: number, moveId: string) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expectedRevision, moveId }),
    });
  const startRevision = history.length;
  assert.equal((await act(host, startRevision, "lull-2")).status, 422);
  for (const [seat, token, id] of [
    [0, host, "rig-0"],
    [1, ivo, "seam-1"],
    [2, nell, "lull-2"],
  ] as const) {
    const before = await read(token);
    assert.ok(before.choices.some((choice) => choice.id === id));
    const response = await act(token, before.revision, id);
    assert.equal(response.status, 200);
    const after = await readSnapshot(response);
    assert.deepEqual(
      after.signaturesUsed,
      Array.from({ length: seat + 1 }, (_, i) => i),
    );
    assert.deepEqual(after.hands, before.hands);
  }
  const decision = await read(host);
  assert.deepEqual(decision.signaturesUsed, [0, 1, 2]);
  assert.equal(decision.phase, "event");
  assert.deepEqual((await read(nell)).event, decision.event);
  const projected = [...history, "rig-0", "seam-1", "lull-2", "chain"].reduce(
    play,
    start(256, 19),
  );
  const after = await readSnapshot(await act(host, decision.revision, "chain"));
  assert.equal(after.phase, "board");
  assert.deepEqual(after.tideResult, projected.tideResult);
  assert.equal(projected.tideResult?.exposure[0], 1);
  assert.deepEqual((await read(nell)).signaturesUsed, [0, 1, 2]);
});

await test("only the guest swimmer sees which gear can be cut and a bot can cover the choice once", async (t) => {
  const { address } = await launch(t);
  const base = address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 2 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const host = room.token;
  const guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  await pool.query(
    "UPDATE voyages SET seed=$1, moves=$2, rules_version=18 WHERE id=$3",
    [undertowSeed, undertowHistory, room.id],
  );
  const url = base + "/" + room.id;
  const read = (token: string) =>
    fetch(url, {
      headers: { Authorization: "Bearer " + token },
    }).then(readSnapshot);
  const act = (
    token: string,
    revision: number,
    payload: { moveId: string } | { assistSailor: number },
  ) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expectedRevision: revision, ...payload }),
    });
  const route = await read(guest);
  assert.equal(route.phase, "event");
  assert.deepEqual(route.choices, []);
  assert.deepEqual(route.event, (await read(host)).event);
  assert.equal(
    (await act(guest, route.revision, { moveId: "cut-gear" })).status,
    422,
  );
  const waiting = await readSnapshot(
    await act(host, route.revision, { moveId: "cut-gear" }),
  );
  assert.equal(waiting.phase, "recover");
  assert.deepEqual(waiting.choices, []);
  assert.deepEqual(waiting.assistSeats, [1]);
  assert.ok(Array.isArray(waiting.hands));
  assert.deepEqual(waiting.hands[1], []);
  const choosing = await read(guest);
  assert.deepEqual(
    choosing.choices.map(({ id }) => id),
    ["sever-bell", "sever-hook"],
  );
  assert.equal(
    (await act(host, choosing.revision, { moveId: "sever-bell" })).status,
    422,
  );
  const attempts = await Promise.all([
    act(guest, choosing.revision, { moveId: "sever-hook" }),
    act(host, choosing.revision, { assistSailor: 1 }),
  ]);
  assert.deepEqual(
    attempts.map(({ status }) => status).toSorted((a, b) => a - b),
    [200, 409],
  );
  const latest = await read(guest);
  assert.equal(latest.phase, "board");
  assert.equal(latest.revision, choosing.revision + 1);
  assert.ok(Array.isArray(latest.hands) && Array.isArray(latest.hands[1]));
  assert.equal(latest.hands[1].length, 1);
  assert.deepEqual(latest.crew, choosing.crew);
  assert.equal(
    (await act(guest, choosing.revision, { moveId: "sever-hook" })).status,
    409,
  );
});

await test(
  "persist moves, reject competing writes, and recover after process restart",
  { timeout: 30000 },
  async (t) => {
    let server = await launch(t);
    const base = "/api/voyages";
    const create = await fetch(server.address + base, { method: "POST" });
    assert.equal(create.status, 201);
    const voyage = await readSnapshot(create);
    const { token, id } = voyage;
    assert.ok(typeof token === "string");
    const [firstChoice] = voyage.choices;
    assert.ok(firstChoice);
    const pool = new Pool({ connectionString: databaseUrl });
    t.after(async () => {
      try {
        await pool.query("DELETE FROM voyages WHERE id = $1", [id]);
      } finally {
        await pool.end();
      }
    });
    assert.equal(voyage.revision, 0);
    assert.equal(voyage.rulesVersion, rulesVersion);
    assert.equal(voyage.seed, undefined);
    assert.equal(voyage.events, undefined);
    const url = () => server.address + base + "/" + id;
    const auth = { Authorization: "Bearer " + token };
    const read = async () => {
      const response = await fetch(url(), { headers: auth });
      assert.equal(response.status, 200);
      return readSnapshot(response);
    };
    const post = (moveId: string, expectedRevision: number) =>
      fetch(url() + "/moves", {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({ moveId, expectedRevision }),
      });
    assert.equal((await fetch(url())).status, 401);
    const other = { Authorization: "Bearer " + "x".repeat(43) };
    assert.equal((await fetch(url(), { headers: other })).status, 404);
    assert.equal(
      (
        await fetch(url() + "/moves", {
          method: "POST",
          headers: { ...other, "Content-Type": "application/json" },
          body: JSON.stringify({
            expectedRevision: 0,
            moveId: firstChoice.id,
          }),
        })
      ).status,
      404,
    );
    assert.equal((await post("swim-1", 0)).status, 422);
    assert.equal((await post("swim-1", -1)).status, 400);
    const writes = await Promise.all(
      voyage.choices.map((choice) => post(choice.id, 0)),
    );
    assert.deepEqual(
      writes.map((r) => r.status).toSorted((a, b) => a - b),
      [200, 409],
    );
    const accepted =
      voyage.choices[writes.findIndex((r) => r.status === 200)]?.id;
    assert.ok(accepted);
    assert.equal((await post(accepted, 0)).status, 409);
    assert.equal((await post("swim-1", 1)).status, 422);
    const chart = await read();
    assert.equal(chart.phase, "chart");
    assert.equal(chart.revision, 1);
    assert.equal((await post("course-open", 1)).status, 200);
    assert.equal((await post("swim-1", 2)).status, 200);
    const before = await read();
    assert.equal(before.revision, 3);
    assert.equal(before.course, "course-open");
    assert.equal(before.token, undefined);
    const {
      rows: [row],
    } = await pool.query<{
      seed: string;
      rules_version: number;
      moves: string[];
    }>("SELECT seed, rules_version, moves, revision FROM voyages WHERE id=$1", [
      id,
    ]);
    assert.ok(row);
    assert.equal(row.rules_version, rulesVersion);
    assert.deepEqual(row.moves, [accepted, "course-open", "swim-1"]);
    const expected = row.moves.reduce(play, start(Number(row.seed)));
    assert.deepEqual(before.crew, expected.crew);
    assert.deepEqual(before.choices, seatMoves(expected, 0, 1));

    await server.stop();
    server = await launch(t);
    assert.deepEqual(await read(), before);
    const [nextChoice] = before.choices;
    assert.ok(nextChoice);
    const continued = await post(nextChoice.id, before.revision);
    assert.equal(continued.status, 200);
    const next = await readSnapshot(continued);
    assert.equal(next.revision, 6);
    const advanced = playWithBots(expected, nextChoice.id, 1);
    assert.equal(next.phase, "event");
    assert.deepEqual(next.plays, advanced.state.plays);
    assert.deepEqual(
      (
        await pool.query<{ moves: string[] }>(
          "SELECT moves FROM voyages WHERE id = $1",
          [id],
        )
      ).rows[0]?.moves,
      [...row.moves, ...advanced.history],
    );
  },
);

for (const { players, seed, encounter } of [
  { players: 2, seed: 318, encounter: "The wreck field" },
  { players: 3, seed: undertowSeed, encounter: "The undertow" },
]) {
  await test(
    players + " players share a tide with separate crew seats",
    async (t) => {
      const server = await launch(t);
      const base = server.address + "/api/voyages";
      const create = await fetch(base, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ players }),
      });
      assert.equal(create.status, 201);
      const room = await readSnapshot(create);
      const pool = new Pool({ connectionString: databaseUrl });
      t.after(async () => {
        try {
          await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
        } finally {
          await pool.end();
        }
      });
      await pool.query(
        "UPDATE voyages SET seed=$1, rules_version=23 WHERE id=$2",
        [seed, room.id],
      );
      assert.equal(room.players, players);
      const host = room.token;
      assert.ok(typeof host === "string");
      const invites = room.invites;
      assert.ok(Array.isArray(invites));
      assert.equal(invites.length, players - 1);
      const ivo: unknown = invites[0];
      const nell: unknown = invites[1];
      assert.ok(typeof ivo === "string");
      const third = players === 3 ? nell : host;
      assert.ok(typeof third === "string");
      const url = base + "/" + room.id;
      const read = async (token: string) =>
        readSnapshot(
          await fetch(url, { headers: { Authorization: "Bearer " + token } }),
        );
      const playCard = (
        token: string,
        moveId: string,
        expectedRevision: number,
        expectedOfferRevision?: number,
      ) =>
        fetch(url + "/moves", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            moveId,
            expectedRevision,
            expectedOfferRevision,
          }),
        });
      const offer = (
        token: string,
        sailor: number,
        volunteer: boolean,
        expectedRevision = 1,
      ) =>
        fetch(url + "/volunteers", {
          method: "PUT",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ expectedRevision, sailor, offer: volunteer }),
        });
      const guest = await read(ivo);
      assert.equal(guest.seat, 1);
      assert.deepEqual(guest.invites, []);
      assert.deepEqual(guest.choices, []);
      const salvage = (await read(host)).choices[0];
      assert.ok(salvage);
      assert.equal((await playCard(ivo, salvage.id, 0)).status, 422);
      assert.equal((await playCard(host, salvage.id, 0)).status, 200);
      const boarding = await read(ivo);
      assert.deepEqual(boarding.offerSeats, [1]);
      assert.ok(Array.isArray(boarding.hands));
      assert.deepEqual(
        boarding.hands.map((h: unknown) => (Array.isArray(h) ? h.length : -1)),
        [0, 2, 0],
      );
      assert.equal(boarding.deck, undefined);
      assert.equal((await offer(ivo, 0, true)).status, 422);
      const offers = await Promise.all([
        offer(ivo, 1, true),
        offer(host, 0, true),
      ]);
      assert.deepEqual(
        offers.map((r) => r.status),
        [200, 200],
      );
      const offered = await read(host);
      assert.deepEqual(offered.volunteers, [0, 1]);
      assert.equal(offered.revision, 1);
      assert.equal(offered.offerRevision, 2);
      assert.equal(
        (await readSnapshot(await offer(ivo, 1, true))).offerRevision,
        2,
      );
      assert.equal(
        offered.choices.some(({ id }) => id === "swim-2"),
        players === 2,
      );
      if (players === 3)
        assert.equal((await playCard(host, "swim-2", 1)).status, 422);
      assert.deepEqual(
        (await readSnapshot(await offer(host, 0, false))).volunteers,
        [1],
      );
      assert.deepEqual(
        (await readSnapshot(await offer(ivo, 1, false))).choices,
        [],
      );
      assert.equal((await read(host)).choices.length, 3);
      assert.equal((await playCard(host, "swim-1", 1, 2)).status, 409);
      await offer(ivo, 1, true);
      assert.equal((await playCard(host, "swim-1", 1)).status, 200);
      assert.deepEqual((await read(ivo)).volunteers, []);
      assert.equal((await offer(ivo, 1, true)).status, 409);
      assert.equal((await offer(ivo, 1, true, 2)).status, 422);
      assert.equal((await playCard(host, "float-1", 2)).status, 422);
      assert.equal((await playCard(ivo, "lash-2", 2)).status, 422);
      const onRaft = (await read(host)).choices.map((c) => c.id);
      assert.equal(onRaft.includes("lash-2"), false);
      assert.deepEqual(
        (await read(host)).assistSeats,
        players === 2 ? [1] : [1, 2],
      );
      assert.equal(
        (await read(ivo)).choices.every((c) => c.id.split("-")[1] === "1"),
        true,
      );
      const hand = (await read(ivo)).choices;
      const held =
        hand.find((c) => c.id !== "float-1" && !c.id.startsWith("feed-")) ??
        hand[0];
      assert.ok(held);
      assert.equal((await playCard(host, held.id, 2)).status, 422);
      const cards = [
        [host, "lash-0"],
        [ivo, held.id],
      ] as const;
      const results = await Promise.all(
        cards.map(([token, card]) => playCard(token, card, 2)),
      );
      assert.deepEqual(
        results.map((r) => r.status).toSorted((left, right) => left - right),
        [200, 409],
      );
      const retry = cards[results.findIndex((r) => r.status === 409)];
      assert.ok(retry);
      assert.equal((await playCard(retry[0], retry[1], 3)).status, 200);
      if (players === 3)
        assert.equal((await playCard(third, "lash-2", 4)).status, 200);
      else assert.equal((await playCard(host, "lash-2", 4)).status, 409);
      const event = await read(ivo);
      assert.equal(event.phase, "event");
      assert.ok(isRecord(event.event) && Array.isArray(event.event.routes));
      assert.equal(event.event.title, encounter);
      const hostEvent = await read(host);
      assert.deepEqual(event.event, hostEvent.event);
      assert.deepEqual(event.choices, []);
      assert.deepEqual(
        event.event.routes.map((route: unknown) => {
          assert.ok(isRecord(route));
          return route.id;
        }),
        hostEvent.choices.map(({ id }) => id),
      );
      assert.ok(Array.isArray(event.plays));
      assert.equal(event.plays.length, 3);
      assert.ok(
        event.plays.some(
          (move: unknown) =>
            isRecord(move) && move.actor === 1 && move.id === held.id,
        ),
      );
      assert.equal(event.tideResult, null);
      const [route] = hostEvent.choices;
      assert.ok(route);
      assert.equal((await playCard(ivo, route.id, 5)).status, 422);
      assert.equal((await playCard(host, route.id, 5)).status, 200);
      const after = await read(ivo);
      assert.equal(after.revision, 6);
      const hostAfter = await read(host);
      assert.deepEqual(after.log, hostAfter.log);
      assert.deepEqual(after.plays, hostAfter.plays);
      assert.deepEqual(after.tideResult, hostAfter.tideResult);
      assert.ok(isRecord(after.tideResult));
      assert.equal(after.tideResult.tide, 1);
    },
  );
}

await test("one returning crewmate can take an empty helm and finish a tide", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const host = room.token;
  const invites: unknown[] = room.invites;
  const [ivo, nell] = invites;
  assert.ok(typeof ivo === "string" && typeof nell === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id = $1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  const seed = 256;
  await pool.query(
    "UPDATE voyages SET seed = $1, rules_version=23 WHERE id = $2",
    [seed, room.id],
  );
  const url = base + "/" + room.id;
  const get = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const request = (token: string, action: string) =>
    fetch(url + "/" + action, {
      method: "PUT",
      headers: { Authorization: "Bearer " + token },
    });
  const passTime = () =>
    pool.query(
      "UPDATE voyages SET helm_seen_at = now() - interval '2 minutes' WHERE id = $1",
      [room.id],
    );
  const commit = (
    token: string,
    expectedRevision: number,
    action: ({ moveId: string } | { assistSailor: number }) & {
      expectedHelmSeat?: number;
    },
  ) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expectedRevision, ...action }),
    });
  await Promise.all([request(ivo, "seat"), request(nell, "seat")]);
  assert.equal((await request(ivo, "helm")).status, 409);
  await passTime();
  assert.equal((await get(ivo)).helmAway, true);
  assert.equal(
    (await readSnapshot(await request(host, "presence"))).helmAway,
    false,
  );
  assert.equal((await request(nell, "helm")).status, 409);
  await passTime();
  const challengers = [ivo, nell];
  const claims = await Promise.all(
    challengers.map((token) => request(token, "helm")),
  );
  assert.deepEqual(
    claims.map(({ status }) => status).toSorted((left, right) => left - right),
    [200, 409],
  );
  const winner = claims.findIndex(({ status }) => status === 200);
  const leader = challengers[winner];
  const friend = challengers[1 - winner];
  const helm = winner + 1;
  const other = 3 - helm;
  assert.ok(leader && friend);
  const stateAtHelm = await get(leader);
  const hostView = await get(host);
  assert.equal(hostView.helmSeat, helm);
  assert.equal(hostView.helmAway, false);
  assert.deepEqual(hostView.choices, []);
  assert.deepEqual(stateAtHelm.invites, []);
  const opening = stateAtHelm.choices[0];
  assert.ok(opening);
  assert.equal((await commit(host, 0, { moveId: opening.id })).status, 422);
  assert.equal(
    (await commit(leader, 0, { moveId: opening.id, expectedHelmSeat: 0 }))
      .status,
    409,
  );
  assert.equal(
    (await commit(leader, 0, { moveId: opening.id, expectedHelmSeat: helm }))
      .status,
    200,
  );
  assert.equal(
    (await commit(leader, 1, { moveId: `swim-${helm}` })).status,
    200,
  );
  assert.equal(
    (await commit(leader, 2, { moveId: `float-${helm}` })).status,
    200,
  );
  assert.equal(
    (await commit(friend, 3, { moveId: `lash-${other}` })).status,
    200,
  );
  const covered = await readSnapshot(
    await commit(leader, 4, { assistSailor: 0 }),
  );
  assert.equal(covered.phase, "event");
  assert.deepEqual(covered.coveredSeats, [0]);
  assert.deepEqual((await get(host)).choices, []);
  assert.equal((await get(host)).assistedTide, 1);
  assert.equal((await commit(host, 5, { moveId: "hull" })).status, 422);
  const resolved = await readSnapshot(
    await commit(leader, 5, { moveId: "hull" }),
  );
  assert.equal(resolved.revision, 6);
  assert.equal(resolved.helmSeat, helm);
  assert.deepEqual((await get(host)).tideResult, resolved.tideResult);
});

for (const { phase, seed, deal, passHelm } of [
  {
    phase: "lost",
    seed: 1013904226,
    deal: "canvas swim-1 lash-0 line-1 lash-2 dive",
  },
  {
    phase: "won",
    seed: 977028564,
    deal: "canvas swim-1 bell-1 belt-2 lash-0 dive swim-1 hook-0 glass-1 wrap-2-1 hull swim-2 cask-1 comb-0 feed-2-0 hull swim-0 lash-2 iron-0 feed-1-2 hull swim-1 lantern-1 patch-0 line-2 hull swim-1 feed-2-1 line-1 feed-0-1 dive swim-2 anchor-1 net-0 hook-2 channel",
  },
  {
    phase: "lost",
    seed: 1013904226,
    deal: "canvas swim-1 lash-0 line-1 lash-2 dive",
    passHelm: true,
  },
]) {
  const leader = passHelm ? "the returning helm" : "the host";
  await test(`${leader} can start another voyage after the crew is ${phase}`, async (t) => {
    let server = await launch(t);
    const base = () => server.address + "/api/voyages";
    const room = await readSnapshot(
      await fetch(base(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ players: 3 }),
      }),
    );
    const host = room.token;
    assert.ok(typeof host === "string" && Array.isArray(room.invites));
    const invites: unknown[] = room.invites;
    const [ivo, nell] = invites;
    assert.ok(typeof ivo === "string" && typeof nell === "string");
    const tokens = [host, ivo, nell];
    const pool = new Pool({ connectionString: databaseUrl });
    t.after(async () => {
      try {
        await pool.query(
          "DELETE FROM voyages WHERE id = $1 OR previous_voyage = $1",
          [room.id],
        );
      } finally {
        await pool.end();
      }
    });
    await pool.query(
      "UPDATE voyages SET seed = $1, rules_version = 13 WHERE id = $2",
      [seed, room.id],
    );
    const request = (id: string, token: string, action = "", method = "GET") =>
      fetch(base() + "/" + id + action, {
        method,
        headers: { Authorization: "Bearer " + token },
      });
    const rematch = (token: string) =>
      request(room.id, token, "/rematch", "POST");
    assert.equal((await rematch(host)).status, 422);
    let expected = start(seed, 13);
    const history = deal.split(" ");
    for (const [expectedRevision, moveId] of history.entries()) {
      const finalMove = expectedRevision === history.length - 1;
      if (passHelm && finalMove) {
        await readSnapshot(await request(room.id, ivo, "/seat", "PUT"));
        await pool.query(
          "UPDATE voyages SET helm_seen_at = now() - interval '2 minutes' WHERE id = $1",
          [room.id],
        );
        const handoff = await readSnapshot(
          await request(room.id, ivo, "/helm", "PUT"),
        );
        assert.equal(handoff.helmSeat, 1);
      }
      const move = moves(expected).find(({ id }) => id === moveId);
      assert.ok(move, moveId);
      const token = tokens[move.actor ?? (passHelm && finalMove ? 1 : 0)];
      assert.ok(token);
      const played = await fetch(base() + "/" + room.id + "/moves", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ expectedRevision, moveId }),
      });
      assert.equal(played.status, 200, moveId);
      expected = play(expected, moveId);
    }

    const archived = await readSnapshot(await request(room.id, ivo));
    assert.equal(archived.phase, phase);
    assert.equal(archived.rematchId, null);
    assert.deepEqual(archived.choices, []);
    assert.deepEqual(archived.crew, expected.crew);
    assert.equal((await rematch(nell)).status, 403);
    const preparer = passHelm ? ivo : host;
    const created = await Promise.all([rematch(preparer), rematch(preparer)]);
    assert.deepEqual(
      created.map(({ status }) => status),
      [200, 200],
    );
    const responses: unknown[] = await Promise.all(
      created.map((response) => response.json()),
    );
    const [first, second] = responses;
    assert.deepEqual(first, second);
    assert.ok(
      isRecord(first) && typeof first.id === "string" && first.id !== room.id,
    );

    await server.stop();
    server = await launch(t);
    const reloaded = await readSnapshot(await request(room.id, ivo));
    assert.deepEqual(reloaded, { ...archived, rematchId: first.id });
    const guest = await readSnapshot(
      await request(first.id, ivo, "/seat", "PUT"),
    );
    assert.equal(guest.seat, 1);
    assert.equal(guest.revision, 0);
    assert.equal(guest.crewLaunched, false);
    assert.equal(guest.sameCrew, true);
    assert.equal(guest.helmSeat, passHelm ? 1 : 0);
    assert.deepEqual(guest.joinedSeats, passHelm ? [1] : [0, 1]);
    assert.deepEqual(guest.invites, []);
    assert.equal(
      (await request(first.id, Buffer.alloc(32, 1).toString("base64url")))
        .status,
      404,
    );
    assert.equal((await request(first.id, nell, "/launch", "PUT")).status, 403);
    const next = await readSnapshot(
      await request(first.id, preparer, "/launch", "PUT"),
    );
    assert.equal(next.seat, passHelm ? 1 : 0);
    assert.equal(next.crewLaunched, true);
    assert.equal(next.phase, "salvage");
    assert.equal(next.rulesVersion, rulesVersion);
    assert.equal(next.choices.length, 2);
    if (passHelm) {
      const returning = await readSnapshot(
        await request(first.id, host, "/seat", "PUT"),
      );
      assert.equal(returning.seat, 0);
      assert.deepEqual(returning.joinedSeats, [0, 1]);
      assert.deepEqual(returning.choices, []);
      assert.deepEqual(returning.invites, invites);
    }
  });
}

await test("a stored version-one room can rejoin and complete all seven tides", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3 }),
    }),
  );
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  const seed = 111;
  await pool.query("UPDATE voyages SET seed=$1, rules_version=1 WHERE id=$2", [
    seed,
    room.id,
  ]);
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const host = room.token;
  const guest: unknown = room.invites[0];
  const third: unknown = room.invites[1];
  assert.ok(typeof guest === "string" && typeof third === "string");
  let expected = start(seed, 1);
  let revision = 0;
  async function act(id: string, token: string) {
    const response = await fetch(base + "/" + room.id + "/moves", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ moveId: id, expectedRevision: revision }),
    });
    assert.equal(response.status, 200);
    expected = play(expected, id);
    const next = await readSnapshot(response);
    assert.equal(next.revision, ++revision);
    assert.equal(next.phase, expected.phase);
    assert.deepEqual(next.crew, expected.crew);
  }
  const opening = await readSnapshot(
    await fetch(base + "/" + room.id, {
      headers: { Authorization: "Bearer " + host },
    }),
  );
  const waiting = await readSnapshot(
    await fetch(base + "/" + room.id, {
      headers: { Authorization: "Bearer " + guest },
    }),
  );
  assert.ok(isSnapshot(opening) && isSnapshot(waiting));
  assert.equal(opening.sceneForecast, null);
  assert.equal(waiting.sceneForecast, null);
  assert.deepEqual(
    opening.actionPreviews,
    previewActions(expected, seatMoves(expected, 0, 3)),
  );
  assert.deepEqual(waiting.choices, []);
  assert.deepEqual(waiting.actionPreviews, {});
  const salvage = expected.salvage[0];
  assert.ok(salvage);
  await act(salvage.id, host);
  for (let tide = 1; tide <= 7; tide++) {
    if (tide === 4) {
      const restored = await readSnapshot(
        await fetch(base + "/" + room.id, {
          headers: { Authorization: "Bearer " + host },
        }),
      );
      assert.equal(restored.revision, revision);
      assert.deepEqual(restored.invites, room.invites);
      assert.equal(restored.tide, tide);
    }
    const swimmer = (tide - 1) % 3;
    const seat = (index: number) =>
      index === 1 ? guest : index === 2 ? third : host;
    await act("swim-" + swimmer, host);
    await act("sound-" + swimmer, seat(swimmer));
    const mates = [0, 1, 2].filter((i) => i !== swimmer);
    const helper =
      mates.find((i) => crewMember(expected, i).food > 0) ?? mates[0];
    assert.ok(helper !== undefined);
    const repairer = mates.find((i) => i !== helper);
    assert.ok(repairer !== undefined);
    await act(
      crewMember(expected, helper).food
        ? "feed-" + helper + "-" + swimmer
        : "haul-" + helper,
      seat(helper),
    );
    await act("lash-" + repairer, seat(repairer));
    await act(
      expected.hull > currentEvent(expected)[3] - expected.guard
        ? "hull"
        : "dive",
      host,
    );
  }
  assert.equal(expected.phase, "won");
});

await test("prepare a crew, launch with an open seat, and restore a covered turn on rejoin", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3, prepareCrew: true }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const host = room.token;
  const invites: unknown[] = room.invites;
  const [ivo, nell] = invites;
  assert.ok(typeof ivo === "string" && typeof nell === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  await pool.query(
    "UPDATE voyages SET seed = 318, rules_version=23 WHERE id = $1",
    [room.id],
  );
  const url = base + "/" + room.id;
  const read = async (token: string) =>
    readSnapshot(
      await fetch(url, { headers: { Authorization: "Bearer " + token } }),
    );
  const put = (token: string, endpoint: "seat" | "launch") =>
    fetch(url + "/" + endpoint, {
      method: "PUT",
      headers: { Authorization: "Bearer " + token },
    });
  const act = (
    token: string,
    expectedRevision: number,
    action: { moveId: string } | { assistSailor: number },
  ) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expectedRevision, ...action }),
    });

  assert.equal(room.crewLaunched, false);
  assert.deepEqual(room.joinedSeats, [0]);
  assert.deepEqual(room.choices, []);
  assert.equal((await act(host, 0, { moveId: "locker" })).status, 422);
  assert.equal((await put(ivo, "launch")).status, 403);

  const joins = await Promise.all([put(ivo, "seat"), put(ivo, "seat")]);
  for (const join of joins) {
    assert.equal(join.status, 200);
    const guest = await readSnapshot(join);
    assert.equal(guest.seat, 1);
    assert.deepEqual(guest.invites, []);
    assert.deepEqual(guest.joinedSeats, [0, 1]);
    assert.equal(guest.crewRevision, 1);
  }
  assert.deepEqual((await read(host)).joinedSeats, [0, 1]);
  const launched = await readSnapshot(await put(host, "launch"));
  assert.equal(launched.crewLaunched, true);
  assert.equal(launched.revision, 0);
  assert.equal(launched.crewRevision, 2);
  assert.deepEqual(launched.joinedSeats, [0, 1]);
  assert.equal((await readSnapshot(await put(host, "launch"))).crewRevision, 2);

  assert.equal((await act(host, 0, { moveId: "locker" })).status, 200);
  assert.equal((await act(host, 1, { moveId: "swim-0" })).status, 200);
  assert.equal((await act(host, 2, { moveId: "line-0" })).status, 200);
  assert.equal((await act(host, 3, { assistSailor: 1 })).status, 200);
  const returned = await readSnapshot(await put(ivo, "seat"));
  assert.equal(returned.assistedTide, 1);
  assert.deepEqual(returned.coveredSeats, [1]);
  assert.deepEqual(returned.choices, []);
  assert.deepEqual(returned.acted, [0, 1]);
  assert.equal((await act(ivo, 3, { moveId: "lash-1" })).status, 409);
  const lateGuest = await readSnapshot(await put(nell, "seat"));
  assert.deepEqual(lateGuest.joinedSeats, [0, 1, 2]);
  assert.equal(lateGuest.assistedTide, null);
  assert.equal(lateGuest.seat, 2);
  assert.equal((await act(nell, 4, { moveId: "lash-2" })).status, 200);
  assert.equal((await act(host, 5, { moveId: "hull" })).status, 200);
  assert.equal((await act(host, 6, { moveId: "swim-0" })).status, 200);
  const next = await read(ivo);
  assert.equal(next.tide, 2);
  assert.equal(next.assistedTide, 1);
  assert.deepEqual(next.coveredSeats, []);
  assert.ok(next.choices.some(({ id }) => id === "lash-1"));
  assert.equal((await act(ivo, 7, { moveId: "lash-1" })).status, 200);
});

await test("crew signals stay with their authenticated seats and clear when the tide resolves", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 2 }),
    }),
  );
  const host = room.token;
  assert.ok(typeof host === "string" && Array.isArray(room.invites));
  const guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  const url = base + "/" + room.id;
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const request = (
    token: string,
    endpoint: string,
    method: string,
    body: Record<string, unknown>,
  ) =>
    fetch(url + "/" + endpoint, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  const signal = (token: string, tide: number, value: string | null) =>
    request(token, "signal", "PUT", { tide, signal: value });
  const act = (token: string, expectedRevision: number, moveId: string) =>
    request(token, "moves", "POST", { expectedRevision, moveId });

  assert.deepEqual(room.signals, [null, null, null]);
  assert.equal((await signal(guest, 1, "warmth")).status, 409);
  assert.equal((await signal("", 1, "brace")).status, 401);
  await pool.query(
    "UPDATE voyages SET seed=$1, moves=$2, rules_version=23 WHERE id=$3",
    [318, ["locker", "swim-0"], room.id],
  );
  assert.equal((await signal(guest, 1, "invalid")).status, 400);
  const outputs = await Promise.all([
    signal(guest, 1, "warmth"),
    signal(host, 1, "brace"),
  ]);
  for (const output of outputs) {
    assert.equal(output.status, 200);
    assert.equal((await readSnapshot(output)).revision, 2);
  }
  const shared = await read(guest);
  assert.deepEqual(shared.signals, ["brace", "warmth", null]);
  assert.equal(shared.crewRevision, 2);
  assert.deepEqual((await read(host)).signals, shared.signals);
  assert.equal(
    (await readSnapshot(await signal(host, 1, "brace"))).crewRevision,
    2,
  );
  assert.deepEqual((await readSnapshot(await signal(host, 1, null))).signals, [
    null,
    "warmth",
    null,
  ]);
  assert.deepEqual(
    (await readSnapshot(await signal(guest, 1, "ration"))).signals,
    [null, "ration", null],
  );
  assert.equal((await act(host, 2, "line-0")).status, 200);
  const event = await readSnapshot(await act(guest, 3, "hook-1"));
  assert.equal(event.phase, "event");
  assert.deepEqual(event.signals, [null, "ration", null]);
  assert.equal((await signal(guest, 1, "brace")).status, 409);
  const board = await readSnapshot(await act(host, 5, "hull"));
  assert.equal(board.tide, 2);
  assert.deepEqual(board.signals, [null, null, null]);
  assert.equal((await act(host, 6, "swim-0")).status, 200);
  assert.equal((await signal(guest, 1, "warmth")).status, 409);
  assert.deepEqual((await read(guest)).signals, [null, null, null]);
});

await test("assistance and a returning friend cannot both play the same turn", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 2 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  const host = room.token;
  const url = base + "/" + room.id;
  const response = (
    token: string,
    payload: { moveId?: string; assistSailor?: number },
  ) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expectedRevision: 3, ...payload }),
    });
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id = $1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  const seed = 318;
  const history = ["locker", "swim-0", "line-0"];
  await pool.query(
    "UPDATE voyages SET seed=$1, moves=$2, rules_version=23 WHERE id=$3",
    [seed, history, room.id],
  );
  assert.deepEqual((await read(host)).assistSeats, [1]);
  assert.deepEqual((await read(guest)).assistSeats, []);
  assert.equal((await response(guest, { assistSailor: 1 })).status, 422);
  assert.equal((await response(host, { assistSailor: 2 })).status, 422);
  assert.equal(
    (await response(host, { assistSailor: 1, moveId: "hook-1" })).status,
    400,
  );
  const attempts = await Promise.all([
    response(host, { assistSailor: 1 }),
    response(guest, { moveId: "hook-1" }),
  ]);
  assert.deepEqual(
    attempts.map((r) => r.status).toSorted((a, b) => a - b),
    [200, 409],
  );
  const next = await read(guest);
  assert.equal(next.revision, 5);
  assert.equal(next.phase, "event");
  assert.deepEqual(next.acted, [0, 1, 2]);
  const { rows } = await pool.query<{ moves: string[] }>(
    "SELECT moves FROM voyages WHERE id = $1",
    [room.id],
  );
  const recorded = rows[0]?.moves;
  assert.ok(recorded);
  assert.equal(recorded.length, 5);
  assert.deepEqual(next.crew, recorded.reduce(play, start(seed, 23)).crew);

  // An older two-player room can stop here before its host plays the third hand.
  await pool.query("UPDATE voyages SET moves=$1 WHERE id=$2", [
    [...history, "hook-1"],
    room.id,
  ]);
  const recovered = await read(host);
  assert.equal(recovered.phase, "cards");
  assert.deepEqual(recovered.assistSeats, [2]);
  const continued = await fetch(url + "/moves", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + host,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      expectedRevision: recovered.revision,
      assistSailor: 2,
    }),
  });
  assert.equal(continued.status, 200);
  assert.equal((await readSnapshot(continued)).phase, "event");
});

await test("sailor choices are private to seats, conflict-safe, and retained through a rematch", async (t) => {
  const { address } = await launch(t);
  const base = address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        players: 2,
        prepareCrew: true,
        roster: ["ada", "ivo", "signe"],
      }),
    }),
  );
  const host = room.token;
  assert.ok(typeof host === "string" && Array.isArray(room.invites));
  const guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  assert.deepEqual(room.roster, ["ada", "ivo", "signe"]);

  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query(
        "DELETE FROM voyages WHERE id = $1 OR previous_voyage = $1",
        [room.id],
      );
    } finally {
      await pool.end();
    }
  });
  const request = (
    token: string,
    endpoint = "",
    method = "GET",
    body?: object,
    id = room.id,
  ) =>
    fetch(base + "/" + id + endpoint, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  const joined = await readSnapshot(await request(guest, "/seat", "PUT"));
  const choose = (
    token: string,
    seat: number,
    character: string,
    revision: unknown = joined.crewRevision,
  ) =>
    request(token, "/character", "PUT", {
      seat,
      character,
      expectedCrewRevision: revision,
    });
  assert.equal((await choose(guest, 0, "bram")).status, 403);
  assert.equal((await choose(host, 1, "bram")).status, 403);
  assert.equal((await choose(guest, 1, "ada")).status, 409);
  // An older lobby keeps its original catalog until its next voyage.
  await pool.query("UPDATE voyages SET rules_version = 20 WHERE id = $1", [
    room.id,
  ]);
  assert.equal((await choose(guest, 1, "ruth")).status, 409);
  await pool.query("UPDATE voyages SET rules_version = $1 WHERE id = $2", [
    rulesVersion,
    room.id,
  ]);

  const competing = await Promise.all([
    choose(guest, 1, "ruth"),
    choose(host, 2, "ruth"),
  ]);
  assert.deepEqual(
    competing
      .map(({ status }) => status)
      .toSorted((left, right) => left - right),
    [200, 409],
  );
  const picked = await readSnapshot(await request(guest));
  const roster = picked.roster;
  assert.ok(isCrewRoster(roster));
  assert.equal(roster.filter((id) => id === "ruth").length, 1);
  assert.equal((await choose(guest, 1, "yara")).status, 409);
  const latest = await readSnapshot(
    await choose(guest, 1, "yara", picked.crewRevision),
  );
  assert.ok(isCrewRoster(latest.roster));
  assert.equal(latest.roster[1], "yara");

  const launched = await readSnapshot(await request(host, "/launch", "PUT"));
  assert.deepEqual(launched.roster, latest.roster);
  assert.equal(
    (await choose(guest, 1, "ivo", launched.crewRevision)).status,
    409,
  );
  assert.deepEqual(
    (await readSnapshot(await request(guest))).crew,
    launched.crew,
  );

  const finished = sail(undertowSeed, profiles[1], "mixed", {
    roster: latest.roster,
  });
  await pool.query("UPDATE voyages SET seed = $1, moves = $2 WHERE id = $3", [
    undertowSeed,
    finished.history,
    room.id,
  ]);
  const rejoined = await readSnapshot(await request(guest, "/seat", "PUT"));
  assert.deepEqual(rejoined.crew, finished.state.crew);
  const prepared: unknown = await (
    await request(host, "/rematch", "POST")
  ).json();
  assert.ok(isRecord(prepared) && typeof prepared.id === "string");
  const next = await readSnapshot(
    await request(guest, "/seat", "PUT", undefined, prepared.id),
  );
  assert.deepEqual(next.roster, latest.roster);
  assert.equal(next.seat, 1);
  assert.equal(next.crewLaunched, false);
});

await test("a charted course is a single public helm decision and survives rejoin", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3 }),
    }),
  );
  const host = room.token;
  assert.ok(typeof host === "string" && Array.isArray(room.invites));
  const [ivo, nell] = room.invites as unknown[];
  assert.ok(typeof ivo === "string" && typeof nell === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  const url = base + "/" + room.id;
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const act = (token: string, moveId: string, expectedRevision: number) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ moveId, expectedRevision }),
    });
  const opening = room.choices[0];
  assert.ok(opening);
  const chart = await readSnapshot(await act(host, opening.id, 0));
  assert.equal(chart.phase, "chart");
  assert.ok(isSnapshot(chart));
  assert.deepEqual(
    chart.choices.map(({ id }) => id),
    ["course-wreck", "course-refuge", "course-open"],
  );
  for (const guest of [ivo, nell]) {
    const pending = await read(guest);
    assert.equal(pending.phase, "chart");
    assert.ok(isSnapshot(pending));
    assert.deepEqual(pending.choices, []);
    assert.equal("events" in pending, false);
    assert.equal("deck" in pending, false);
    assert.equal((await act(guest, "course-open", 1)).status, 422);
  }
  const competing = await Promise.all([
    act(host, "course-open", 1),
    act(host, "course-refuge", 1),
  ]);
  assert.deepEqual(
    competing.map(({ status }) => status).toSorted((a, b) => a - b),
    [200, 409],
  );
  const board = await read(host);
  assert.ok(board.course === "course-open" || board.course === "course-refuge");
  assert.equal(board.phase, "board");
  assert.equal(board.revision, 2);
  for (const guest of [ivo, nell]) {
    const view = await read(guest);
    assert.equal(view.course, board.course);
    assert.ok(isSnapshot(view));
    assert.equal(view.phase, "board");
    assert.deepEqual(view.choices, []);
  }
  assert.equal((await act(host, "course-wreck", 2)).status, 422);
  const row = (
    await pool.query<{ seed: string; moves: string[] }>(
      "SELECT seed, moves FROM voyages WHERE id=$1",
      [room.id],
    )
  ).rows[0];
  assert.ok(row);
  assert.deepEqual(row.moves, [opening.id, board.course]);
  const expected = row.moves.reduce(play, start(Number(row.seed)));
  assert.equal(expected.course, board.course);
  assert.deepEqual(expected.crew, board.crew);
});

await test("a tool refit exposes only the active seat's public forecasts and retains the tool across rejoin", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 2 }),
    }),
  );
  const host = room.token;
  assert.ok(typeof host === "string" && Array.isArray(room.invites));
  const guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  await pool.query("UPDATE voyages SET seed=318 WHERE id=$1", [room.id]);
  const url = base + "/" + room.id;
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const act = (token: string, moveId: string, expectedRevision: number) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ moveId, expectedRevision }),
    });
  await readSnapshot(await act(host, "locker", 0));
  await readSnapshot(await act(host, "course-wreck", 1));
  const before = await readSnapshot(await act(host, "swim-0", 2));
  assert.ok(isSnapshot(before));
  const friend = await read(guest);
  assert.ok(isSnapshot(friend));
  assert.ok(before.choices.some(({ id }) => id === "line-0-keep"));
  assert.ok(Object.hasOwn(before.actionPreviews, "line-0-keep"));
  assert.equal(Object.hasOwn(friend.actionPreviews, "line-0-keep"), false);
  assert.deepEqual(friend.hands[0], []);
  const state = ["locker", "course-wreck", "swim-0"].reduce(play, start(318));
  assert.deepEqual(before.watch, watchForecast(state));
  assert.deepEqual(friend.watch, before.watch);
  assert.deepEqual(before.availability, actionAvailability(state, 0));
  assert.deepEqual(friend.availability, actionAvailability(state, 1));
  assert.ok(
    friend.availability.equipment.every((item) =>
      friend.hands[1]?.some((card) => card.id === item.card),
    ),
  );
  assert.deepEqual(
    before.watchActions,
    previewWatchActions(state, seatMoves(state, 0, 2)),
  );
  assert.deepEqual(
    friend.watchActions,
    previewWatchActions(state, friend.choices),
  );
  assert.equal(Object.hasOwn(friend.watchActions, "line-0-keep"), false);
  assert.equal((await act(guest, "line-0-keep", 3)).status, 422);
  const after = await readSnapshot(await act(host, "line-0-keep", 3));
  assert.ok(isSnapshot(after));
  assert.deepEqual(after.hands[0], before.hands[0]);
  assert.equal(after.crew[0]?.food, (before.crew[0]?.food ?? 0) - 1);
  assert.equal(after.plays[0]?.retained, true);
  const returned = await read(guest);
  assert.ok(isSnapshot(returned));
  assert.equal(returned.plays[0]?.retained, true);
  assert.deepEqual(returned.hands[0], []);
  assert.deepEqual(await read(host), after);
});

await test("the outer breakers lead to a distinct final crossing shared by all three seats", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const invites: unknown[] = room.invites;
  const tokens = [room.token, ...invites];
  assert.ok(
    tokens.every((token): token is string => typeof token === "string"),
  );
  const host = tokens[0];
  assert.ok(host);
  const run = sail(0, profiles[0], "cautious");
  let state = start(0);
  let length = 0;
  while (!(state.tide === 7 && state.phase === "event")) {
    const id = run.history[length++];
    assert.ok(id);
    state = play(state, id);
  }
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  await pool.query("UPDATE voyages SET seed=0, moves=$1 WHERE id=$2", [
    run.history.slice(0, length),
    room.id,
  ]);
  const url = base + "/" + room.id;
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const act = async (token: string, id: string, revision: number) => {
    const response = await fetch(url + "/moves", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ moveId: id, expectedRevision: revision }),
    });
    assert.equal(response.status, 200);
    return readSnapshot(response);
  };
  const before = await read(host);
  assert.ok(isRecord(before.event));
  assert.deepEqual(before.event.routes, previewRoutes(state));
  const route = run.history[length++];
  assert.ok(route);
  let next = await act(host, route, before.revision);
  assert.equal(next.phase, "board");
  assert.equal(next.tide, 8);
  state = play(state, route);
  for (const token of tokens) {
    const view = await read(token);
    assert.equal(view.tide, 8);
    assert.deepEqual(view.crew, state.crew);
  }
  const swimmer = run.history[length++];
  assert.ok(swimmer);
  next = await act(host, swimmer, next.revision);
  state = play(state, swimmer);
  assert.equal(next.phase, "cards");
  const guest = tokens[1];
  assert.ok(guest);
  const signal = await fetch(url + "/signal", {
    method: "PUT",
    headers: {
      Authorization: "Bearer " + guest,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ tide: 8, signal: "warmth" }),
  });
  assert.equal(signal.status, 200);
  assert.deepEqual((await read(host)).signals, [null, "warmth", null]);
  for (const id of run.history.slice(length)) {
    const choice = moves(state).find((move) => move.id === id);
    assert.ok(choice);
    const token = tokens[choice.actor ?? 0];
    assert.ok(token);
    next = await act(token, id, next.revision);
    state = play(state, id);
    assert.equal(next.phase, state.phase);
    assert.deepEqual(next.crew, state.crew);
  }
  assert.equal(next.phase, "won");
  assert.equal(next.tide, 8);
});

await test("a swimmer controls the water encounter while friends plan, recommend or cover", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const host = room.token;
  const invites: unknown[] = room.invites;
  const [guest, third] = invites;
  assert.ok(typeof guest === "string" && typeof third === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  const history = ["canvas", "course-refuge", "swim-1"];
  await pool.query("UPDATE voyages SET seed=11, moves=$1 WHERE id=$2", [
    history,
    room.id,
  ]);
  const url = base + "/" + room.id;
  const read = async (token: string) => {
    const snapshot = await fetch(url, {
      headers: { Authorization: "Bearer " + token },
    }).then(readSnapshot);
    assert.ok(isSnapshot(snapshot));
    return snapshot;
  };
  const request = (
    token: string,
    endpoint: string,
    method: string,
    body: object,
  ) =>
    fetch(url + "/" + endpoint, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  const plan = (token: string, signal: string | null) =>
    request(token, "signal", "PUT", { tide: 1, signal });
  const move = (token: string, expectedRevision: number, moveId: string) =>
    request(token, "moves", "POST", { expectedRevision, moveId });
  const announce = await readSnapshot(await plan(guest, "guard"));
  assert.ok(isSnapshot(announce));
  assert.equal(announce.signals[1], "guard");
  assert.equal((await read(host)).signals[1], "guard");
  assert.deepEqual((await read(host)).hands[1], []);
  assert.equal(announce.revision, 3);
  assert.equal((await plan(guest, "warm")).status, 200);
  assert.equal((await read(host)).signals[1], "warm");
  assert.equal((await move(guest, 3, "float-1")).status, 200);
  assert.equal((await read(host)).signals[1], null);
  assert.equal((await plan(guest, "guard")).status, 422);
  assert.equal((await move(host, 4, "lash-0")).status, 200);
  assert.equal((await move(third, 5, "lash-2")).status, 200);
  const water = await read(guest);
  assert.ok(isSnapshot(water));
  assert.equal(water.courseSeat, 1);
  assert.equal(water.phase, "event");
  const route = water.choices[0]?.id;
  assert.ok(route);
  const helmView = await read(host);
  assert.deepEqual(helmView.choices, []);
  assert.deepEqual(helmView.assistSeats, [1]);
  assert.equal((await move(host, 6, route)).status, 422);
  assert.equal((await move(third, 6, route)).status, 422);
  const recommended = await readSnapshot(
    await request(host, "route-recommendation", "PUT", {
      expectedRevision: 6,
      routeId: route,
    }),
  );
  assert.deepEqual(recommended.routeRecommendations, [route, null, null]);
  assert.equal(
    (
      await request(guest, "route-recommendation", "PUT", {
        expectedRevision: 6,
        routeId: route,
      })
    ).status,
    403,
  );
  const [commit, cover] = await Promise.all([
    move(guest, 6, route),
    request(host, "moves", "POST", { expectedRevision: 6, assistSailor: 1 }),
  ]);
  assert.deepEqual(
    [commit.status, cover.status].toSorted((a, b) => a - b),
    [200, 409],
  );
  const next = await read(host);
  assert.ok(isSnapshot(next));
  assert.ok(next.revision > 6);
  assert.deepEqual(next.routeRecommendations, [null, null, null]);
  assert.deepEqual(next.signals, [null, null, null]);
});

await test("profession uses are public but only their authenticated actor can spend them", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const invites: unknown[] = room.invites;
  const guest = invites[0];
  assert.ok(typeof guest === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  const history = ["canvas", "course-refuge", "swim-0", "line-0"];
  await pool.query("UPDATE voyages SET seed=11,moves=$1 WHERE id=$2", [
    history,
    room.id,
  ]);
  const url = base + "/" + room.id;
  const read = async (token: string) => {
    const view = await fetch(url, {
      headers: { Authorization: "Bearer " + token },
    }).then(readSnapshot);
    assert.ok(isSnapshot(view));
    return view;
  };
  const act = (token: string) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ moveId: "craftivo-1", expectedRevision: 4 }),
    });
  const before = await read(guest);
  assert.deepEqual(before.professionUsed, [0, 0, 0]);
  assert.ok(before.choices.some((m) => m.id === "craftivo-1"));
  assert.equal((await act(room.token)).status, 422);
  const response = await act(guest);
  assert.equal(response.status, 200);
  const after = await readSnapshot(response);
  assert.ok(isSnapshot(after));
  assert.deepEqual(after.professionUsed, [0, 1, 0]);
  assert.deepEqual(after.signaturesUsed, []);
  assert.deepEqual(after.hands[1], before.hands[1]);
  assert.equal(after.hull, before.hull + 1);
  assert.equal(after.guard, before.guard - 1);
  const host = await read(room.token);
  assert.deepEqual(host.professionUsed, after.professionUsed);
  assert.deepEqual(host.hands[1], []);
  assert.equal(host.plays.at(-1)?.id, "craftivo-1");
  assert.deepEqual(await read(guest), after);
});

await test("a creature's ration theft is public in every route forecast and settles only once", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const invites: unknown[] = room.invites;
  const swimmer = invites[1];
  assert.ok(typeof swimmer === "string");
  const history =
    "spar course-refuge swim-0 lull-2 anchor-1 wrap-0 dive swim-2 line-1 float-2 patch-0 hull swim-2 belt-1 feed-0-2 hatch-2".split(
      " ",
    );
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  await pool.query(
    "UPDATE voyages SET seed=2084311110,moves=$1,rules_version=28 WHERE id=$2",
    [history, room.id],
  );
  const url = base + "/" + room.id;
  const read = async (token: string) => {
    const s = await fetch(url, {
      headers: { Authorization: "Bearer " + token },
    }).then(readSnapshot);
    assert.ok(isSnapshot(s));
    return s;
  };
  const host = await read(room.token);
  const guest = await read(swimmer);
  assert.equal(host.courseSeat, 2);
  assert.deepEqual(host.event?.routes, guest.event?.routes);
  assert.equal(host.sceneForecast, guest.sceneForecast);
  assert.equal(
    host.sceneForecast,
    encounterNarrative(history.reduce(play, start(2084311110, 28)))[2],
  );
  const route = guest.event?.routes.find((r) => r.id === "hull");
  assert.ok(route?.forecast.pursuitRation);
  const act = () =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + swimmer,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        expectedRevision: history.length,
        moveId: route.id,
      }),
    });
  const res = await act();
  assert.equal(res.status, 200);
  assert.equal((await act()).status, 409);
  const after = await readSnapshot(res);
  assert.ok(isSnapshot(after));
  assert.equal(after.crew[2]?.food, (guest.crew[2]?.food ?? 0) - 1);
  assert.equal(after.tideResult?.pursuitRation, 1);
  const sharedReceipt = await read(room.token);
  assert.deepEqual(sharedReceipt.tideResult, after.tideResult);
  assert.deepEqual(sharedReceipt.watchReceipt, after.watchReceipt);
  assert.deepEqual(sharedReceipt.watchHistory, after.watchHistory);
  assert.deepEqual(after.watchHistory.at(-1)?.receipt, after.watchReceipt);
  assert.ok(after.watchReceipt);
  assert.equal(after.watchReceipt.breakdown.supply.stolen, 1);
});

await test("the recovering swimmer alone can fit one persistent raft rig and every seat sees the result", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const host = room.token;
  const guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  const history =
    "spar course-wreck swim-0 comb-2 hook-1 mitts-0 dive swim-2 cask-0 lash-1 feed-2-0 keep-gear swim-0 lantern-1 craftmara-0 lull-2 dive swim-1 feed-0-0 anchor-1 patch-2 haul-locker".split(
      " ",
    );
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  await pool.query(
    "UPDATE voyages SET seed=$1, moves=$2, rules_version=29 WHERE id=$3",
    [1013904226, history, room.id],
  );
  const url = base + "/" + room.id;
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const fit = (token: string, moveId: string) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expectedRevision: history.length, moveId }),
    });
  const before = await read(guest);
  assert.ok(isSnapshot(before));
  assert.equal(before.phase, "recover");
  assert.equal(before.swimmer, 1);
  assert.ok(before.choices.some((m) => m.id === "rig-screen"));
  assert.equal((await fit(host, "rig-screen")).status, 422);
  const [a, b] = await Promise.all([
    fit(guest, "rig-screen"),
    fit(guest, "rig-ribs"),
  ]);
  assert.deepEqual(
    [a.status, b.status].toSorted((left, right) => left - right),
    [200, 409],
  );
  const after = await read(guest),
    publicView = await read(host);
  assert.ok(isSnapshot(after) && isSnapshot(publicView));
  assert.ok(after.rig && publicView.rig === after.rig);
  assert.equal(after.phase, "board");
  assert.equal(after.tide, before.tide + 1);
  assert.deepEqual(after.hands[1], before.hands[1]);
  assert.deepEqual(publicView.hands[1], []);
  assert.equal(after.crew[1]?.food, (before.crew[1]?.food ?? 0) - 1);
});

await test("the prepared signal crossing is public, paid by the swimmer, and resolved once by the helm", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const host = room.token,
    guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  const history =
    "locker course-refuge swim-0 hook-1 lash-2 mitts-0 hull swim-1 lantern-2 lash-0 feed-1-0 chain swim-2 feed-2-1 line-0-keep hook-1 dive swim-2 feed-1-2 feed-2-0 line-0 dive swim-0 belt-0 bell-2 feed-1-2 haul-locker rig-basket swim-1 float-1 hatch-0 cask-2 dive swim-2 feed-2-1 feed-1-2 hook-0 dive swim-0 feed-1-0 tin-0 craftnell-2".split(
      " ",
    );
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  await pool.query(
    "UPDATE voyages SET seed=$1,moves=$2,rules_version=30 WHERE id=$3",
    [387276917, history, room.id],
  );
  const url = base + "/" + room.id;
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const move = (token: string) =>
    fetch(url + "/moves", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        expectedRevision: history.length,
        moveId: "finale",
      }),
    });
  const before = await read(host),
    aboard = await read(guest);
  assert.ok(isSnapshot(before) && isSnapshot(aboard));
  assert.equal(before.finalePrepared, true);
  assert.ok(
    before.event?.routes.some(
      (r) =>
        r.id === "finale" &&
        r.forecast.rationSpent === 1 &&
        r.forecast.outcome === "won",
    ),
  );
  assert.deepEqual(aboard.event?.routes, before.event?.routes);
  assert.deepEqual(aboard.requirements, before.requirements);
  assert.deepEqual(
    before.requirements,
    encounterRequirements(history.reduce(play, start(387276917, 30))),
  );
  assert.equal((await move(guest)).status, 422);
  const results = await Promise.all([move(host), move(host)]);
  assert.deepEqual(
    results.map((r) => r.status).toSorted((left, right) => left - right),
    [200, 409],
  );
  const after = await read(guest);
  assert.ok(isSnapshot(after));
  assert.equal(after.phase, "won");
  assert.equal(after.crew[0]?.food, (before.crew[0]?.food ?? 0) - 1);
  assert.equal(after.tideResult?.route.kind, "finale");
});

await test("a fixed challenge is public to the crew and persists into a rematch", async (t) => {
  const { address } = await launch(t);
  const base = address + "/api/voyages";
  const create = (challengeId: string) =>
    fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 2, challengeId, prepareCrew: true }),
    });
  assert.equal((await create("unknown")).status, 400);
  const room = await readSnapshot(await create("ironbound"));
  const host = room.token;
  assert.ok(typeof host === "string" && Array.isArray(room.invites));
  const guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query(
        "DELETE FROM voyages WHERE id=$1 OR previous_voyage=$1",
        [room.id],
      );
    } finally {
      await pool.end();
    }
  });
  const req = (token: string, path: string, method = "GET") =>
    fetch(base + "/" + path, {
      method,
      headers: { Authorization: "Bearer " + token },
    });
  assert.equal(room.challengeId, "ironbound");
  const joined = await readSnapshot(await req(guest, room.id + "/seat", "PUT"));
  assert.equal(joined.challengeId, "ironbound");
  assert.equal(joined.seed, undefined);
  const seed = challengeSeed("ironbound", rulesVersion);
  assert.ok(seed !== undefined);
  const run = sail(seed, profiles[1], "cautious", {
    course: "course-wreck",
  });
  const stored = await pool.query<{ seed: string }>(
    "SELECT seed FROM voyages WHERE id=$1",
    [room.id],
  );
  assert.equal(Number(stored.rows[0]?.seed), seed);
  await readSnapshot(await req(host, room.id + "/launch", "PUT"));
  await pool.query("UPDATE voyages SET moves=$1 WHERE id=$2", [
    run.history,
    room.id,
  ]);
  const archived = await readSnapshot(await req(guest, room.id));
  assert.equal(archived.phase, run.state.phase);
  assert.equal(archived.challengeId, "ironbound");
  const next: unknown = await (
    await req(host, room.id + "/rematch", "POST")
  ).json();
  assert.ok(isRecord(next) && typeof next.id === "string");
  assert.equal(
    (await readSnapshot(await req(guest, next.id + "/seat", "PUT")))
      .challengeId,
    "ironbound",
  );
  const retry = await pool.query<{ seed: string }>(
    "SELECT seed FROM voyages WHERE id=$1",
    [next.id],
  );
  assert.equal(Number(retry.rows[0]?.seed), seed);
});

await test("a last-play loss warning is private to its actor until commitment, and guest flags never settle defeat", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const host = room.token;
  const guest: unknown = room.invites[0];
  assert.ok(typeof guest === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  const history = ["spar", "course-wreck", "swim-0", "comb-2", "hook-1"];
  await pool.query("UPDATE voyages SET seed=1013904226,moves=$1 WHERE id=$2", [
    history,
    room.id,
  ]);
  const url = base + "/" + room.id;
  const read = (token: string) =>
    fetch(url, { headers: { Authorization: "Bearer " + token } }).then(
      readSnapshot,
    );
  const request = (
    token: string,
    endpoint: string,
    method: string,
    body: object,
  ) =>
    fetch(url + "/" + endpoint, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  const before = await read(host);
  const friend = await read(guest);
  assert.ok(isSnapshot(before) && isSnapshot(friend));
  assert.deepEqual(before.watch, friend.watch);
  assert.equal(before.watchActions["net-0"]?.courses?.surviving, 0);
  assert.equal(before.watchActions["net-0"]?.pending.length, 0);
  assert.ok((before.watchActions["float-0"]?.courses?.surviving ?? 0) > 0);
  assert.equal(Object.hasOwn(friend.watchActions, "net-0"), false);
  assert.deepEqual(friend.hands[0], []);
  const fatal = await readSnapshot(
    await request(host, "moves", "POST", {
      expectedRevision: history.length,
      moveId: "net-0",
    }),
  );
  assert.ok(isSnapshot(fatal));
  assert.equal(fatal.phase, "event");
  assert.equal(fatal.watch?.courses?.surviving, 0);
  assert.deepEqual(fatal.watch, (await read(guest)).watch);
  const route = fatal.event?.routes[0];
  assert.ok(route);
  const flag = await readSnapshot(
    await request(guest, "route-recommendation", "PUT", {
      expectedRevision: fatal.revision,
      routeId: route.id,
    }),
  );
  assert.ok(isSnapshot(flag));
  assert.equal(flag.revision, fatal.revision);
  assert.equal(flag.phase, "event");
  assert.equal(flag.routeRecommendations[1], route.id);
  assert.equal(
    (
      await request(guest, "moves", "POST", {
        expectedRevision: fatal.revision,
        moveId: route.id,
      })
    ).status,
    422,
  );
  const lost = await readSnapshot(
    await request(host, "moves", "POST", {
      expectedRevision: fatal.revision,
      moveId: route.id,
    }),
  );
  assert.equal(lost.phase, "lost");
});

await test("boarding flags are public position and target intentions, not assignments or private hands", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const room = await readSnapshot(
    await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players: 3 }),
    }),
  );
  assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
  const guest: unknown = room.invites[0],
    third: unknown = room.invites[1];
  assert.ok(typeof guest === "string" && typeof third === "string");
  const pool = new Pool({ connectionString: databaseUrl });
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id=$1", [room.id]);
    } finally {
      await pool.end();
    }
  });
  await pool.query("UPDATE voyages SET seed=11,moves=$1 WHERE id=$2", [
    ["canvas", "course-refuge"],
    room.id,
  ]);
  const url = base + "/" + room.id;
  const read = async (token: string) => {
    const s = await fetch(url, {
      headers: { Authorization: "Bearer " + token },
    }).then(readSnapshot);
    assert.ok(isSnapshot(s));
    return s;
  };
  const send = (
    token: string,
    endpoint: string,
    method: string,
    body: object,
  ) =>
    fetch(url + "/" + endpoint, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  const flag = (
    token: string,
    signal: string | null,
    position = "either",
    target: number | null = null,
    phase = "board",
  ) =>
    send(token, "signal", "PUT", { tide: 1, phase, signal, position, target });
  const before = await read(room.token);
  assert.equal(before.phase, "board");
  assert.equal((await flag(guest, "warm", "raft", 2)).status, 200);
  const shared = await read(room.token);
  assert.deepEqual(shared.intentions[1], {
    signal: "warm",
    position: "raft",
    target: 2,
  });
  assert.equal(shared.signals[1], "warm");
  assert.equal(shared.revision, before.revision);
  assert.deepEqual(shared.volunteers, []);
  assert.deepEqual(shared.hands[1], []);
  assert.deepEqual(shared.choices, before.choices);
  assert.deepEqual((await read(third)).intentions, shared.intentions);
  assert.equal((await flag(guest, "guard", "raft", 2)).status, 422);
  assert.equal((await flag(guest, null)).status, 200);
  assert.equal((await read(room.token)).intentions[1], null);
  assert.equal((await flag(guest, "warm", "raft", 2)).status, 200);
  assert.equal((await flag(third, "counter", "water")).status, 200);
  assert.equal(
    (
      await send(room.token, "moves", "POST", {
        expectedRevision: before.revision,
        moveId: "swim-2",
      })
    ).status,
    200,
  );
  const assigned = await read(guest);
  assert.deepEqual(assigned.intentions[1], {
    signal: "warm",
    position: "raft",
    target: 2,
  });
  assert.deepEqual(assigned.intentions[2], {
    signal: "counter",
    position: "water",
    target: null,
  });
  assert.equal((await flag(guest, "warm", "raft", 2)).status, 409);
  assert.equal((await flag(guest, "warm", "water", 2, "cards")).status, 422);
  assert.equal(
    (
      await send(guest, "moves", "POST", {
        expectedRevision: assigned.revision,
        moveId: assigned.choices[0]?.id,
      })
    ).status,
    200,
  );
  assert.equal((await read(room.token)).intentions[1], null);
  // A later boarding still has the previous watch's acted seats. The
  // new watch may accept plans, but the other player's hand stays private.
  const scoutHistory =
    "spar course-wreck swim-0 lantern-0 patch-1 lull-2 dive swim-2 glass-0 hatch-1 float-2 dive swim-1 feed-0-2 mitts-1 patch-2 haul-locker rig-screen swim-0 wrap-0 seam-1 kettle-2 cut-gear sever-net swim-2 line-0 patch-1 feed-2-0 dive".split(
      " ",
    );
  await pool.query(
    "UPDATE voyages SET seed=3,moves=$1,crew_signals='{}' WHERE id=$2",
    [scoutHistory, room.id],
  );
  const late = await read(room.token);
  assert.equal(late.phase, "board");
  assert.equal(late.tide, 6);
  assert.deepEqual(late.channelScouts, []);
  assert.deepEqual((await read(guest)).channelScouts, [1]);
  assert.deepEqual((await read(third)).channelScouts, []);
  assert.equal(
    (
      await send(guest, "signal", "PUT", {
        tide: 6,
        phase: "board",
        signal: "counter",
        position: "water",
        target: null,
      })
    ).status,
    200,
  );
  assert.deepEqual((await read(room.token)).intentions[1], {
    signal: "counter",
    position: "water",
    target: null,
  });
});

await test("explicit same-deal and fresh-deal room retries require friends to join and preserve the report", async (t) => {
  let server = await launch(t);
  const pool = new Pool({ connectionString: databaseUrl });
  const rooms: string[] = [];
  t.after(async () => {
    try {
      for (const id of rooms)
        await pool.query(
          "DELETE FROM voyages WHERE id=$1 OR previous_voyage=$1",
          [id],
        );
    } finally {
      await pool.end();
    }
  });
  for (const mode of ["retry", "fresh"] as const) {
    const base = () => server.address + "/api/voyages";
    const created = await readSnapshot(
      await fetch(base(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ players: 2, challengeId: "ironbound" }),
      }),
    );
    assert.ok(typeof created.token === "string");
    const host = created.token;
    assert.ok(Array.isArray(created.invites));
    const guest: unknown = created.invites[0];
    assert.ok(typeof guest === "string");
    rooms.push(created.id);
    const req = (
      id: string,
      token: string,
      action = "",
      method = "GET",
      body?: object,
    ) =>
      fetch(base() + "/" + id + action, {
        method,
        headers: {
          Authorization: "Bearer " + token,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    const version = 30;
    const seed = challengeSeed("ironbound", version);
    assert.ok(seed !== undefined);
    const run = sail(
      seed,
      profiles[1],
      mode === "retry" ? "cautious" : "random",
      { version, course: "course-wreck" },
    );
    assert.ok(run.state.phase === "won" || run.state.phase === "lost");
    assert.equal(
      (await req(created.id, host, "/rematch", "POST", { mode })).status,
      422,
    );
    await pool.query(
      "UPDATE voyages SET seed=$1, rules_version=$2, moves=$3, joined_mask=3 WHERE id=$4",
      [seed, version, run.history, created.id],
    );
    const archived = await readSnapshot(await req(created.id, guest));
    assert.equal(archived.phase, run.state.phase);
    assert.equal(
      (await req(created.id, guest, "/rematch", "POST", { mode })).status,
      403,
    );
    assert.equal(
      (await req(created.id, host, "/rematch", "POST", { mode: "invalid" }))
        .status,
      400,
    );
    const competing = await Promise.all([
      req(created.id, host, "/rematch", "POST", { mode }),
      req(created.id, host, "/rematch", "POST", { mode }),
    ]);
    assert.deepEqual(
      competing.map((r) => r.status),
      [200, 200],
    );
    const next: unknown = await competing[0].json();
    assert.ok(isRecord(next) && typeof next.id === "string");
    assert.deepEqual(await competing[1].json(), next);
    assert.equal(next.mode, mode);
    assert.equal(
      (
        await req(created.id, host, "/rematch", "POST", {
          mode: mode === "retry" ? "fresh" : "retry",
        })
      ).status,
      409,
    );
    const old = await readSnapshot(await req(created.id, guest));
    assert.deepEqual(old, {
      ...archived,
      rematchId: next.id,
      rematchMode: mode,
    });
    const hostLobby = await readSnapshot(await req(next.id, host));
    assert.equal(hostLobby.departureMode, mode);
    assert.equal(hostLobby.crewLaunched, false);
    assert.deepEqual(hostLobby.joinedSeats, [0]);
    assert.equal(
      hostLobby.rulesVersion,
      mode === "retry" ? version : rulesVersion,
    );
    assert.equal(
      hostLobby.challengeId,
      mode === "retry" ? "ironbound" : undefined,
    );
    assert.deepEqual(hostLobby.roster, archived.roster);
    assert.equal(hostLobby.revision, 0);
    assert.equal(hostLobby.tideResult, null);
    assert.deepEqual(hostLobby.acted, []);
    assert.deepEqual(hostLobby.plays, []);
    assert.deepEqual(hostLobby.volunteers, []);
    assert.deepEqual(hostLobby.signals, [null, null, null]);
    assert.equal((await req(next.id, host, "/launch", "PUT")).status, 409);
    if (mode === "retry")
      assert.equal(
        (
          await req(next.id, host, "/character", "PUT", {
            seat: 0,
            character: "ivo",
            expectedCrewRevision: hostLobby.crewRevision,
          })
        ).status,
        409,
      );
    const actual = await pool.query<{ seed: string; rules_version: number }>(
      "SELECT seed,rules_version FROM voyages WHERE id=$1",
      [next.id],
    );
    const nextSeed = Number(actual.rows[0]?.seed);
    assert.equal(nextSeed === seed, mode === "retry");
    assert.ok(isSnapshot(hostLobby));
    const expected = start(nextSeed, hostLobby.rulesVersion, hostLobby.roster);
    assert.deepEqual(hostLobby.crew, expected.crew);
    assert.equal(hostLobby.hull, expected.hull);
    const joined = await readSnapshot(
      await req(next.id, guest, "/seat", "PUT"),
    );
    assert.deepEqual(joined.joinedSeats, [0, 1]);
    await server.stop();
    server = await launch(t);
    const rejoined = await readSnapshot(
      await req(next.id, guest, "/seat", "PUT"),
    );
    assert.deepEqual(rejoined, joined);
    const launched = await readSnapshot(
      await req(next.id, host, "/launch", "PUT"),
    );
    assert.equal(launched.crewLaunched, true);
    assert.deepEqual(launched.choices, seatMoves(expected, 0, 2));
    assert.equal(
      (await readSnapshot(await req(created.id, host))).phase,
      archived.phase,
    );
  }
});

await test("complete rules-34 acceptance histories settle through the authenticated room API without exposing other hands", async (t) => {
  const server = await launch(t);
  const base = server.address + "/api/voyages";
  const pool = new Pool({ connectionString: databaseUrl });
  const created: string[] = [];
  t.after(async () => {
    try {
      await pool.query("DELETE FROM voyages WHERE id = ANY($1::uuid[])", [
        created,
      ]);
    } finally {
      await pool.end();
    }
  });
  const cases = Object.entries({
    ...currentTerminalReplays,
    ...currentCharterReplays,
  });
  const phases = new Set<Voyage["phase"]>();
  for (const [key, f] of cases) {
    const challengeId = "challengeId" in f ? f.challengeId : undefined;
    const room = await readSnapshot(
      await fetch(base, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ players: 3, prepareCrew: true, challengeId }),
      }),
    );
    created.push(room.id);
    assert.ok(typeof room.token === "string" && Array.isArray(room.invites));
    const invites: unknown[] = room.invites;
    const tokens = [room.token, ...invites];
    assert.equal(tokens.length, 3);
    assert.ok(tokens.every((token) => typeof token === "string"));
    const url = base + "/" + room.id;
    const auth = (seat: number) => {
      const token = tokens[seat];
      assert.equal(typeof token, "string");
      return { Authorization: "Bearer " + token };
    };
    // Seed and version only. Every subsequent move goes through real room
    // authority, revision checking, persistence and the public projection.
    await pool.query(
      "UPDATE voyages SET seed=$1, rules_version=$2 WHERE id=$3",
      [f.seed, f.rulesVersion, room.id],
    );
    let expected = start(f.seed, f.rulesVersion);
    const verify = (value: Snapshot, seat: number, revision: number) => {
      assert.ok(isSnapshot(value), key);
      assert.equal(value.revision, revision, key);
      assert.equal(value.seat, seat, key);
      assert.equal(value.rulesVersion, f.rulesVersion, key);
      assert.equal(value.phase, expected.phase, key);
      assert.equal(value.hull, expected.hull, key);
      assert.deepEqual(value.crew, expected.crew, key);
      assert.equal(value.channelMarked, expected.channelMarked, key);
      assert.deepEqual(value.tideResult, expected.tideResult, key);
      assert.deepEqual(value.watchHistory, expected.watchHistory ?? [], key);
      assert.deepEqual(value.choices, seatMoves(expected, seat, 3), key);
      assert.deepEqual(
        value.hands,
        expected.crew.map((_, i) =>
          i === seat ? handPreview(expected.deck, i) : [],
        ),
        key,
      );
      const view = projectGame({
        state: start(f.seed, f.rulesVersion),
        shared: value,
        online: true,
        setup: false,
        resume: false,
        busy: false,
        error: "",
        notice: "",
      });
      assert.equal(view.mode, expected.phase, key);
      assert.deepEqual(view.moves, value.choices, key);
      assert.deepEqual(view.routes, previewRoutes(expected), key);
      assert.deepEqual(view.watchHistory, value.watchHistory, key);
      return view;
    };
    const read = async (seat: number) => {
      const response = await fetch(url, { headers: auth(seat) });
      assert.equal(response.status, 200, key);
      return readSnapshot(response);
    };
    for (const seat of [1, 2]) {
      const joined = await fetch(url + "/seat", {
        method: "PUT",
        headers: auth(seat),
      });
      assert.equal(joined.status, 200, key);
    }
    const launched = await fetch(url + "/launch", {
      method: "PUT",
      headers: auth(0),
    });
    assert.equal(launched.status, 200, key);
    assert.deepEqual(
      (await readSnapshot(launched)).joinedSeats,
      [0, 1, 2],
      key,
    );

    for (const [revision, moveId] of f.history.entries()) {
      phases.add(expected.phase);
      const move = moves(expected).find((m) => m.id === moveId);
      assert.ok(move, key + " · " + moveId);
      const owner = move.actor ?? courseSeat(expected, 3);
      const before = await read(owner);
      verify(before, owner, revision);
      assert.ok(
        before.choices.some((m) => m.id === moveId),
        key,
      );
      // A guest sees the same consequences but not another seat's authority.
      if (expected.phase === "event" || expected.phase === "recover") {
        for (const seat of [0, 1, 2].filter((i) => i !== owner)) {
          const other = await read(seat);
          verify(other, seat, revision);
          assert.ok(!other.choices.some((m) => m.id === moveId), key);
        }
      }
      const response = await fetch(url + "/moves", {
        method: "POST",
        headers: { ...auth(owner), "Content-Type": "application/json" },
        body: JSON.stringify({ expectedRevision: revision, moveId }),
      });
      assert.equal(response.status, 200, key + " · " + moveId);
      expected = play(expected, moveId);
      verify(await readSnapshot(response), owner, revision + 1);
    }
    for (const seat of [0, 1, 2]) {
      const view = verify(await read(seat), seat, f.history.length);
      assert.equal(view.mode, f.expected.phase, key);
      assert.equal(view.hull, f.expected.hull, key);
      assert.deepEqual(
        view.crew.map((p) => p.cold),
        f.expected.cold,
        key,
      );
      assert.deepEqual(
        view.crew.map((p) => p.ration),
        f.expected.food,
        key,
      );
      assert.equal(view.result?.route.kind, f.expected.route, key);
      assert.deepEqual(view.moves, [], key);
      assert.ok(view.report, key);
      assert.equal(view.report.challengeId, challengeId, key);
      assert.equal(view.report.choice, expected.tideResult?.choice, key);
    }
  }
  assert.deepEqual([...phases].toSorted(), [
    "board",
    "cards",
    "chart",
    "event",
    "recover",
    "salvage",
  ]);
});
