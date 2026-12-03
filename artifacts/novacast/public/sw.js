const CACHE_NAME = 'novacast-v4';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(['/']);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => {
      return Promise.all(
        names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Only cache GETs. POSTs (e.g. the AI coach) go straight to the network —
  // the Cache API can't store them and would throw.
  if (event.request.method !== 'GET') return;
  // Only the app's own files. Weather, maps and water data go straight to the
  // network: a saved copy of those would be stale (or missing) and could make
  // the weather look broken.
  if (new URL(event.request.url).origin !== self.location.origin) return;
  // Pages always ask the server for the newest version (never the phone's
  // HTTP cache), so a new release shows up on the next open.
  const req = event.request.mode === 'navigate' ? new Request(event.request.url, { cache: 'no-cache' }) : event.request;
  event.respondWith(
    fetch(req)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
