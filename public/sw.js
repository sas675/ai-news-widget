const CACHE = "ai-news-v2";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const isNews = new URL(req.url).pathname.endsWith("/news.json");
  // news.json and the page: network first, fall back to cache when offline.
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(isNews ? "news.json" : req, copy)); }
        return res;
      })
      .catch(() => caches.match(isNews ? "news.json" : req, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const target = e.notification.data?.url || self.registration.scope;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      if (new URL(target).origin !== self.location.origin) return self.clients.openWindow(target);
      const existing = clients.find((client) => "focus" in client);
      if (existing) {
        return existing.navigate(target).then((client) => client?.focus());
      }
      return self.clients.openWindow(target);
    })
  );
});
