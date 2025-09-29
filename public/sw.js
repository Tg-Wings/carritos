const CACHE_NAME = "carritos-amor-v1"
const urlsToCache = [
  "/",
  "/manifest.json",
  "/sprites/player-car-topdown.jpg",
  "/sprites/red-enemy-topdown.jpg",
  "/sprites/blue-enemy-topdown.jpg",
  "/sprites/trophy-clear.jpg",
  "/images/road-texture.jpg",
  "/sprites/explosion-1.jpg",
  "/sprites/explosion-2.jpg",
  "/sprites/explosion-3.jpg",
]

// Install event
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache)
    }),
  )
})

// Fetch event
self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      // Return cached version or fetch from network
      return response || fetch(event.request)
    }),
  )
})

// Activate event
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName)
          }
        }),
      )
    }),
  )
})
