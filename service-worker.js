const CACHE = 'shankar-calc-v1'; // change the number on every release
const FILES = ['./', 'index.html', 'style.css', 'parser.js', 'app.js', 'manifest.json', 'offline.html', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png'];
self.oninstall = e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
self.onactivate = e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('shankar-calc-') && n !== CACHE).map(n => caches.delete(n)))).then(() => clients.claim()));
self.onmessage = e => { if (e.data === 'skip') skipWaiting(); };
self.onfetch = e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async c =>
    await c.match(e.request, { ignoreSearch: true }) ||
    fetch(e.request).catch(() => e.request.mode === 'navigate' ? c.match('offline.html') : Response.error())));
};
