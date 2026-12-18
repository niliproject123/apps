const CACHE = "baby-monitor-25";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.all(["/", "/eng", "/manifest.json", "/eng/manifest.json", "/icon-192.png", "/house.js", "/night.js", "/music.js", "/tutorial.js", "/eng/house.js", "/eng/night.js", "/eng/tutorial.js", "/icon.svg"].map(u => c.add(u).catch(() => {}))))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
