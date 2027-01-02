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
// Postbuild chèn hash nội dung vào bản out/sw.js để mỗi lần deploy tự đổi cache.
const CACHE = "viet-len-uoc-mo-v26";

const SCOPE = self.registration.scope;
/** URL tuyệt đối cho một đường dẫn tương đối theo scope ("", "muc-01-hieu-minh", ...). */
function scopeUrl(path) {
  return new URL(String(path).replace(/^\/+/, ""), SCOPE).href;
}
const SCOPE_PATH = new URL(SCOPE).pathname;
const NEXT_STATIC_PATH = new URL("_next/static/", SCOPE).pathname;

// Chỉ precache bản 900px (đủ cho tier thấp/trung bình); bản 1600px tải online rồi
// tự vào cache khi dùng, tránh tranh băng thông lúc cài worker.
const COMIC_ART = [1, 2, 3, 4, 5, 6].map(function (n) {
  return "comic/art/panel-" + n + "-900.webp";
});
const COMIC_FONTS = [500, 700, 800].flatMap(function (w) {
  return ["latin-ext", "latin", "vietnamese"].map(function (subset) {
    return "comic/fonts/bv-" + w + "-" + subset + ".woff2";
  });
});

const HTML_PAGES = [
  "",
  "hanh-trinh",
  "muc-01-hieu-minh",
  "muc-02-kham-pha",
  "muc-03-ban-do-tuong-lai",
  "muc-04-hanh-trang",
  "muc-05-hanh-dong",
  "thepass/index.html",
  "truyen-tranh",
  "chieu-thot-van-nang",
  "ho-so-uoc-mo",
  "ve-noi-dung",
].map(scopeUrl);

const PRECACHE = [
  ...HTML_PAGES,
  ...[
    "avatar-soc.png",
    "avatar-soc-sm.png",
    "mascot/soc-3d-static.webp",
    "apple-touch-icon.png?v=2",
    "icon-192.png?v=2",
    "icon-512.png?v=2",
    "favicon.svg?v=2",
    "favicon.ico?v=2",
    "manifest.webmanifest",
    ...["quan-an", "anh-dao", "mua-dong", "bien", "sa-mac", "phep-thuat", "mua-thu", "khung-long", "keo-ngot"].map(
      (id) => "islands/" + id + ".webp",
    ),
    ...COMIC_ART,
    ...COMIC_FONTS,
  ].map(scopeUrl),
];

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
      // Precache shell JS/CSS/font + chunk động (Three.js) theo danh sách do
      // scripts/flatten-pages-segments.mjs sinh ra lúc build (sw-assets.json).
      // Không fetch lại HTML, không đoán tên chunk bằng regex nội dung JS/CSS →
      // offline ổn định kể cả khi Next đổi cách đặt tên chunk.
      try {
        const listRes = await fetch(scopeUrl("sw-assets.json"), { cache: "no-store" });
        if (listRes.ok) {
          const files = await listRes.json();
          if (Array.isArray(files)) {
            await Promise.allSettled(
              files.map(async function (rel) {
                try {
                  const u = scopeUrl(rel);
                  if (!(await cache.match(u))) {
                    const r = await fetch(u);
                    if (r.ok) await cache.put(u, r.clone());
                  }
                } catch {
                  /* bỏ qua tài nguyên không tải được */
                }
              }),
            );
          }
        }
      } catch {
        /* không đọc được danh sách cũng không chặn cài đặt worker */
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
  // Chỉ xử lý trong phạm vi của site (có ranh giới "/", tránh đụng /SocMoOther cùng origin).
  const inScope =
    url.pathname === SCOPE_PATH ||
    url.pathname.indexOf(SCOPE_PATH.replace(/\/+$/, "") + "/") === 0;
  if (!inScope) return;

  if (request.mode === "navigate") {
    event.respondWith(
      // `no-store`: GitHub Pages đặt Cache-Control max-age=600 cho HTML, nên fetch
      // thường vẫn có thể trả bản trang chủ cũ (hiện phim cuộn trước rồi mới đổi)
      // trong vài phút sau deploy. Bỏ qua HTTP cache để luôn lấy bản mới.
      fetch(request, { cache: "no-store" })
        .then(function (response) {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(
              caches.open(CACHE).then(function (cache) {
                return cache.put(request, copy);
              }),
            );
          }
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
    url.pathname.indexOf(NEXT_STATIC_PATH) === 0 ||
    /\.(png|jpg|jpeg|svg|webp|avif|ico|woff2|webmanifest)$/.test(url.pathname);
  if (isStatic) {
    event.respondWith(
      caches.match(request).then(function (hit) {
        if (hit) return hit;
        return fetch(request).then(function (response) {
          // Không cache phản hồi lỗi (404/503): nếu không sẽ kẹt ảnh lỗi qua nhiều deploy.
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(
              caches.open(CACHE).then(function (cache) {
                return cache.put(request, copy);
              }),
            );
          }
          return response;
        });
      }),
    );
  }
});
