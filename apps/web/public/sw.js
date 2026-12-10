const cachePrefix = 'lockedin-offline-'
const cacheName = `${cachePrefix}v2`
const offlinePage = '/offline.html'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) =>
    cache.add(new Request(offlinePage, { cache: 'reload' }))
  ))
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys
      .filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
      .map((key) => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || request.mode !== 'navigate') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.pathname === '/api' || url.pathname.startsWith('/api/')) return

  // Keep authenticated pages, API traffic and writes out of Cache Storage.
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(cacheName)
    return await cache.match(offlinePage) ?? Response.error()
  }))
})
