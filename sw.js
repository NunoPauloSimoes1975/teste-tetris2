self.addEventListener('install', e=>{
  e.waitUntil(caches.open('tetris-cache-v1').then(cache=>cache.addAll(['/', '/index.html', '/app.js', '/styles.css', '/manifest.json'])));
  self.skipWaiting();
});
self.addEventListener('activate', e=>{ e.waitUntil(clients.claim()); });
self.addEventListener('fetch', e=>{ e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))); });
