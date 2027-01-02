// Change the version number whenever any file changes, so phones fetch the new copy.
const VERSION = 'kichwani-3';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'kadi.txt', 'manifest.webmanifest',
  'regular.ttf', 'bold.ttf', 'icon-180.png', 'icon-512.png',
  'd_vyakula.png', 'd_maisha.png', 'd_maeneo.png', 'd_mastaa.png', 'd_mpira.png', 'd_igiza.png',
  'd_mapenzi.png', 'd_wakubwa.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(reply => {
    if (reply.ok) { const copy = reply.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return reply;
  }).catch(() => caches.match(e.request, {ignoreSearch: true})));
});
