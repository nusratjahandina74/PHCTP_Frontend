/* PHCTP service worker — enables PWA install + an offline app shell.
 * Deliberately lightweight: same-origin GET requests only, API calls bypassed.
 * Every respondWith() is guaranteed to resolve to a real Response, so a failed
 * or offline fetch can never throw "Failed to convert value to 'Response'". */
const CACHE = "phctp-v1";
const CORE = ["/", "/index.html", "/manifest.json"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// A guaranteed-valid Response used whenever neither the network nor the cache
// can supply a body. respondWith() must ALWAYS resolve to a Response.
const offlineResponse = (status = 503) =>
  new Response("Offline — please check your connection and try again.", {
    status,
    statusText: "Offline",
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only intercept SAFE, same-origin GET requests. Everything else (POST/PUT/
  // PATCH/DELETE, cross-origin, live API calls) is left to the browser so a
  // non-Response value can never be handed back to respondWith().
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Navigations: network-first, fall back to the cached app shell offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put("/index.html", copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches
            .match("/index.html")
            .then((cached) => cached || offlineResponse())
            .catch(() => offlineResponse())
        )
    );
    return;
  }

  // Static assets: cache-first, then network (and cache the result).
  event.respondWith(
    caches
      .match(request)
      .then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res && res.status === 200 && res.type === "basic") {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
            }
            return res;
          })
      )
      .catch(() => offlineResponse(504))
  );
});
