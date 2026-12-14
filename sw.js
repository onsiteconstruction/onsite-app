// Keeps the Onsite app on the phone so it opens with no signal.
const CACHE = 'onsite-v2';
const CORE = ['./', 'index.html', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.hostname.endsWith('script.google.com') || u.hostname.endsWith('script.googleusercontent.com')) return; // live data, never cached
  if (u.origin === location.origin) {
    // app shell: network first so updates arrive, cache when offline
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(ca => ca.put(req, c)); return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
    return;
  }
  // fonts, logo, PDF viewer: use the saved copy, refresh in the background
  e.respondWith(caches.open(CACHE).then(ca => ca.match(req).then(hit => {
    const net = fetch(req).then(r => { ca.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  })));
});
