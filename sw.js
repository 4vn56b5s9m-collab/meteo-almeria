// Retire the previous worker and its app-shell caches on existing installs.
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith('meteo-almeria-shell-'))
      .map(key => caches.delete(key)));
    await self.registration.unregister();
  })());
});
