const CACHE = 'rebi-training-v6';
const SCOPE = self.registration.scope;
const APP_SHELL = ["./","./index.html","./manifest.json","./icon.svg"];
const ownsCache = name => name.startsWith('rebi-training-') || /^rebi-v[0-9]+$/.test(name);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(APP_SHELL.map(path => new Request(new URL(path, SCOPE), {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name !== CACHE && ownsCache(name)).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return;
  event.respondWith((async () => {
    let response;
    try {
      response = await fetch(request);
    } catch {
      const cache = await caches.open(CACHE);
      return (await cache.match(request))
        || (request.mode === 'navigate' && await cache.match(new URL('index.html', SCOPE)))
        || Response.error();
    }
    if (response.ok) {
      try {
        const cache = await caches.open(CACHE);
        await cache.put(request, response.clone());
      } catch {
        // A failed cache write must not interrupt online use.
      }
    }
    return response;
  })());
});
