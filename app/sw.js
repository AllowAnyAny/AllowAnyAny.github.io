// ThreatCast phone app: lets Android install it, and opens it without a connection.
// The app itself always comes from the network first (so a new version shows up on the next open);
// GitHub data is never cached here (the app keeps clips and thumbnails in its own cache, by content id).
const SHELL = 'tcs-shell-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('tcs-shell-') && k !== SHELL) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(e.request);
      if (res.ok) (await caches.open(SHELL)).put(e.request, res.clone());
      return res;
    } catch {
      const hit = await caches.match(e.request, { ignoreSearch: true });
      return hit || caches.match('./index.html');
    }
  })());
});
