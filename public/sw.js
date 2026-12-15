const CACHE_NAME = 'luxlab-runtime-v1';

function scopePath(relativePath) {
  return new URL(relativePath, self.registration.scope).href;
}

self.addEventListener('install', (event) => {
  const staticUrls = [
    scopePath('./'),
    scopePath('./manifest.webmanifest'),
    scopePath('./icons/icon.svg'),
    scopePath('./icons/icon-192.png'),
    scopePath('./icons/icon-512.png'),
  ];
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(staticUrls)).catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const scopeBasePath = new URL(self.registration.scope).pathname;
  if (
    url.pathname.startsWith(`${scopeBasePath}assets/`) ||
    url.pathname.startsWith(`${scopeBasePath}icons/`)
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.match(scopePath('./'))),
    );
  }
});
