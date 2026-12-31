/**
 * Kiểm tra bộ asset của trang /demo-cuon (public/media/cuon) so với manifest:
 *   - đủ khung cho từng tier, đúng kích thước WebP (đọc header), đúng sha256
 *   - tổng byte từng tier / ảnh tĩnh không vượt ngân sách trong manifest
 *   - ảnh still khớp danh sách cảnh
 *
 * Chạy: npm run check:cuon   (mã thoát 0 = đạt)
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "public", "media", "cuon");

/** Đọc kích thước ảnh từ header WebP (VP8 / VP8L / VP8X). */
export function webpSize(buf) {
  if (buf.length < 30) return null;
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return null;
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8X") {
    return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  }
  if (chunk === "VP8 ") {
    return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === "VP8L") {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return null;
}

export function verifyCuonAssets(dir = DIR) {
  const errors = [];
  const manifestPath = join(dir, "manifest.json");
  if (!existsSync(manifestPath)) return { ok: false, errors: [`Thiếu manifest: ${manifestPath}`], summary: null };
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const sha = manifest.sha256 ?? {};
  const n = manifest.source?.frameCount ?? 0;
  if (n !== 431) errors.push(`frameCount lạ: ${n} (mong đợi 431)`);
  const stride = manifest.source?.storedFrameStride ?? 0;
  if (stride !== 2) errors.push(`storedFrameStride lạ: ${stride} (mong đợi 2 — chỉ lưu khung chẵn)`);

  const checkFile = (rel, expectSize) => {
    const p = join(dir, rel);
    if (!existsSync(p)) {
      errors.push(`Thiếu file: ${rel}`);
      return 0;
    }
    const buf = readFileSync(p);
    const bytes = buf.length;
    const dim = webpSize(buf);
    if (!dim) errors.push(`${rel}: không phải WebP hợp lệ`);
    else if (expectSize && (dim.width !== expectSize.width || dim.height !== expectSize.height)) {
      errors.push(`${rel}: kích thước ${dim.width}×${dim.height} ≠ ${expectSize.width}×${expectSize.height}`);
    }
    const hash = createHash("sha256").update(buf).digest("hex");
    if (sha[rel] && sha[rel] !== hash) errors.push(`${rel}: sha256 không khớp manifest`);
    else if (!sha[rel]) errors.push(`${rel}: không có sha256 trong manifest`);
    return bytes;
  };

  const summary = { tiers: {}, stills: 0, poster: 0 };

  // Poster
  const posterBuf = existsSync(join(dir, manifest.poster.file)) ? readFileSync(join(dir, manifest.poster.file)) : null;
  const posterDim = posterBuf ? webpSize(posterBuf) : null;
  if (!posterBuf) errors.push("Thiếu poster.webp");
  else {
    checkFile(manifest.poster.file, { width: manifest.poster.width, height: manifest.poster.height });
    if (!posterDim) errors.push("poster.webp không phải WebP hợp lệ");
    summary.poster = posterBuf.length;
  }

  // Các tier — trên đĩa chỉ lưu khung chẵn 0, 2, …, 430 (trục logic 431)
  for (const [name, tier] of Object.entries(manifest.tiers ?? {})) {
    const tierStride = tier.stride ?? stride;
    if (tierStride !== stride) errors.push(`Tier ${name}: stride ${tierStride} ≠ ${stride}`);
    let total = 0;
    for (let i = 0; i < n; i += tierStride) {
      const rel = `${tier.dir}/f-${String(i).padStart(tier.pad, "0")}.webp`;
      total += checkFile(rel, { width: tier.width, height: tier.height });
    }
    const expected = Math.ceil(n / tierStride);
    if (tier.frames !== expected) errors.push(`Tier ${name}: frames ${tier.frames} ≠ ${expected}`);
    if (total !== tier.bytes) errors.push(`Tier ${name}: tổng byte thực ${total} ≠ manifest ${tier.bytes}`);
    if (total > tier.budgetBytes) errors.push(`Tier ${name}: ${total} byte vượt ngân sách ${tier.budgetBytes}`);
    const extra = existsSync(join(dir, tier.dir))
      ? readdirCount(join(dir, tier.dir)) - expected
      : 0;
    if (extra > 0) errors.push(`Tier ${name}: thừa ${extra} file không có trong manifest`);
    summary.tiers[name] = { frames: expected, bytes: total, budget: tier.budgetBytes };
  }

  // Ảnh still
  let stillBytes = 0;
  for (const st of manifest.stills ?? []) {
    const buf = existsSync(join(dir, st.file)) ? readFileSync(join(dir, st.file)) : null;
    if (!buf) {
      errors.push(`Thiếu ảnh tĩnh: ${st.file}`);
      continue;
    }
    checkFile(st.file, {
      width: manifest.stillWidth ?? manifest.source.width,
      height: manifest.stillHeight ?? manifest.source.height,
    });
    stillBytes += buf.length;
  }
  if ((manifest.stills ?? []).length !== 6) errors.push(`Số ảnh tĩnh ${(manifest.stills ?? []).length} ≠ 6`);
  if (stillBytes > 420_000) errors.push(`Ảnh tĩnh ${stillBytes} byte vượt ngân sách 420000`);
  summary.stills = stillBytes;

  return { ok: errors.length === 0, errors, summary };
}

function readdirCount(p) {
  try {
    return readdirSync(p).length;
  } catch {
    return 0;
  }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const { ok, errors, summary } = verifyCuonAssets();
  if (summary) console.log(JSON.stringify(summary, null, 2));
  if (ok) {
    console.log("check:cuon — ĐẠT");
  } else {
    for (const e of errors.slice(0, 30)) console.error("LỖI:", e);
    if (errors.length > 30) console.error(`… và ${errors.length - 30} lỗi khác`);
    console.error(`check:cuon — THẤT BẠI (${errors.length} lỗi)`);
    process.exit(1);
  }
}
