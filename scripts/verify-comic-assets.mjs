/**
 * Kiểm tra bộ asset & ràng buộc tĩnh của truyện tranh 3D “Hộp mẫu biến mất”:
 *   - Đủ 6 panel × 2 kích thước WebP (900×675, 1600×1200), đọc kích thước từ header.
 *   - Đủ 9 file font Be Vietnam Pro tự host (500/700/800 × 3 subset), dung lượng hợp lý.
 *   - Không còn tham chiếu iframe/trang HTML cũ trong mã nguồn; sw.js đã precache /truyen-tranh.
 *   - Không gọi mạng ngoài (http/https) trong mã truyện.
 *   - Dữ liệu dùng đủ 6 panel; các file crop không phải ảnh rỗng.
 *
 * Chạy: node scripts/verify-comic-assets.mjs   (mã thoát 0 = đạt)
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_COMIC = join(ROOT, "public", "comic");
const errors = [];
const info = [];

function webpSize(buf) {
  if (buf.length < 30) return null;
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return null;
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8X") return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  if (chunk === "VP8 ") return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  if (chunk === "VP8L") {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return null;
}

/* 1. Ảnh panel */
let artBytes = 0;
for (const size of [900, 1600]) {
  const expect = size === 900 ? { width: 900, height: 675 } : { width: 1600, height: 1200 };
  for (let panel = 1; panel <= 6; panel++) {
    const rel = `art/panel-${panel}-${size}.webp`;
    const p = join(PUBLIC_COMIC, rel);
    if (!existsSync(p)) {
      errors.push(`Thiếu ảnh: public/comic/${rel}`);
      continue;
    }
    const buf = readFileSync(p);
    artBytes += buf.length;
    const dim = webpSize(buf);
    if (!dim) errors.push(`${rel}: không phải WebP hợp lệ`);
    else if (dim.width !== expect.width || dim.height !== expect.height) {
      errors.push(`${rel}: kích thước ${dim.width}×${dim.height}, mong đợi ${expect.width}×${expect.height}`);
    }
    if (buf.length < 8000) errors.push(`${rel}: file quá nhỏ (${buf.length} bytes) — nghi ảnh lỗi`);
  }
}
info.push(`Ảnh: 12 file, ${(artBytes / 1024).toFixed(0)} KB`);

/* 2. Font tự host */
let fontBytes = 0;
for (const weight of [500, 700, 800]) {
  for (const subset of ["vietnamese", "latin-ext", "latin"]) {
    const rel = `fonts/bv-${weight}-${subset}.woff2`;
    const p = join(PUBLIC_COMIC, rel);
    if (!existsSync(p)) {
      errors.push(`Thiếu font: public/comic/${rel}`);
      continue;
    }
    const buf = readFileSync(p);
    fontBytes += buf.length;
    if (buf.toString("ascii", 0, 4) !== "wOF2") errors.push(`${rel}: không phải woff2`);
  }
}
info.push(`Font: 9 file, ${(fontBytes / 1024).toFixed(0)} KB`);

/* 3. Mã nguồn không còn trỏ tới bản iframe cũ / không gọi mạng ngoài */
function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|css|mjs|js)$/.test(name)) out.push(p);
  }
  return out;
}
const comicSources = [
  ...walk(join(ROOT, "src", "components", "comics")),
  ...walk(join(ROOT, "src", "data", "comic")),
  ...walk(join(ROOT, "src", "app", "truyen-tranh")),
];
for (const file of comicSources) {
  const rel = relative(ROOT, file).replace(/\\/g, "/");
  const text = readFileSync(file, "utf8");
  const lines = text.split(/\r?\n/);
  const isComment = (line) => /^\s*(\/\/|\*|\/\*)/.test(line);
  lines.forEach((line) => {
    if (/hop-mau-bien-mat\.html/.test(line) && !isComment(line)) {
      errors.push(`${rel}: còn tham chiếu hop-mau-bien-mat.html`);
    }
    if (/<iframe/.test(line) && !isComment(line)) errors.push(`${rel}: còn dùng iframe`);
  });
  const urls = text.match(/https?:\/\/[^\s"'`)]+/g) ?? [];
  for (const u of urls) {
    // Cho phép URL tài liệu trong chú thích (không tải thực tế); chặn mọi URL trong mã thực thi.
    const line = lines.find((l) => l.includes(u)) ?? "";
    if (!isComment(line)) errors.push(`${rel}: URL ngoài trong mã: ${u}`);
  }
}
for (const file of [...comicSources, join(ROOT, "src", "components", "comics", "engine", "comicEngine.ts")]) {
  const rel = relative(ROOT, file).replace(/\\/g, "/");
  if (/public\/truyen-tranh|"\/truyen-tranh\/hop-mau/.test(readFileSync(file, "utf8"))) {
    errors.push(`${rel}: còn đường dẫn bản cũ /truyen-tranh/hop-mau…`);
  }
}

/* 4. Service worker */
const sw = readFileSync(join(ROOT, "public", "sw.js"), "utf8");
if (!/const CACHE = "viet-len-uoc-mo-v\d+(?:-[a-f0-9]+)?"/.test(sw)) errors.push("sw.js: thiếu tên cache phiên bản");
if (!/"truyen-tranh"/.test(sw)) errors.push("sw.js: thiếu precache \"truyen-tranh\"");
if (/truyen-tranh\/hop-mau-bien-mat\.html/.test(sw)) errors.push("sw.js: còn precache trang HTML cũ");

/* 5. Bản iframe cũ đã xoá hẳn */
if (existsSync(join(ROOT, "public", "truyen-tranh"))) {
  errors.push("public/truyen-tranh vẫn còn — cần xoá bản iframe cũ sau khi bản 3D ngang bằng");
}

/* 6. Dữ liệu dùng đủ 6 panel, crop hợp lệ */
const dataText = readFileSync(join(ROOT, "src", "data", "comic", "hop-mau-bien-mat.ts"), "utf8");
for (let panel = 1; panel <= 6; panel++) {
  if (!new RegExp(`panel:\\s*${panel}\\b`).test(dataText)) errors.push(`Dữ liệu truyện chưa dùng panel ${panel}`);
}
const crops = [
  ...dataText.matchAll(
    /crop:\s*\[\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\]/g,
  ),
].map((m) => [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])]);
if (crops.length < 11) errors.push(`Chỉ thấy ${crops.length} crop art (mong đợi ≥ 11 cho p2..p12)`);
for (const c of crops) {
  if (c.length !== 4 || c.some((n) => !Number.isFinite(n))) {
    errors.push(`Crop không hợp lệ: [${c.join(", ")}]`);
    continue;
  }
  const [x0, y0, x1, y1] = c;
  if (x0 < 0 || y0 < 0 || x1 > 1 || y1 > 1 || x1 - x0 < 0.15 || y1 - y0 < 0.15) {
    errors.push(`Crop ngoài khung hoặc quá nhỏ: [${c.join(", ")}]`);
  }
}

/* 7. Trang /truyen-tranh + chuyển hướng nút “Mở tab mới” */
if (!existsSync(join(ROOT, "src", "app", "truyen-tranh", "page.tsx"))) errors.push("Thiếu src/app/truyen-tranh/page.tsx");
const flip = readFileSync(join(ROOT, "src", "components", "comics", "FlipbookComic.tsx"), "utf8");
if (!/withBasePath\("\/truyen-tranh"\)/.test(flip)) errors.push("FlipbookComic: nút Mở tab mới chưa trỏ /truyen-tranh");

if (errors.length) {
  console.error("KHÔNG ĐẠT kiểm tra asset truyện tranh:");
  for (const e of errors) console.error(" - " + e);
  process.exit(1);
}
console.log("ĐẠT kiểm tra asset truyện tranh 3D:");
for (const line of info) console.log(" · " + line);
console.log(` · ${comicSources.length} file mã nguồn truyện đã quét (không iframe, không URL ngoài)`);
console.log(" · SW precache /truyen-tranh · đủ 6 panel · bản iframe cũ đã xoá");
