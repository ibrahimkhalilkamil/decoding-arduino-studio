const key = 'da-studio-6.5';
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) =>
        c.addAll([
          './index.html',
          './guide.js',
          './content.js',
          './host.js',
          './bd/uno.webp',
          './da192.png',
          './da512.png',
          './site.webmanifest',
        ]),
      ),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('da-studio-') && k !== key).map((k) => caches.delete(k))),
      ),
  ),
);
self.addEventListener('fetch', (e) => {
  const r = e.request,
    u = new URL(r.url);
  if (
    r.method !== 'GET' ||
    u.origin !== location.origin ||
    (!r.mode.includes('navigate') && !/\.(js|png|webp|jpg|webmanifest|svg)$/.test(u.pathname))
  )
    return;
  e.respondWith(
    (async () => {
      const c = await caches.open(key);
      try {
        const response = await fetch(r);
        if (response.ok && r.mode !== 'navigate') await c.put(r, response.clone());
        return response;
      } catch {
        return (await c.match(r.mode === 'navigate' ? './index.html' : r)) || Response.error();
      }
    })(),
  );
});
