const key = 'da-studio-6.5.14';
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
// صفحة انتظار باسم الموقع: تظهر والخادم يصحو أو الاتصال ضعيف، وتفتح الصفحة المطلوبة وحدها عندما يرد
const hold = (t, p) =>
  new Response(
    `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${t} | Decoding Arduino</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;padding:24px;box-sizing:border-box;background:#f0f4fc;color:#0a1838;font:18px/1.8 "IBM Plex Sans Arabic","Segoe UI",Tahoma,sans-serif;text-align:center}img{width:72px;height:72px;border-radius:16px}h1{font-size:28px;line-height:1.4;margin:20px 0 4px}p{margin:0 0 24px;color:#44526f;max-width:32em}i{display:block;width:220px;height:6px;border-radius:3px;background:#d3def5;overflow:hidden}i:before{content:"";display:block;width:40%;height:100%;border-radius:3px;background:#155eef;animation:m 1.6s ease-in-out infinite alternate}@keyframes m{from{transform:translateX(0)}to{transform:translateX(-150%)}}button{margin-top:28px;font:inherit;font-weight:700;padding:10px 28px;min-height:48px;border:1px solid #b9c9ea;border-radius:12px;background:#fff;color:inherit}@media(prefers-reduced-motion:reduce){i:before{animation:none;width:100%}}</style><img src="./da192.png" alt=""><h1>${t}</h1><p role="status">${p}</p><i></i><button onclick="location.reload()">أعد المحاولة الآن</button><script>(async()=>{for(;;){await new Promise(r=>setTimeout(r,2500));try{const r=await fetch(location.pathname,{cache:'no-store'});if(r.headers.has('content-security-policy')&&r.status<500)return location.reload()}catch{}}})()</script>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  );
// الرد من خادمنا يحمل CSP دائمًا. صفحة الاستضافة وهو نائم لا تحمله
const asleep = (r) =>
  r.type === 'basic' &&
  !r.headers.has('content-security-policy') &&
  (r.status >= 500 || /\.onrender\.com$/.test(location.hostname));
self.addEventListener('fetch', (e) => {
  const r = e.request,
    u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') {
    // لوحة الإدارة لا تُحفظ هنا أبدًا: من الخادم، أو صفحة الانتظار
    const home = /\/(index\.html)?$/.test(u.pathname);
    e.respondWith(
      fetch(r)
        .then((x) =>
          asleep(x) ? hold('نجهّز لك الموقع', 'ثوانٍ وتفتح الصفحة وحدها. لا تغلقها.') : x,
        )
        .catch(
          async () =>
            (home && (await caches.match('./index.html'))) ||
            hold('الاتصال ضعيف', 'الصفحة تعيد المحاولة وحدها، وما حفظته لا يضيع.'),
        ),
    );
    return;
  }
  if (!/\.(js|png|webp|jpg|webmanifest|svg)$/.test(u.pathname)) return;
  e.respondWith(
    (async () => {
      const c = await caches.open(key);
      try {
        const response = await fetch(r);
        if (asleep(response)) return (await c.match(r)) || response;
        if (response.ok) await c.put(r, response.clone());
        return response;
      } catch {
        return (await c.match(r)) || Response.error();
      }
    })(),
  );
});
