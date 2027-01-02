// Removes the old game that was saved at the website's main address.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  const names = await caches.keys();
  await Promise.all(names.filter(n => n.startsWith('kichwani') && n !== 'kichwani-3').map(n => caches.delete(n)));
  await self.registration.unregister();
  const pages = await self.clients.matchAll({type: 'window'});
  pages.forEach(page => page.navigate(page.url));
})()));
