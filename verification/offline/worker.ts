/// <reference lib="webworker" />
declare const files: Record<string, string>;
declare const buildId: string;
declare const self: ServiceWorkerGlobalScope;
// The Pages build prepends a map of relative asset names to integrity hashes.
const scope = self.registration.scope;
const prefix = "seventh-tide:" + scope + ":";
const version = prefix + buildId;
const assets = new Map(
  Object.entries(files).map(([name, hash]) => [
    new URL(name, scope).href,
    hash,
  ]),
);

self.addEventListener("install", (event) => {
  // A partial upload must not displace a playable version.
  event.waitUntil(
    caches
      .open(version)
      .then((cache) =>
        cache.addAll(
          Array.from(
            assets,
            ([url, integrity]) =>
              new Request(url, { cache: "reload", integrity }),
          ),
        ),
      ),
  );
});

// Wait for every tab using the previous version to close before activation.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((name) => name.startsWith(prefix) && name !== version)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (request.mode === "navigate") {
    url.search = "";
    url.hash = "";
    if (url.href === scope) url.pathname += "index.html";
  }
  if (!assets.has(url.href)) return;
  event.respondWith(
    caches
      .open(version)
      .then(async (cache) => (await cache.match(url.href)) ?? fetch(request)),
  );
});
