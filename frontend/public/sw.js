const CACHE = "smartify-offline-v1";
const OFFLINE_URL = "/offline.html";
const LOGO_URL = "/logo_smartify.svg";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([OFFLINE_URL, LOGO_URL].map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function fetchOrCached(request, cachedUrl) {
  try {
    return await fetch(request);
  } catch (error) {
    const cached = await caches.match(cachedUrl);
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  if (request.mode === "navigate") {
    event.respondWith(fetchOrCached(request, OFFLINE_URL));
    return;
  }

  const url = new URL(request.url);
  if (url.origin === self.location.origin && url.pathname === LOGO_URL) {
    event.respondWith(fetchOrCached(request, LOGO_URL));
  }
});
