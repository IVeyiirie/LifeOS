// public/sw.js — Manual service worker for Life OS PWA
// Cache strategies implemented without Workbox (Turbopack-compatible)

const STATIC_CACHE = "life-os-static-v2";
const NAV_CACHE = "life-os-nav-v2";
const ASSET_CACHE = "life-os-assets-v2";
const API_CACHE = "life-os-api-v2";

// Assets to pre-cache on install (critical boot path)
const PRECACHE_URLS = [
  "/",
  "/dashboard",
  "/dashboard/notes",
  "/dashboard/habits",
  "/dashboard/flashcards/review",
  "/dashboard/journal",
];

// Install: pre-cache critical pages
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch(() => {
        // Individual URLs may fail — that's ok for install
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

// Fetch: strategy routing
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Same-origin only — skip third-party (fonts, analytics, etc.)
  if (url.origin !== self.location.origin) return;

  // Service worker script itself — never cache
  if (url.pathname === "/sw.js") return;

  // API requests — stale-while-revalidate for read-only GET endpoints
  if (url.pathname.startsWith("/api/")) {
    if (request.method === "GET" && isCacheableApi(url.pathname)) {
      event.respondWith(staleWhileRevalidate(request, API_CACHE));
      return;
    }
    event.respondWith(fetch(request).catch(() => {
      return cachedApiFallback(request, API_CACHE);
    }));
    return;
  }

  // Next.js static assets (JS/CSS) — cache-first
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request, ASSET_CACHE));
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

/**
 * Cache-First strategy: respond from cache if available, otherwise fetch and cache.
 */
async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    return new Response("Offline", { status: 503 });
  }
}

/**
 * Network-First strategy: try network, fall back to cache.
 */
async function networkFirst(request, cacheName) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;

    // If it's a navigation and no cached page, show a basic offline page
    if (request.mode === "navigate") {
      return new Response(
        `<!DOCTYPE html>
        <html>
          <head><title>Offline — Life OS</title>
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #09090b; color: #fafafa; }
            .card { text-align: center; padding: 2rem; }
            h1 { font-size: 1.5rem; margin-bottom: 0.5rem; }
            p { color: #a1a1aa; }
          </style>
          </head>
          <body>
            <div class="card">
              <h1>Life OS</h1>
              <p>You're offline. Your notes are safe on your device.</p>
              <p style="font-size: 0.875rem; margin-top: 1rem;">Connect to the internet to sync and use AI features.</p>
            </div>
          </body>
        </html>`,
        {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }
      );
    }

    return new Response("Offline", { status: 503 });
  }
}

function isCacheableApi(pathname) {
  return (
    pathname === "/api/notes" ||
    pathname === "/api/habits" ||
    pathname === "/api/goals" ||
    pathname === "/api/tasks" ||
    pathname.startsWith("/api/flashcards") ||
    pathname === "/api/health"
  );
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkFetch = fetch(request)
    .then((response) => {
      if (response.ok) {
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

  return new Response(JSON.stringify({ error: "Offline" }), {
    status: 503,
    headers: { "Content-Type": "application/json" },
  });
}

async function cachedApiFallback(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  return new Response(JSON.stringify({ error: "Offline" }), {
    status: 503,
    headers: { "Content-Type": "application/json" },
  });
}
