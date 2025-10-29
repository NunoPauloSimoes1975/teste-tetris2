const CACHE_NAME = 'tfa-ultimate-v1';
const FILES = ['/', '/index.html', '/style.css', '/game_ultimate.js', '/manifest.json', '/service-worker.js'];
self.addEventListener('install', e=>{ e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e=> e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e=> e.respondWith(caches.match(e.request).then(r=> r || fetch(e.request))));
