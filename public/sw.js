// Offline support: pages are network-first (so updates arrive), everything else cache-first.
// shortcut: old hashed assets are never evicted; bump CACHE to clear them if storage use matters.
const CACHE = 'typst-editor-v1'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('fetch', (e) => {
  const { request } = e
  const url = new URL(request.url)
  if (request.method !== 'GET') return
  if (url.origin !== location.origin && url.hostname !== 'cdn.jsdelivr.net') return

  const fromNetwork = () =>
    fetch(request).then((res) => {
      if (res.ok) {
        const copy = res.clone()
        caches.open(CACHE).then((c) => c.put(request, copy))
      }
      return res
    })

  e.respondWith(
    request.mode === 'navigate'
      ? fromNetwork().catch(() => caches.match(request).then((r) => r || caches.match('./')))
      : caches.match(request).then((r) => r || fromNetwork()),
  )
})
