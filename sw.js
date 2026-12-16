const C = "v1";
oninstall = (e) => e.waitUntil(caches.open(C).then((c) => c.addAll([".", "manifest.json"])));
onfetch = (e) => e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
