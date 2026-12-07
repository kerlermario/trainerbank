// Service Worker: alle App-Dateien beim Installieren cachen, danach komplett offline.
// Bei jeder Änderung an der App VERSION hochzählen. Die App zeigt dann "Neue Version verfügbar".
const VERSION = 'trainerbank-neu-1';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/model.js', './js/store.js', './js/ui.js', './js/pitch.js', './js/csv.js', './js/report.js',
  './js/views/spiel.js', './js/views/spiele.js', './js/views/kader.js', './js/views/taktik.js', './js/views/statistik.js', './js/views/mehr.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('trainerbank-neu-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

// Cache zuerst (schnell und offline), Seitenaufrufe fallen auf index.html zurück.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); }
    catch (err) { if (req.mode === 'navigate') return c.match('./index.html'); throw err; }
  }));
});
