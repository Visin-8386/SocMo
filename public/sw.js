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
const CACHE = "viet-len-uoc-mo-v21";

const SCOPE = self.registration.scope;
/** URL tuyệt đối cho một đường dẫn tương đối theo scope ("", "muc-01-hieu-minh", ...). */
function scopeUrl(path) {
  return new URL(String(path).replace(/^\/+/, ""), SCOPE).href;
}
const SCOPE_PATH = new URL(SCOPE).pathname;
const NEXT_STATIC_PATH = new URL("_next/static/", SCOPE).pathname;

const COMIC_ART = [1, 2, 3, 4, 5, 6].flatMap(function (n) {
  return ["comic/art/panel-" + n + "-900.webp", "comic/art/panel-" + n + "-1600.webp"];
});
const COMIC_FONTS = [500, 700, 800].flatMap(function (w) {
  return ["latin-ext", "latin", "vietnamese"].map(function (subset) {
    return "comic/fonts/bv-" + w + "-" + subset + ".woff2";
  });
});

const PRECACHE = [
  "",
  "hanh-trinh",
  "muc-01-hieu-minh",
  "muc-02-kham-pha",
  "muc-03-ban-do-tuong-lai",
  "muc-04-hanh-trang",
  "muc-05-hanh-dong",
  "thepass/index.html",
  "truyen-tranh",
  "avatar-soc.png",
  "avatar-soc-sm.png",
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png",
  "favicon.svg",
  "manifest.webmanifest",
  "islands/quan-an.webp",
  ...COMIC_ART,
  ...COMIC_FONTS,
].map(scopeUrl);

self.addEventListener("install", function (event) {
  event.waitUntil(
    (async function () {
      const cache = await caches.open(CACHE);
      // Từng URL độc lập: một ảnh/font lỗi mạng không làm hỏng toàn bộ lần cài đặt offline.
      await Promise.allSettled(
        PRECACHE.map(async function (url) {
          try {
            const res = await fetch(url);
            if (res.ok) await cache.put(url, res.clone());
          } catch {
            /* bỏ qua tài nguyên không tải được */
          }
        }),
      );
      // Thu hoạch CSS/JS/font mà các trang tham chiếu (trang chủ, Mục 02 có khung
      // truyện, trang truyện riêng): lần tải đầu chưa qua worker nên nếu không chủ
      // động cache trước, lần offline đầu sẽ mất định dạng / thiếu chunk. Quét tiếp
      // trong JS để lấy cả chunk dynamic (engine 3D + three) và font trong CSS.
      try {
        const visited = new Set();
        const queue = [];
        const enqueue = (raw) => {
          try {
            const abs = new URL(raw, SCOPE).href;
            if (!abs.startsWith(SCOPE) || visited.has(abs)) return;
            visited.add(abs);
            queue.push(abs);
          } catch {
            /* bỏ qua URL không hợp lệ */
          }
        };
        for (const page of [SCOPE, scopeUrl("truyen-tranh"), scopeUrl("muc-02-kham-pha")]) {
          try {
            const res = await fetch(page);
            if (!res.ok) continue;
            const html = await res.text();
            const re = /(?:href|src)="([^"]+)"/g;
            let m;
            while ((m = re.exec(html)) !== null) {
              if (m[1].includes("/_next/") || m[1].includes("/comic/")) enqueue(m[1]);
            }
          } catch {
            /* bỏ qua trang không tải được */
          }
        }
        while (queue.length) {
          const u = queue.shift();
          try {
            let r = await cache.match(u);
            if (!r) {
              r = await fetch(u);
              if (!r.ok) continue;
              await cache.put(u, r.clone());
            }
            if (u.endsWith(".css")) {
              const cssText = await r.text();
              const fontRe = /url\((['"]?)([^)'"]+)\1\)/g;
              let fm;
              while ((fm = fontRe.exec(cssText)) !== null) enqueue(new URL(fm[2], u).href);
            } else if (u.endsWith(".js")) {
              const jsText = await r.text();
              const chunkRe = /(?:static\/chunks\/|\/_next\/static\/chunks\/)[A-Za-z0-9_\-]+\.(?:js|css)/g;
              let jm;
              while ((jm = chunkRe.exec(jsText)) !== null) {
                const raw = jm[0];
                if (raw.includes("/_next/")) enqueue(new URL(raw.replace(/^\/+/, ""), SCOPE).href);
                else enqueue(new URL(raw, new URL("_next/", SCOPE)).href);
              }
            }
          } catch {
            /* bỏ qua tài nguyên lỗi không tải được */
          }
        }
      } catch {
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
    /\.(png|jpg|jpeg|svg|webp|avif|ico|woff2|webmanifest)$/.test(url.pathname);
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
