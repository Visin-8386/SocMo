/* Service worker offline an toàn cho mạng trường lúc không ổn định:
 * - Điều hướng trang: network-first, mất mạng thì trả bản đã vào cache
 *   (kể cả bản clone của trang đã; chưa có thì về trang chủ đã cache).
 * - Tài nguyên tĩnh (_next/static, ảnh, font, manifest): cache-first.
 * Dữ liệu hành trình vẫn chỉ nằm ở localStorage của máy học sinh — worker
 * này không gửi dữ liệu đi đâu.
 *
 * Worker được phục vụ tại <base>/sw.js (vd /SocMo/sw.js) với scope là thư mục
 * chứa nó. Mọi đường dẫn trong file này tính tương đối theo scope để chạy được
 * cả ở gốc tên miền lẫn thư mục con (GitHub Pages). */
const CACHE = "viet-nen-uoc-mo-v19";

const SCOPE = self.registration.scope;
/** URL tuyệt đối cho một đường dẫn tương đối theo scope ("", "muc-01-hieu-minh", ...). */
function scopeUrl(path) {
  return new URL(String(path).replace(/^\/+/, ""), SCOPE).href;
}
const SCOPE_PATH = new URL(SCOPE).pathname;
const NEXT_STATIC_PATH = new URL("_next/static/", SCOPE).pathname;

const PRECACHE = [
  "",
  "hanh-trinh",
  "muc-01-hieu-minh",
  "muc-02-kham-pha",
  "muc-03-ban-do-tuong-lai",
  "muc-04-hanh-trang",
  "muc-05-hanh-dong",
  "thepass/index.html",
  "truyen-tranh/hop-mau-bien-mat.html",
  "avatar-soc.png",
  "avatar-soc-sm.png",
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png",
  "favicon.svg",
  "manifest.webmanifest",
].map(scopeUrl);

self.addEventListener("install", function (event) {
  event.waitUntil(
    (async function () {
      const cache = await caches.open(CACHE);
      await cache.addAll(PRECACHE);
      // Thu hoạch luôn CSS/JS/font mà HTML trang chủ tham chiếu: lần tải đầu
      // chưa qua worker nên nếu không chủ động cache trước, lần offline đầu
      // sẽ mất định dạng. Font được moi từ các url(...) trong CSS.
      try {
        const res = await fetch(SCOPE);
        const html = await res.text();
        const urls = new Set();
        const re = /(?:href|src)="([^"]*\/_next\/[^"]+)"/g;
        let m;
        while ((m = re.exec(html)) !== null) urls.add(new URL(m[1], SCOPE).href);
        for (const u of urls) {
          try {
            const r = await fetch(u);
            if (!r.ok) continue;
            await cache.put(u, r.clone());
            if (u.endsWith(".css")) {
              const cssText = await r.clone().text();
              const fontRe = /url\((['"]?)([^)'"]+)\1\)/g;
              let fm;
              while ((fm = fontRe.exec(cssText)) !== null) {
                try {
                  const fu = new URL(fm[2], u).href;
                  const fr = await fetch(fu);
                  if (fr.ok) await cache.put(fu, fr.clone());
                } catch (e) {
                  /* bỏ qua tài nguyên lỗi không tải được */
                }
              }
            }
          } catch (e) {
            /* bỏ qua tài nguyên lỗi không tải được */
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
  // Chỉ xử lý trong phạm vi của site (tránh đụng các project khác cùng tên miền github.io).
  if (!url.pathname.startsWith(SCOPE_PATH)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      // `no-store`: GitHub Pages đặt Cache-Control max-age=600 cho HTML, nên fetch
      // thường vẫn có thể trả bản trang chủ cũ (hiện phim cuộn trước rồi mới đổi)
      // trong vài phút sau deploy. Bỏ qua HTTP cache để luôn lấy bản mới.
      fetch(request, { cache: "no-store" })
        .then(function (response) {
          const copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(request, copy);
          });
          return response;
        })
        .catch(function () {
          return caches.match(request, { ignoreSearch: true }).then(function (hit) {
            return hit || caches.match(SCOPE);
          });
        }),
    );
    return;
  }

  const isStatic =
    url.pathname.startsWith(NEXT_STATIC_PATH) ||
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
