// public/sw.js — Manual service worker for Life OS PWA
// Cache strategies implemented without Workbox (Turbopack-compatible)

const STATIC_CACHE = "life-os-static-v6";
const NAV_CACHE = "life-os-nav-v6";
const ASSET_CACHE = "life-os-assets-v6";
const API_CACHE = "life-os-api-v6";

const FETCH_TIMEOUT_MS = 15_000;

/** Agent + AI routes can run 30–120s (tool rounds, web search, streaming). */
const BYPASS_SW_PREFIXES = ["/api/agent/", "/api/ai/"];

const PRECACHE_URLS = [
  "/",
  "/dashboard",
  "/dashboard/tasks",
  "/dashboard/habits",
  "/dashboard/calendar",
  "/dashboard/notes",
  "/dashboard/notes/new",
  "/dashboard/journal",
  "/dashboard/review",
  "/dashboard/inbox",
  "/dashboard/settings",
];

// Install: pre-cache critical pages
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch(() => {
        console.warn("SW: Some precache URLs failed");
      });
    })
  );
  self.skipWaiting();
});

// Activate: clean up old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => {
            return (
              key !== STATIC_CACHE &&
              key !== NAV_CACHE &&
              key !== ASSET_CACHE &&
              key !== API_CACHE
            );
          })
          .map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Allow the app to trigger an immediate SW update
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// Fetch: strategy routing
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Same-origin only — skip third-party (fonts, analytics, etc.)
  if (url.origin !== self.location.origin) return;

  // Service worker script itself — never cache
  if (url.pathname === "/sw.js") return;

  // Long-running / streaming APIs — pass through to network (no SW timeout)
  if (BYPASS_SW_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    return;
  }

  // Health + mutations — always hit network (never show stale offline state)
  if (
    url.pathname === "/api/health" ||
    request.method !== "GET"
  ) {
    event.respondWith(
      fetchWithTimeout(request).catch(() => networkErrorResponse(request))
    );
    return;
  }

  // API requests — stale-while-revalidate for read-only GET endpoints
  if (url.pathname.startsWith("/api/")) {
    if (isCacheableApi(url.pathname)) {
      event.respondWith(staleWhileRevalidate(request, API_CACHE));
      return;
    }
    event.respondWith(
      fetchWithTimeout(request).catch(() => cachedApiFallback(request, API_CACHE))
    );
    return;
  }

  // Next.js static assets (JS/CSS) — network-first so deploys pick up new chunks
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(networkFirst(request, ASSET_CACHE));
    return;
  }

  // Static assets from public/ (icons, images) — cache-first
  if (
    url.pathname.startsWith("/icon-") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".ico")
  ) {
    event.respondWith(cacheFirst(request, ASSET_CACHE));
    return;
  }

  // Navigation requests — network-first with fallback to cache
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, NAV_CACHE));
    return;
  }

  // Everything else — network-first
  event.respondWith(networkFirst(request, STATIC_CACHE));
});

function fetchWithTimeout(request, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

function isCacheableResponse(response) {
  return response && response.ok;
}

/**
 * Cache-First strategy: respond from cache if available, otherwise fetch and cache.
 */
async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetchWithTimeout(request);
    if (isCacheableResponse(response)) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    return networkErrorResponse(request);
  }
}

/**
 * Network-First strategy: try network, fall back to cache.
 */
async function networkFirst(request, cacheName) {
  try {
    const response = await fetchWithTimeout(request);
    if (isCacheableResponse(response)) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;

    if (request.mode === "navigate") {
      return offlineNavigationResponse();
    }

    return new Response("Offline", { status: 503 });
  }
}

function offlineNavigationResponse() {
  return caches.open(NAV_CACHE).then(async (cache) => {
    for (const path of ["/dashboard", "/"]) {
      const cached = await cache.match(path);
      if (cached) return cached;
    }
    return new Response(
    `<!DOCTYPE html>
        <html>
          <head><title>Reconnecting — Life OS</title>
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <meta http-equiv="refresh" content="5">
          <style>
            body { font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #09090b; color: #fafafa; }
            .card { text-align: center; padding: 2rem; max-width: 24rem; }
            h1 { font-size: 1.5rem; margin-bottom: 0.5rem; }
            p { color: #a1a1aa; line-height: 1.5; }
            button { margin-top: 1.25rem; padding: 0.5rem 1rem; border-radius: 0.5rem; border: 1px solid #3f3f46; background: #18181b; color: #fafafa; cursor: pointer; }
          </style>
          </head>
          <body>
            <div class="card">
              <h1>Life OS</h1>
              <p>Can't reach the server right now. Retrying in a few seconds…</p>
              <p style="font-size: 0.875rem; margin-top: 1rem;">If this persists, the app may have been idle a long time — try reloading.</p>
              <button onclick="location.reload()">Reload now</button>
            </div>
          </body>
        </html>`,
      {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }
    );
  });
}

function networkErrorResponse(request) {
  if (request.mode === "navigate") {
    return offlineNavigationResponse();
  }
  return new Response(JSON.stringify({ error: "Server unreachable" }), {
    status: 503,
    headers: { "Content-Type": "application/json" },
  });
}

function isCacheableApi(pathname) {
  return (
    pathname === "/api/notes" ||
    pathname === "/api/habits" ||
    pathname === "/api/goals" ||
    pathname === "/api/tasks" ||
    pathname === "/api/calendar" ||
    pathname === "/api/day-engine" ||
    pathname.startsWith("/api/flashcards") ||
    pathname.startsWith("/api/notes/")
  );
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkFetch = fetchWithTimeout(request)
    .then((response) => {
      if (isCacheableResponse(response)) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    networkFetch.catch(() => {});
    return cached;
  }

  const response = await networkFetch;
  if (response) return response;

  return new Response(JSON.stringify({ error: "Server unreachable" }), {
    status: 503,
    headers: { "Content-Type": "application/json" },
  });
}

async function cachedApiFallback(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  return new Response(JSON.stringify({ error: "Server unreachable" }), {
    status: 503,
    headers: { "Content-Type": "application/json" },
  });
}
