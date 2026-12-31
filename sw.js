/* Service Worker básico – Control de Almacén (PWA) */
const CACHE_NAME = "almacen-cache-v1";
const APP_SHELL = ["/", "/index.html", "/manifest.json", "/icon.svg"];

// Instala: precarga el "shell" de la app para que sea instalable y abra offline
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

// Activa: limpia cachés antiguas
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Estrategia de fetch:
// - Navegaciones: red primero, caché como respaldo (offline)
// - Resto de peticiones same-origin: caché primero, red como respaldo
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const esNavegacion = request.mode === "navigate";
  const esLocal = new URL(request.url).origin === self.location.origin;

  if (esNavegacion) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copia = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copia));
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match("/index.html"))
        )
    );
    return;
  }

  if (esLocal) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            const copia = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copia));
            return response;
          })
      )
    );
  }
});
