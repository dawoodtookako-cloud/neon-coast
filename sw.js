// Keeps the app shell available with a weak signal. Map tiles, search and routes still need a connection.
const CACHE = 'neon-coast-2';
const SHELL = ['./', 'app.css', 'app.js', 'style.js', 'nav.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keep = (req, res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin === location.origin)
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => keep(e.request, r)).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./'))));
  else if (['cdn.jsdelivr.net', 'fonts.gstatic.com', 'fonts.googleapis.com'].includes(u.hostname) || u.pathname.startsWith('/fonts/'))
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(x => keep(e.request, x))));
});
