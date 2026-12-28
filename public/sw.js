/* Service worker offline an toàn cho mạng trường lúc được lúc không:
 * - Điều hướng trang: network-first, mất mạng thì trả bản đã vào cache
 *   (kể cả bản clone của trang đó; chưa có thì về trang chủ đã cache).
 * - Tài nguyên tĩnh (_next/static, ảnh, font, manifest): cache-first.
 * Dữ liệu hành trình vẫn chỉ nằm ở localStorage của máy học sinh —
 * worker này không gửi dữ liệu đi đâu. */
const CACHE = "viet-nen-uoc-mo-v3";
const PRECACHE = [
  "/",
  "/muc-01-hieu-minh",
  "/muc-02-kham-pha",
  "/muc-03-hanh-trang",
  "/muc-04-ban-do-tuong-lai",
  "/muc-05-hanh-dong",
  "/thepass/index.html",
  "/avatar-soc.png",
  "/favicon.svg",
  "/manifest.webmanifest",
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    (async function () {
      const cache = await caches.open(CACHE);
      await cache.addAll(PRECACHE);
      // Thu hoạch luôn CSS/JS/font mà HTML trang chủ tham chiếu: lần tải đầu
      // chưa qua worker nên nếu không chủ động cache trước, lần offline đầu
      // sẽ mất định dạng. Font được moi từ các url(...) trong CSS.
      try {
        const res = await fetch("/");
        const html = await res.text();
        const urls = new Set();
        const re = /(?:href|src)="(\/_next\/[^"]+)"/g;
        let m;
        while ((m = re.exec(html)) !== null) urls.add(m[1]);
        for (const u of urls) {
          try {
            const r = await fetch(u);
            if (!r.ok) continue;
            await cache.put(u, r.clone());
            if (u.endsWith(".css")) {
              const cssText = await r.clone().text();
              const fontRe = /url\((\/_next\/[^)]+)\)/g;
              let fm;
              while ((fm = fontRe.exec(cssText)) !== null) {
                try {
                  const fr = await fetch(fm[1]);
                  if (fr.ok) await cache.put(fm[1], fr.clone());
                } catch (e) {
                  /* bỏ qua tài nguyên lẻ không tải được */
                }
              }
            }
          } catch (e) {
            /* bỏ qua tài nguyên lẻ không tải được */
          }
        }
      } catch (e) {
        /* không thu hoạch được cũng không chặn cài đặt worker */
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (key) {
              return key !== CACHE;
            })
            .map(function (key) {
              return caches.delete(key);
            }),
        );
      })
      .then(function () {
        return self.clients.claim();
      }),
  );
});

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          const copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(request, copy);
          });
          return response;
        })
        .catch(function () {
          return caches.match(request).then(function (hit) {
            return hit || caches.match("/");
          });
        }),
    );
    return;
  }

  const isStatic =
    url.pathname.startsWith("/_next/static/") ||
    /\.(png|jpg|jpeg|svg|webp|ico|woff2|webmanifest)$/.test(url.pathname);
  if (isStatic) {
    event.respondWith(
      caches.match(request).then(function (hit) {
        if (hit) return hit;
        return fetch(request).then(function (response) {
          const copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(request, copy);
          });
          return response;
        });
      }),
    );
  }
});
