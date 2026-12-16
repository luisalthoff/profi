const C = "v3";
oninstall = (e) => (skipWaiting(), e.waitUntil(caches.open(C).then((c) => c.addAll(["./", "manifest.json"]))));
onactivate = (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k)))));
onfetch = (e) => new URL(e.request.url).origin === location.origin && e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
