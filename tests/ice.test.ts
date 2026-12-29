import assert from "node:assert/strict";
import test from "node:test";
import { iceServers } from "../web/peer/ice.ts";
import { ManualExchange } from "../web/peer/manual.ts";
await test("ICE keeps direct connectivity if credential issuance fails and only accepts authenticated relay URLs", async () => {
  const direct = await iceServers(undefined);
  const url = "https://example.org/turn";
  const server = {
    urls: [
      "turn:host.example.org:3478",
      "turns:host.example.org:443?transport=tcp",
    ],
    username: "short",
    credential: "temporary",
  };
  const servers = await iceServers(url, (_, info) => {
    assert.equal(info?.cache, "no-store");
    return Promise.resolve(
      Response.json({
        iceServers: [
          server,
          { ...server, urls: "https://bad" },
          { urls: server.urls },
        ],
      }),
    );
  });
  assert.deepEqual(servers, [...direct, server]);
  assert.deepEqual(
    await iceServers(url, () => Promise.reject(new Error("offline"))),
    direct,
  );
});
await test("manual offers reach only the requested seat", () => {
  const a = new ManualExchange(),
    b = new ManualExchange();
  const seen: string[] = [];
  b.listen("invite", (data) => seen.push(data));
  a.publish("other", "offer");
  assert.throws(() => b.take(a.code()));
  a.publish("invite", "offer");
  b.take(a.code());
  assert.deepEqual(seen, ["offer"]);
});

import worker from "../relay/worker.ts";
await test("the optional Worker refuses unknown origins and exhausted limits before issuing credentials", async () => {
  const options = {
    GAME_ORIGIN: "https://game.example",
    TURN_KEY_ID: "unused",
    TURN_KEY_API_TOKEN: "unused",
    LIMIT: { limit: () => Promise.resolve({ success: false }) },
  };
  for (const origin of ["https://other.example", options.GAME_ORIGIN]) {
    const response = await worker.fetch(
      new Request("https://relay.example/credentials", {
        method: "POST",
        headers: { origin, "CF-Connecting-IP": "192.0.2.1" },
      }),
      options,
    );
    assert.equal(response.status, origin === options.GAME_ORIGIN ? 429 : 403);
  }
});
