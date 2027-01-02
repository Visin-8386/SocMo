/**
 * GitHub Pages là hosting tĩnh thuần, không có rewrite. Next 16 khi static export
 * ghi payload RSC của từng segment vào thư mục `X/__next.<tên>/__PAGE__.txt`,
 * nhưng client lại prefetch `X/__next.<tên>.__PAGE__.txt` (dấu chấm thay vì
 * dấu gạch chéo). Thiếu file phẳng này thì prefetch trả 404 (điều hướng vẫn
 * chạy nhưng chậm hơn và console đầy lỗi mạng).
 *
 * Script này nhân bản mỗi `__PAGE__.txt` đó ra file phẳng cùng thư mục cha để
 * prefetch hoạt động đúng trên GitHub Pages. Chạy tự động sau `next build`
 * qua npm script "postbuild".
 */
import { copyFileSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "out");

if (!existsSync(outDir)) {
  console.error("[flatten-pages-segments] chưa có thư mục out/ — hãy chạy next build trước.");
  process.exit(1);
}

let copied = 0;

/** @param {string} parent thư mục cha chứa các thư mục segment `__next.<tên>` */
function walk(parent) {
  for (const entry of readdirSync(parent)) {
    const full = join(parent, entry);
    if (!statSync(full).isDirectory()) continue;
    if (entry.startsWith("__next.")) {
      // `X/__next.tên/file.txt` → thêm bản sao `X/__next.tên.file.txt`
      for (const file of readdirSync(full)) {
        const src = join(full, file);
        if (!statSync(src).isFile()) continue;
        const dest = join(parent, `${entry}.${file}`);
        copyFileSync(src, dest);
        copied += 1;
      }
      continue;
    }
    if (entry === "_next" || entry === "thepass") continue;
    walk(full);
  }
}

walk(outDir);

/**
 * Danh sách tĩnh mọi file _next/static (chunk JS/CSS + font tự host) để service
 * worker precache chính xác mà không phải đoán tên chunk bằng regex nội dung JS.
 * Chạy sau mỗi build → offline vẫn đầy đủ kể cả chunk động của truyện 3D.
 */
const nextStatic = join(outDir, "_next", "static");
const swAssets = [];
function collectStatic(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const rel = relative(outDir, full).replace(/\\/g, "/");
    if (statSync(full).isDirectory()) collectStatic(full);
    else swAssets.push(rel);
  }
}
if (existsSync(nextStatic)) collectStatic(nextStatic);
swAssets.sort();
const assetsJson = JSON.stringify(swAssets) + "\n";
writeFileSync(join(outDir, "sw-assets.json"), assetsJson, "utf8");

// Gắn hash của danh sách asset vào tên cache của out/sw.js: mỗi lần deploy đổi asset
// sẽ tự đổi cache version, không cần tăng tay v26 → v27 → v28…
const swPath = join(outDir, "sw.js");
if (existsSync(swPath)) {
  const hash = createHash("sha256").update(assetsJson).digest("hex").slice(0, 10);
  const sw = readFileSync(swPath, "utf8").replace(
    /const CACHE = "viet-len-uoc-mo-v\d+(?:-[a-f0-9]+)?";/,
    `const CACHE = "viet-len-uoc-mo-v26-${hash}";`,
  );
  writeFileSync(swPath, sw, "utf8");
}

console.log(`[flatten-pages-segments] đã tạo ${copied} file payload phẳng + sw-assets.json (${swAssets.length} file _next/static) cho GitHub Pages.`);
