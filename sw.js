const key = 'da-studio-6.5.2';
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) => (
        self.skipWaiting(),
        c.addAll([
          './index.html',
          './guide.js',
          './content.js',
          './host.js',
          './bd/uno.webp',
          './da192.png',
          './da512.png',
          './site.webmanifest',
        ])
      ))
      // نت ضعيف: التحديث يكتمل حتى لو لم تُحفظ كل الملفات للعمل بلا نت
      .catch(() => {}),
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
  // لوحة الإدارة تفتح من الخادم مباشرة، ولا تمر من هنا
  if (r.mode === 'navigate' && !/\/(index\.html)?$/.test(u.pathname)) return;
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
        const old = await c.match(r.mode === 'navigate' ? './index.html' : r);
        if (old || r.mode !== 'navigate') return old || Response.error();
        return new Response(
          '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>الاتصال ضعيف</title><body style="font:18px/1.8 sans-serif;text-align:center;padding:20vh 24px"><p>الاتصال ضعيف. الصفحة تعيد المحاولة وحدها.</p><button style="font:inherit;padding:12px 28px" onclick="location.reload()">أعد المحاولة</button><script>setTimeout(()=>location.reload(),6000)</script>',
          { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
        );
      }
    })(),
  );
});
