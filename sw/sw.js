/*
 * Keeps the app working offline. The build step fills in BUILD and FILES.
 *
 * This site shares sam-xec.github.io with other apps, so this worker only
 * answers requests under its own path and only touches `today-` caches.
 */
const BUILD = '__BUILD__';
const FILES = ['__FILES__'];
const PREFIX = 'today-shell-';
const CACHE = PREFIX + BUILD;
const SCOPE = self.registration.scope;
const INDEX = new URL('index.html', SCOPE).href;

async function saveFiles() {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES.map((file) => new Request(new URL(file, SCOPE), { cache: 'reload' })));
}

self.addEventListener('install', (event) => {
  event.waitUntil(saveFiles());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      const old = names.filter((name) => name.startsWith(PREFIX) && name !== CACHE);
      await Promise.all(old.map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

// The page sends this when the user taps "Update".
self.addEventListener('message', (event) => {
  if (event.data === 'today-update-now') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return;
  event.respondWith(answer(event));
});

async function answer(event) {
  const { request } = event;
  const cache = await caches.open(CACHE);
  const key = request.mode === 'navigate' ? INDEX : request;
  // ignoreVary: some servers send `Vary: Origin`, which would stop scripts matching.
  const saved = await cache.match(key, { ignoreSearch: true, ignoreVary: true });
  if (saved) return saved;

  const response = await fetch(request);
  // The saved files are gone (another app or the browser removed them): save them again.
  if (request.mode === 'navigate' && response.ok) {
    event.waitUntil(saveFiles().catch(() => undefined));
  }
  return response;
}
