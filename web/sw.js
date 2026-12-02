const CACHE_NAME = 'schedule-8a-v2';
const SHELL_FILES = [
  './',
  './index.html',
  './styles.css',
  './schedule-core.js',
  './app.js',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './data/8a.json',
  './data/schedule.json',
  './data/fallback-8a.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

async function respondWithCacheFlag(cachedResponse) {
  if (!cachedResponse) return null;
  const headers = new Headers(cachedResponse.headers);
  headers.set('X-Offline-Cache', '1');
  const body = await cachedResponse.arrayBuffer();
  return new Response(body, {
    status: cachedResponse.status,
    statusText: cachedResponse.statusText,
    headers
  });
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  // Network-first for JSON schedule data so updates arrive immediately when online,
  // and cleanly falls back to offline cache when disconnected.
  if (url.pathname.endsWith('.json')) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            const cleanUrl = new URL(event.request.url);
            cleanUrl.search = '';
            caches.open(CACHE_NAME).then((cache) => cache.put(cleanUrl.toString(), copy));
          }
          return res;
        })
        .catch(async () => {
          const cleanUrl = new URL(event.request.url);
          cleanUrl.search = '';
          const cached = (await caches.match(event.request)) || (await caches.match(cleanUrl.toString()));
          return respondWithCacheFlag(cached) || Response.error();
        })
    );
    return;
  }

  // Cache-first with background refresh for static shell
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
