import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";

await test("offline routes stay within one Pages project and keep room URLs out of storage", async () => {
  const source = await readFile(
    new URL("../verification/offline/worker.ts", import.meta.url),
    "utf8",
  );
  const scope = "https://example.org/SeventhTide/";
  const prefix = "seventh-tide:" + scope + ":";
  const listeners = new Map<string, (event: unknown) => void>();
  const deleted: string[] = [];
  let captured: Request[] = [];
  runInNewContext(stripTypeScriptTypes(source), {
    URL,
    Request,
    buildId: "new",
    files: { "index.html": "sha256-a", "ledger.html": "sha256-b" },
    self: {
      registration: { scope },
      clients: { claim: () => Promise.resolve() },
      addEventListener: listeners.set.bind(listeners),
    },
    caches: {
      keys: () =>
        Promise.resolve([
          prefix + "new",
          prefix + "old",
          "seventh-tide:https://example.org/Other/:a",
          "other",
        ]),
      delete: (key: string) => deleted.push(key),
      open: async () => ({
        addAll: (files: Request[]) => {
          captured = files;
        },
        match: async (url: string) => url,
      }),
    },
  });
  async function lifecycle(name: string) {
    let task: Promise<void> | undefined;
    listeners.get(name)?.({
      waitUntil: (work: Promise<void>) => {
        task = work;
      },
    });
    assert.ok(task);
    await task;
  }
  await lifecycle("install");
  assert.deepEqual(
    Array.from(captured, (r) => r.url),
    [scope + "index.html", scope + "ledger.html"],
  );
  assert.ok(captured.every((r) => r.integrity && r.cache === "reload"));
  await lifecycle("activate");
  assert.deepEqual(deleted, [prefix + "old"]);
  function lookup(url: string, method = "GET", mode = "navigate") {
    let result: Promise<string> | undefined;
    listeners.get("fetch")?.({
      request: { url, method, mode },
      respondWith: (value: Promise<string>) => {
        result = value;
      },
    });
    return result;
  }
  assert.equal(await lookup(scope + "?room=abc#private"), scope + "index.html");
  assert.equal(
    await lookup(scope + "ledger.html?room=abc"),
    scope + "ledger.html",
  );
  assert.equal(
    lookup(scope + "ledger.html?room=abc", "GET", "cors"),
    undefined,
  );
  assert.equal(lookup(scope + "index.html", "POST"), undefined);
  assert.equal(lookup(scope + "api/voyages"), undefined);
  assert.equal(lookup("https://elsewhere.org/SeventhTide/"), undefined);
});
