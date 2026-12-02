const CACHE = 'form-v3';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const scope = new URL(self.registration.scope);

self.addEventListener('install', event => {
  const requests = FILES.map(file => new Request(new URL(file, scope), {cache: 'reload'}));
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(requests)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('form-') && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request, {cache: 'no-cache'});
        if (response.ok && [scope.pathname, scope.pathname + 'index.html'].includes(url.pathname)) {
          await cache.put(scope.href, response.clone());
        }
        return response;
      } catch {
        return await cache.match(scope.href) || Response.error();
      }
    })());
    return;
  }

  event.respondWith(caches.open(CACHE).then(async cache => await cache.match(request) || fetch(request)));
});
