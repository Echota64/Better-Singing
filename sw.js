// Fresh files when online, saved copies when offline.
const PREFIX = 'better-singing-', CACHE = PREFIX + 'v2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'fonts/bricolage.woff2', 'fonts/figtree.woff2', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['app', 'audio', 'course', 'i18n', 'lane', 'pitch', 'songs', 'store', 'timeline', 'voice'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PREFIX) && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request);
      if (res.ok) e.waitUntil(cache.put(e.request, res.clone()));
      return res;
    } catch (err) {
      const hit = await cache.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await cache.match('index.html'));
      if (hit) return hit; throw err;
    }
  })());
});
