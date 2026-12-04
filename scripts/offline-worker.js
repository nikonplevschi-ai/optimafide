self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const [path, text] of Object.entries(documents)) {
      const mime = path.endsWith(".js") ? "application/javascript" : "text/html";
      await cache.put(path, new Response(text, {headers:{"Content-Type":mime + "; charset=utf-8","X-Robots-Tag":"noindex"}}));
    }
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("optima-public-") && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || url.search ||
      !Object.hasOwn(documents,url.pathname) ||
      (request.mode !== "navigate" && !url.pathname.endsWith(".js"))) return;
  event.respondWith(fetch(request,{cache:"no-store"}).catch(async () => {
    const cache = await caches.open(CACHE);
    return await cache.match(url.pathname) || Response.error();
  }));
});
