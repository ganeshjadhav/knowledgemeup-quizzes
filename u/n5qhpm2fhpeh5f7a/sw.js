const CACHE = 'kmu-c2fbdfa6e0';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'manifest.json'])).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const cached = () => caches.match(r, {ignoreSearch: true}).then(m => m || (r.mode === 'navigate' && r.url.split(/[?#]/)[0] === new URL('./', self.registration.scope).href ? caches.match('./') : undefined));   // only the home address may fall back to the cached home: a quiz address must never show the home page
  const net = () => fetch(r, {cache: 'no-store'}).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); } return res; });
  const slow = () => Promise.race([net(), new Promise((_, no) => setTimeout(no, 6000))]);
  // a quiz page never changes once built: show the saved copy at once and refresh it in the background (a new build empties the cache).
  // Anything with a query string, or an explicit reload, still goes to the network first, so the Refresh bar and the launch update stay exact.
  const u = new URL(r.url), rel = u.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (/^(p\/)?\d{4}-\d{2}-\d{2}(-\d+)?\/$/.test(rel) && !u.search && r.cache !== 'reload' && r.cache !== 'no-store') {
    e.respondWith(caches.match(r).then(m => { if (m) { e.waitUntil(net().catch(() => {})); return m; } return slow().catch(() => net()); }));
    return;
  }
  e.respondWith(slow().catch(() => cached().then(m => m || net())));
});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || 'KnowledgeMeUp', {body: d.body || 'Your next quiz is ready.', icon: d.icon || '../../icons/icon-192.png', badge: '../../icons/icon-192.png', tag: 'kmu-daily', renotify: true, data: {url: d.url || './'}}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(ws => {
    for (const w of ws) { if (w.url === url && 'focus' in w) return w.focus(); }
    return self.clients.openWindow(url);
  }));
});
// build c2fbdfa6e0
