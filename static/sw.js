const CACHE = "aether-atlas-v7.5";
const ASSETS = [
  "/",
  "/index.html",
  "/styles.css",
  "/app.js",
  "/chart.js",
  "/music.js",
  "/sequencer.js",
  "/audio-worker.js",
  "/manifest.json",
  "/icon.svg",
  "/ocean",
  "/sky",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith("aether-atlas-") && key !== CACHE).map((key) => caches.delete(key))),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== location.origin || !ASSETS.includes(url.pathname)) return;
  // Query strings contain personal seed phrases. Cache the shell only.
  event.respondWith(caches.match(url.pathname).then(cached => cached || fetch(event.request)));
});
