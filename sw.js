const C = "v5";
addEventListener("install", (e) => {
  skipWaiting();
  e.waitUntil(caches.open(C).then((c) => c.addAll(["./", "manifest.json"])));
});
addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k))))
      .then(() => clients.claim())
  );
});
addEventListener("fetch", (e) => {
  if (new URL(e.request.url).origin === location.origin) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
  }
});
