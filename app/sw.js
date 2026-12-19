// ThreatCast phone app: lets Android install it, and opens it without a connection.
// The app itself always comes from the network first (so a new version shows up on the next open);
// GitHub data is never cached here (the app keeps clips and thumbnails in its own cache, by content id).
const SHELL = 'tcs-shell-v3';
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

// Notifications sent by the PC (a video ready to post on TikTok, one waiting for review).
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'ThreatCast', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'ThreatCast', {
    body: d.body || '',
    icon: './icon-192.png',         // the colour logo, shown in the notification itself
    badge: './badge-96.png',        // status bar and header: Android shows only the shape, so a white logo on transparent
    tag: d.tag || undefined,
    renotify: !!d.tag,
    data: { tab: d.tab || 'post', id: d.id || null },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const tab = e.notification.data?.tab || 'post';
  const url = new URL(`./?tab=${encodeURIComponent(tab)}`, self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (w.url.startsWith(self.registration.scope)) { w.postMessage({ type: 'open-tab', tab }); return w.focus(); }
    }
    return self.clients.openWindow(url);
  })());
});
