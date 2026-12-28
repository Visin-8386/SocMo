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
import { copyFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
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
console.log(`[flatten-pages-segments] đã tạo ${copied} file payload phẳng cho GitHub Pages.`);
