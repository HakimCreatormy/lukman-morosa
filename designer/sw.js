// Morosa Designer v3 service worker: the app opens without internet after the first visit.
// Bump VERSION with every release so devices pick up the new files.
const VERSION = 'studio-3.0.0';
const SHELL = ['./', 'index.html', 'app.js', 'version.js', 'css/app.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'core/util.js', 'core/units.js', 'core/db.js', 'core/schema.js', 'core/defaults.js', 'core/store.js', 'core/migrate-v2.js', 'core/backup.js',
  'i18n/i18n.js', 'i18n/strings.js', 'help/help.js', 'help/topics.js',
  'ui/dialog.js', 'ui/fields.js', 'ui/drawing.js', 'ui/library.js', 'ui/design.js', 'ui/history.js', 'ui/notes.js', 'ui/standards.js', 'ui/settings.js'];
const CDN = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // Remove this app's older caches, and the cache of v2 when it lived at this address.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => (k.startsWith('studio-') && k !== VERSION) || k === 'designer-v2').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (url.pathname.includes('/designer/v2/')) return; // the old version has its own worker
    // Own files: network first so updates show at once, saved copy when offline.
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
  } else if (CDN.includes(url.hostname)) {
    // Fonts and libraries: saved once, reused after.
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    })));
  }
});
