const cacheName = 'meteo-almeria-shell-v1';
const shell = ['./', './styles.css', './app.mjs', './forecast.mjs'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell)));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('meteo-almeria-shell-') && key !== cacheName)
    .map(key => caches.delete(key)))));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !shell.some(path => new URL(path, self.registration.scope).href === request.url)) return;
  event.respondWith(fetch(request).then(response => {
    if (!response.ok) return response;
    const saved = response.clone();
    event.waitUntil(caches.open(cacheName).then(cache => cache.put(request, saved)));
    return response;
  }).catch(async () => (await caches.match(request)) ?? Response.error()));
});
