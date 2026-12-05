const CACHE_NAME = 'enigma-v1'
const ASSETS = ['/','/static/index.html','/static/app.js','/static/styles.css','/static/manifest.json']

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)))
})

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)))
})
