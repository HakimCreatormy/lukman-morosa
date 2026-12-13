// Morosa Designer service worker: the app opens with no internet.
// Bump VERSION on every release so phones pick up the new files.
const VERSION = 'designer-1.0.0';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'data/defaults.js', 'data/spec-schema.js', 'data/changelog.js',
  'lang/ms.js', 'lang/en.js',
  'js/core.js', 'js/engine.js', 'js/db.js', 'js/drawings.js', 'js/sketch.js', 'js/ui.js', 'js/print.js', 'js/app.js',
  'js/views/home.js', 'js/views/library.js', 'js/views/model.js', 'js/views/compare.js', 'js/views/notes.js',
  'js/views/calc.js', 'js/views/standards.js', 'js/views/more.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('designer-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Own files: network first so updates show, saved copy when offline.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
