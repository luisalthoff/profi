const CACHE_PREFIX = "profi-";
const CACHE_NAME = "profi-v1.0";
const ASSETS =
[
  "./",
  "index.html",
  "img/i192.png",
  "img/i512.png",
  "img/avulso.png",
  "img/day.png",
  "img/add.png",
  "img/agenda.png",
  "img/ajustes.png",
  "img/avulso.png",
  "img/cal.png",
  "img/clientes.png",
  "img/day.png",
  "img/fechamento.png",
  "img/foto.png",
  "img/i192.png",
  "img/i512.png",
  "img/imgBWAvulsa.png",
  "img/imgBWAjuda.png",
  "manifest.json"
];
  

self.addEventListener("install", (e) =>
{
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) =>
{
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) =>
{
  if (e.request.method !== "GET" || e.request.url.includes("supabase.co"))
    return;
  e.respondWith(
    fetch(e.request)
      .then((res) =>
      {
        if (res && res.status === 200)
        {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request)),
    );
});


/*
"css/agenda.css",
  "css/base.css",
  "css/views.css",
  "css/wheels.css",
  "js/app.js",
  "js/agenda.js",
  "js/clientes.js",
  "js/fechamento.js",
  "js/state.js",
  "js/supabase.js",
  "js/utils.js",
  
  */