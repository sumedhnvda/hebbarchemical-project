const CACHE_NAME = 'hebbar-chem-v31';
const APP_SHELL_PATHS = new Set([
  './',
  './index.html',
  './styles.css',
  './app.js',
  './translations.js'
].map((asset) => new URL(asset, self.location).pathname));
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=31',
  './app.js?v=31',
  './translations.js?v=31',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/header-logo.png'
];

// ── INSTALL: pre-cache every asset immediately ──
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())   // activate new SW straight away
  );
});

// ── ACTIVATE: wipe all old caches so stale files are gone ──
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())  // take control of all open tabs immediately
  );
});

// ── FETCH: Network-first app shell with offline fallback ──
// The latest HTML/CSS/JS is used whenever a connection is available.
// The precached shell is used automatically when the device is offline.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      (() => {
        const requestUrl = new URL(event.request.url);
        const isAppShell = requestUrl.origin === self.location.origin &&
          APP_SHELL_PATHS.has(requestUrl.pathname);

        if (isAppShell) {
          return fetch(event.request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                cache.put(event.request, networkResponse.clone());
              }
              return networkResponse;
            })
            .catch(() => cache.match(event.request, { ignoreSearch: true })
              .then((cachedResponse) => cachedResponse || Response.error()));
        }

        return cache.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          return fetch(event.request).then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
          }).catch(() => Response.error());
        });
      })()
    )
  );
});
