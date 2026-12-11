/* global self, caches, fetch, URL, Response */
// Service worker of the web (PWA) build. Written by hand, no Workbox.
// vite.web.config.ts fills in the version and the file list at build time.
//
// - Install: download every file of this build, so the app opens offline right away.
//   `cache: 'reload'` skips the browser's HTTP cache (GitHub Pages keeps files 10 min), so a
//   new version never precaches the old index.html.
// - Update: a new version waits until the page says "skipWaiting" (the user tapped Update in
//   the app, platform/pwa.ts). Taking over by itself would delete the old cache under a page
//   that still runs the old version (its lazy-loaded files would then fail).
// - Pages: network first (picks up a new version), cached index.html when offline.
// - Other files of this site: cache first (Vite file names contain a content hash).
//   ignoreVary: module scripts are requested with an Origin header, the precache without.
// - Other sites (config.json, Apps Script, Google sign-in): never touched.
// - Study reminders (platform/reminders.ts) are shown from here; a click focuses the app and
//   opens its Notices page.

const VERSION = '1.2.0-mxisgy7l'
const CACHE = `srs-vocab-pro-${VERSION}`
const PRECACHE = [
  "./",
  "./assets/index-BtaFN0di.js",
  "./assets/ankiLoader-CRWMDNdZ.js",
  "./assets/en_GB-jxEncEef.js",
  "./assets/phonemeWeb-DZdHA0ub.js",
  "./assets/web-DtJ4v-tJ.js",
  "./assets/xlsx-DR4W_luh.js",
  "./assets/index-CKSFW_Rn.css",
  "./manifest.webmanifest",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' }))))
  )
})

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') void self.skipWaiting()
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const client = clients[0]
      if (!client) return self.clients.openWindow(self.registration.scope)
      client.postMessage('open-notices')
      return client.focus()
    })
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('srs-vocab-pro-') && key !== CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            void caches.open(CACHE).then((cache) => cache.put('./', copy))
          }
          return response
        })
        .catch(() =>
          caches
            .match('./', { cacheName: CACHE, ignoreVary: true })
            .then((cached) => cached || new Response('Offline', { status: 503 }))
        )
    )
    return
  }

  event.respondWith(
    caches.match(request, { cacheName: CACHE, ignoreVary: true }).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone()
            void caches.open(CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        })
    )
  )
})
