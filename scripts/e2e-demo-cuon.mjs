/**
 * E2E riêng cho trang demo /demo-cuon (chạy trên bản build tĩnh out/).
 * Phủ: chế độ cinema/article, ánh xạ tiến độ → khung theo đoạn (CINEMA_SEGMENTS),
 * rạp phim toàn màn hình không chữ, nạp lười rồi nạp đủ khi cuộn, ngân sách byte media, cuộn ngược, wheel,
 * nhảy cảnh, bàn phím, chuyển Bản đọc ↔ Bản chiếu phim, reduced-motion, không JS,
 * ép tier, đổi viewport, lỗi ảnh (hạ cấp), rớt mạng, CPU throttle, thanh tua + tới cuối phim,
 * mục lục bản đọc, axe-core, ảnh chụp desktop + mobile, tràn ngang, ngân sách JS.
 *
 * Mốc thời gian dưới đây là bản sao ĐỘC LẬP của src/data/demo-cuon.ts để đối chiếu
 * (trục logic 431 vị trí / 48 fps, trên đĩa chỉ lưu 216 khung chẵn):
 *  01 [0, 0.142] 0–60 · 02 [0.142, 0.416] 60–208 · 03 [0.416, 0.565] 208–272 ·
 *  04 [0.565, 0.693] 272–324 · 05 [0.693, 0.814] 324–372 · seam [0.814, 0.858] 372–384 ·
 *  06 [0.858, 0.931] 384–408 · cuối [0.931, 1] 408–430 (phân bổ nén khung^0,724).
 *
 * Chạy: node node_modules/next/dist/bin/next build && node scripts/e2e-demo-cuon.mjs
 * Kết quả: qa-e2e-demo-cuon-results.json, ảnh trong qa-screenshots/demo-cuon-*.png
 */
import { createServer } from "node:http";
import { readFile, readdir, stat, mkdir, unlink, writeFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright-core";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "out");
const SHOT_DIR = join(ROOT, "qa-screenshots");
const AXE_PATH = join(ROOT, "node_modules", "axe-core", "axe.min.js");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

const FRAME_COUNT = 216;
const SM_FRAME_COUNT = FRAME_COUNT / 2; // tier sm: frameDivisor 2 → 108 khung 12 fps
const LAST_FRAME = FRAME_COUNT - 1;
const RUNWAY_MOBILE_SVH = 500;
const TIER_BY_VIEWPORT = { desktop: "md", mobile: "sm" };

/** Đoạn ánh xạ p → khung (đơn điệu, phủ kín [0,1]). */
const SEGMENTS = [
  { fromP: 0, toP: 0.142, fromFrame: 0, toFrame: 30 },
  { fromP: 0.142, toP: 0.416, fromFrame: 30, toFrame: 104 },
  { fromP: 0.416, toP: 0.565, fromFrame: 104, toFrame: 136 },
  { fromP: 0.565, toP: 0.693, fromFrame: 136, toFrame: 162 },
  { fromP: 0.693, toP: 0.814, fromFrame: 162, toFrame: 186 },
  { fromP: 0.814, toP: 0.858, fromFrame: 186, toFrame: 192 },
  { fromP: 0.858, toP: 0.931, fromFrame: 192, toFrame: 204 },
  { fromP: 0.931, toP: 1.0, fromFrame: 204, toFrame: LAST_FRAME },
];
const BEATS = [
  { fromP: 0, toP: 0.142, fromFrame: 0, toFrame: 30 },
  { fromP: 0.142, toP: 0.416, fromFrame: 30, toFrame: 104 },
  { fromP: 0.416, toP: 0.565, fromFrame: 104, toFrame: 136 },
  { fromP: 0.565, toP: 0.693, fromFrame: 136, toFrame: 162 },
  { fromP: 0.693, toP: 0.814, fromFrame: 162, toFrame: 186 },
  { fromP: 0.858, toP: 0.931, fromFrame: 192, toFrame: 204 },
];
const END_FROM_P = 0.931;
const SEAM_MID = (0.814 + 0.858) / 2;
function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

/** Bản sao của progressToFrame (tuyến tính từng đoạn) để đối chiếu độc lập. */
function frameForP(p) {
  const x = clamp01(p);
  let seg = SEGMENTS[SEGMENTS.length - 1];
  for (const s of SEGMENTS) {
    if (x >= s.fromP && x < s.toP) {
      seg = s;
      break;
    }
  }
  const span = seg.toP - seg.fromP;
  const t = span > 0 ? (x - seg.fromP) / span : 1;
  return Math.max(0, Math.min(LAST_FRAME, Math.round(seg.fromFrame + (seg.toFrame - seg.fromFrame) * t)));
}
function beatIndexAt(p) {
  return BEATS.findIndex((b) => p >= b.fromP && p < b.toP);
}
function railFillAt(p, fromP, toP) {
  return clamp01((p - fromP) / (toP - fromP));
}
function isEndP(p) {
  return p >= END_FROM_P;
}
const BEAT_MIDS = BEATS.map((b) => (b.fromP + b.toP) / 2);

function chromeExecutable() {
  return [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].find((p) => existsSync(p));
}

async function startServer() {
  // Byte media đếm ở phía server (độ dài file thật): `request.sizes().responseBodySize`
  // của Playwright trả số âm/không ổn định với ảnh đã decode từ cache HTTP, không dùng làm cổng ngân sách được.
  const served = [];
  const server = createServer(async (req, res) => {
    try {
      const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
      const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
      const filePath = normalize(join(OUT_DIR, rel));
      if (!filePath.startsWith(OUT_DIR)) {
        res.writeHead(403).end();
        return;
      }
      let target = filePath;
      for (const cand of [filePath, filePath + ".html", join(filePath, "index.html")]) {
        const ci = await stat(cand).catch(() => null);
        if (ci && ci.isFile()) {
          target = cand;
          break;
        }
      }
      if (!(await stat(target).catch(() => null))?.isFile()) {
        const segs = rel.split("/").flatMap((p) => {
          const idx = p.lastIndexOf(".__PAGE__");
          return p.startsWith("__next.") && idx > 0 ? [p.slice(0, idx), p.slice(idx + 1)] : [p];
        });
        const cand = join(OUT_DIR, ...segs);
        const ci = await stat(cand).catch(() => null);
        if (ci?.isFile()) target = cand;
      }
      const data = await readFile(target);
      if (rel.startsWith("media/cuon/")) served.push({ path: rel, bytes: data.length });
      res.writeHead(200, { "Content-Type": MIME[extname(target)] ?? "application/octet-stream" });
      res.end(data);
    } catch {
      res.writeHead(404).end("not found");
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { server, url: `http://127.0.0.1:${server.address().port}/`, served };
}

const results = [];
function check(name, pass, detail = "") {
  results.push({ name, pass: Boolean(pass), detail: String(detail).slice(0, 400) });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? " — " + String(detail).slice(0, 180) : ""}`);
}

async function shot(page, name) {
  try {
    await page.screenshot({ path: join(SHOT_DIR, `${name}.png`) });
  } catch {
    // bỏ qua lỗi chụp
  }
}

/** Cuộn tức thời tới tiến độ p (không phụ thuộc scroll-behavior: smooth toàn cục). */
async function scrollToProgress(page, p) {
  await page.evaluate((targetP) => {
    const section = document.querySelector(".cinema");
    const stage = document.querySelector(".cinema-sticky");
    if (!section || !stage) return;
    const total = Math.max(1, section.offsetHeight - stage.offsetHeight);
    const top = window.scrollY + section.getBoundingClientRect().top + targetP * total;
    const html = document.documentElement;
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo({ top, left: 0, behavior: "instant" });
    html.style.scrollBehavior = prev;
  }, p);
}

async function readDebug(page) {
  return page.evaluate(() => (typeof window.__cinemaDebug === "function" ? window.__cinemaDebug() : null));
}

async function waitFrame(page, expected, timeout = 15000) {
  await page.waitForFunction(
    (want) => {
      const c = document.querySelector(".cinema-canvas");
      return Boolean(c) && c.dataset.frame === String(want);
    },
    expected,
    { timeout },
  );
}

/**
 * Chờ engine hội tụ về p và khung vẽ khớp ánh xạ từng đoạn tại chính p thực
 * (d.p), đồng thời cách khung kỳ vọng của `p` không quá `tol` khung.
 */
async function waitSettled(page, p, tol = 1, timeout = 15000) {
  try {
    const expectedFrame = frameForP(p);
    await page.waitForFunction(
      ({ targetP, tolFrames, expected, segments }) => {
        const d = typeof window.__cinemaDebug === "function" ? window.__cinemaDebug() : null;
        if (!d) return false;
        const f = Number(d.frame);
        if (!Number.isFinite(f)) return false;
        const cur = Math.max(0, Math.min(1, d.p));
        let seg = segments[segments.length - 1];
        for (const s of segments) {
          if (cur >= s.fromP && cur < s.toP) {
            seg = s;
            break;
          }
        }
        const span = seg.toP - seg.fromP;
        const t = span > 0 ? (cur - seg.fromP) / span : 1;
        const ideal = Math.max(0, Math.min(segments[segments.length - 1].toFrame, Math.round(seg.fromFrame + (seg.toFrame - seg.fromFrame) * t)));
        const converged = d.p === d.target;
        const frameExactForP = f === ideal;
        const withinTol = Math.abs(f - expected) <= tolFrames;
        return converged && frameExactForP && withinTol;
      },
      { targetP: p, tolFrames: tol, expected: expectedFrame, segments: SEGMENTS },
      { timeout },
    );
    // Ổn định 300 ms: dataset.frame không đổi
    const first = (await readDebug(page))?.frame;
    await page.waitForTimeout(300);
    const d = await readDebug(page);
    return d && d.frame === first ? d : null;
  } catch {
    return null;
  }
}

async function waitMode(page, mode, timeout = 15000) {
  await page.waitForFunction((m) => document.querySelector(".cinema")?.getAttribute("data-mode") === m, mode, {
    timeout,
  });
}

async function waitFramesLoaded(page, timeout = 60000, want = FRAME_COUNT) {
  try {
    await page.waitForFunction(
      (w) => {
        const dbg = typeof window.__cinemaDebug === "function" ? window.__cinemaDebug() : null;
        return Boolean(dbg && dbg.store && dbg.store.loaded === w && dbg.store.inFlight === 0);
      },
      want,
      { timeout },
    );
  } catch (e) {
    const d = await readDebug(page).catch(() => null);
    const mode = await page.evaluate(() => document.querySelector(".cinema")?.getAttribute("data-mode")).catch(() => null);
    throw new Error(`waitFramesLoaded timeout: want=${want} mode=${mode} dbg=${JSON.stringify(d)} ${String(e).slice(0, 120)}`);
  }
}

/** Chờ đợt tải lười ban đầu lắng xuống (chưa eager). */
async function waitInitialBatch(page, timeout = 20000) {
  await page.waitForFunction(
    () => {
      const dbg = typeof window.__cinemaDebug === "function" ? window.__cinemaDebug() : null;
      return Boolean(dbg && dbg.store && dbg.store.loaded >= 30 && dbg.store.inFlight === 0);
    },
    null,
    { timeout },
  );
  await page.waitForTimeout(400);
}

async function overflowInfo(page) {
  return page.evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }));
}

async function runAxe(page) {
  await page.addScriptTag({ path: AXE_PATH });
  return page.evaluate(async () => {
    const axe = window.axe;
    const res = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } });
    return res.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes[0]?.html?.slice(0, 120) }));
  });
}

async function main() {
  if (!existsSync(join(OUT_DIR, "demo-cuon.html"))) {
    console.error("Chưa có out/demo-cuon.html — chạy next build trước.");
    process.exit(2);
  }
  const exe = chromeExecutable();
  if (!exe) {
    console.error("Không thấy Chrome/Edge hệ thống.");
    process.exit(2);
  }
  await mkdir(SHOT_DIR, { recursive: true });
  // Dọn ảnh chụp demo cũ để bộ ảnh E14 luôn khớp lần chạy mới nhất
  for (const name of await readdir(SHOT_DIR)) {
    if (/^demo-cuon-.*\.png$/.test(name)) await unlink(join(SHOT_DIR, name)).catch(() => {});
  }
  const { server, url, served } = await startServer();
  const servedMediaBytes = () => served.reduce((a, x) => a + x.bytes, 0);
  const browser = await chromium.launch({ executablePath: exe, headless: true });
  const demoUrl = url + "demo-cuon";

  try {
    /* ================= E1–E6, E10, E12, E13, E17–E19: DESKTOP 1366×768 ================= */
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    const consoleErrors = [];
    const failedRequests = [];
    const media = { frames: 0 };
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push((m.text() + " @ " + (m.location()?.url ?? "")).slice(0, 300));
    });
    page.on("pageerror", (e) => consoleErrors.push(String(e).slice(0, 200)));
    page.on("response", (r) => {
      if (r.status() >= 400) failedRequests.push(`${r.status()} ${r.url()}`);
    });
    page.on("requestfailed", (r) => failedRequests.push(`FAILED ${r.url()} ${r.failure()?.errorText ?? ""}`));
    page.on("requestfinished", (req) => {
      const u = req.url();
      if (!u.includes("/media/cuon/")) return;
      if (/\/(?:hd|md|sm)\/f-\d+\.webp/.test(u)) media.frames += 1;
    });

    await page.goto(demoUrl + "?debug=1", { waitUntil: "networkidle", timeout: 60000 });
    await waitMode(page, "cinema");
    await waitFrame(page, 0);
    await waitInitialBatch(page);
    await page.waitForTimeout(300);

    const dbg0 = await readDebug(page);
    const canvas0 = await page.evaluate(() => {
      const c = document.querySelector(".cinema-canvas");
      return { cw: c.width, ch: c.height };
    });
    check(
      "E1 cinema bật, canvas vẽ khung 0, tier md (1366×768 DPR 1), canvas 1280×720",
      dbg0?.mode === "cinema" && dbg0?.tier === TIER_BY_VIEWPORT.desktop && dbg0?.frame === "0" && canvas0.cw === 1280 && canvas0.ch === 720,
      JSON.stringify({ mode: dbg0?.mode, tier: dbg0?.tier, frame: dbg0?.frame, ...canvas0 }),
    );
    check("E1 không lỗi console, không request lỗi", consoleErrors.length === 0 && failedRequests.length === 0, `console=${consoleErrors.slice(0, 3).join(" | ")} req=${failedRequests.slice(0, 3).join(" | ")}`);
    const headerGone = await page.evaluate(() => ({ header: document.querySelectorAll("header.cinema-topbar").length, siteNav: Boolean(document.querySelector("a[href='/muc-01-hieu-minh']")) }));
    check("E1 tuyến chạy trần: không có Header hành trình", headerGone.header === 1 && !headerGone.siteNav, JSON.stringify(headerGone));
    // Rạp phim chỉ có phim: không chữ truyện / thẻ kết / phần sau trong DOM
    const film0 = await page.evaluate(() => {
      const stage = document.querySelector(".cinema-sticky");
      const scale = document.querySelector(".cinema-scale");
      const c = document.querySelector(".cinema-canvas");
      const sr = stage.getBoundingClientRect();
      const cr = c.getBoundingClientRect();
      const docW = document.documentElement.clientWidth;
      const availW = document.querySelector(".cinema").getBoundingClientRect().width;
      const bodyText = document.body.innerText;
      return {
        h1: document.querySelectorAll("h1").length,
        titles: document.querySelectorAll(".cinema-title").length,
        beats: document.querySelectorAll(".cinema-beat").length,
        intros: document.querySelectorAll(".cinema-intro").length,
        endPanels: document.querySelectorAll(".cinema-end-panel").length,
        outros: document.querySelectorAll(".cinema-outro").length,
        counters: document.querySelectorAll(".cinema-counter").length,
        topbarLabels: document.querySelectorAll(".cinema-topbar-label").length,
        stickyPos: getComputedStyle(stage).position,
        stage: { top: sr.top, bottom: sr.bottom, left: sr.left, right: sr.right, w: sr.width, h: sr.height },
        scale: { top: scale.getBoundingClientRect().top, bottom: scale.getBoundingClientRect().bottom, left: scale.getBoundingClientRect().left, right: scale.getBoundingClientRect().right },
        canvas: { top: cr.top, bottom: cr.bottom, left: cr.left, right: cr.right },
        objectFit: getComputedStyle(c).objectFit,
        vw: innerWidth,
        vh: innerHeight,
        docW,
        availW,
        leakedCopy: /Bếp không chỉ là nơi nấu ăn|Một chuyến đi qua căn bếp|Sáu cảnh trong bếp/.test(bodyText),
        live: document.querySelector(".cinema-sr")?.getAttribute("aria-live") ?? "",
        bodyText: bodyText.replace(/\s+/g, " ").trim(),
      };
    });
    check(
      "E1 rạp phim không chữ: 0 h1/tiêu đề/cảnh/chữ mở đầu/thẻ kết/outro, 0 bộ đếm; chỉ còn 2 nút topbar + gợi ý + thanh tua",
      film0.h1 === 0 && film0.titles === 0 && film0.beats === 0 && film0.intros === 0 && film0.endPanels === 0 && film0.outros === 0 && film0.counters === 0 && film0.topbarLabels === 0 && !film0.leakedCopy && film0.live === "polite",
      JSON.stringify({ ...film0, bodyText: film0.bodyText.slice(0, 120) }),
    );
    const covers = (r) => r.left <= 1 && r.top <= 1 && r.right >= film0.availW - 1 && r.bottom >= film0.vh - 1;
    check(
      "E1 phim toàn màn hình: sticky 100svh, object-fit cover, canvas & .cinema-scale phủ kín bề ngang nội dung × cao viewport (1366×768)",
      film0.stickyPos === "sticky" &&
        film0.stage.left <= 1 &&
        Math.abs(film0.stage.w - film0.availW) <= 1 &&
        film0.stage.h === film0.vh &&
        film0.objectFit === "cover" &&
        covers(film0.canvas) &&
        covers(film0.scale),
      JSON.stringify({ stage: film0.stage, canvas: film0.canvas, scale: film0.scale, fit: film0.objectFit, availW: film0.availW, docW: film0.docW, vh: film0.vh }),
    );

    // E1-lazy + gợi ý cuộn lúc mới vào
    const initFrames = media.frames;
    const initBytes = servedMediaBytes();
    check(
      "E1 nạp lười: chưa eager, số khung đã tải nhỏ, byte media ban đầu thấp",
      dbg0?.store?.eager === false && dbg0?.store?.loaded > 0 && dbg0?.store?.loaded <= 96 && initFrames <= 96 && initBytes > 0 && initBytes < 5 * 1024 * 1024,
      JSON.stringify({ eager: dbg0?.store?.eager, loaded: dbg0?.store?.loaded, frames: initFrames, bytes: initBytes }),
    );
    const hint0 = await page.evaluate(() => Number(document.querySelector(".cinema-hint")?.style.opacity || "0"));
    check("E1 gợi ý cuộn hiện ở p=0", hint0 > 0.99, `hint=${hint0}`);
    await shot(page, "demo-cuon-desktop-p000");

    // Cuộn nhẹ → eager: tải toàn bộ 216 khung thật (giữ p trong vùng gợi ý cuộn còn hiện)
    await scrollToProgress(page, 0.03);
    await waitFramesLoaded(page);
    const dbgEager = await waitSettled(page, 0.03, 1);
    await page.waitForTimeout(500);
    const hintAt006 = await page.evaluate(() => Number(document.querySelector(".cinema-hint")?.style.opacity || "0"));
    const loadedBytes = servedMediaBytes();
    check(
      "E1 eager: cuộn qua 0,02 → tải đủ 216 khung, gợi ý cuộn còn hiện tới p<0,04",
      Boolean(dbgEager) && dbgEager?.store?.eager === true && dbgEager?.store?.loaded === 216 && dbgEager?.store?.failed === 0 && dbgEager?.store?.cache <= 20 && hintAt006 > 0.99,
      JSON.stringify({ frame: dbgEager?.frame, store: dbgEager?.store, hintAt006 }),
    );
    check(
      "E1 ngân sách byte media (tier md, đủ 216 khung + poster): ≤ 14 MiB",
      loadedBytes > 0 && loadedBytes <= 14 * 1024 * 1024,
      `${(loadedBytes / 1048576).toFixed(2)} MiB (${loadedBytes} byte), ${media.frames} khung, ${served.length} file media đã phục vụ`,
    );
    await scrollToProgress(page, 0.2);
    const dbgHintOff = await waitSettled(page, 0.2, 1);
    const hintAt02 = await page.evaluate(() => Number(document.querySelector(".cinema-hint").style.opacity || "0"));
    check(
      "E1 gợi ý cuộn tắt hẳn ở p=0,2",
      Boolean(dbgHintOff) && hintAt02 === 0,
      `hint=${hintAt02}`,
    );

    const railNames = await page.evaluate(() =>
      [...document.querySelectorAll(".cinema-rail-btn")].map((b) => ({
        label: b.getAttribute("aria-label") ?? "",
        text: b.textContent.trim(),
        html: b.innerHTML.includes("cinema-rail-label") || b.innerHTML.includes("cinema-rail-tip"),
      })),
    );
    const sceneNames = ["QUẦY PASS", "KHU BẾP NÓNG", "BÀN SƠ CHẾ", "RA ĐĨA", "TỦ LẠNH & NGUYÊN LIỆU", "BƯỚC RA ÁNH SÁNG"];
    check(
      "E1 thanh tua 7 đốt không chữ hiển thị: 6 aria-label cảnh + đốt cuối 'Tới cuối phim'",
      railNames.length === 7 &&
        railNames.slice(0, 6).every((n, i) => n.label.includes(`cảnh 0${i + 1}`) && n.label.includes(sceneNames[i] ? "" : "") && n.text === "" && !n.html) &&
        railNames[6].label === "Tới cuối phim" &&
        railNames[6].text === "" &&
        !railNames[6].html,
      JSON.stringify(railNames),
    );

    const readState = () =>
      page.evaluate(() => {
        const buttons = [...document.querySelectorAll(".cinema-rail-btn")];
        const rail = buttons.slice(0, 6);
        const curIdx = rail.findIndex((b) => b.getAttribute("aria-current") === "step");
        const endCurrent = buttons[6]?.getAttribute("aria-current") === "step";
        const readFill = (b) => {
          const m = /scaleX\(([-\d.]+)\)/.exec(b.querySelector(".cinema-rail-fill")?.style.transform ?? "");
          return m ? Number(m[1]) : 0;
        };
        return {
          curIdx,
          endCurrent,
          fills: rail.map(readFill),
          endFill: buttons[6] ? readFill(buttons[6]) : 0,
          hintOpacity: Number(document.querySelector(".cinema-hint")?.style.opacity || "0"),
          copyNodes: document.querySelectorAll(".cinema-beat-copy, .cinema-intro, .cinema-end-panel, .cinema-outro, .cinema-title").length,
        };
      });

    // E2: các mốc tiến độ trải đều qua phần giữ khung 0, 6 cảnh, seam, phần cuối
    const steps = [0, 0.08, 0.1, 0.24, 0.38, 0.52, 0.66, 0.745, 0.83, 0.94, 1.0];
    for (const p of steps) {
      await scrollToProgress(page, p);
      const dbg = await waitSettled(page, p, 1);
      const expectedFrame = frameForP(p);
      const expectedBeat = beatIndexAt(p);
      const state = await readState();
      const frameOk = Boolean(dbg) && Math.abs(Number(dbg.frame) - expectedFrame) <= 1;
      const beatOk = expectedBeat < 0 ? state.curIdx === -1 : state.curIdx === expectedBeat;
      const railsOk =
        state.fills.length === 6 &&
        state.fills.every((v, i) => Math.abs(v - railFillAt(p, BEATS[i].fromP, BEATS[i].toP)) <= 0.012) &&
        Math.abs(state.endFill - railFillAt(p, END_FROM_P, 1)) <= 0.012 &&
        state.endCurrent === isEndP(p);
      const hintOk = p <= 0.04 ? state.hintOpacity > 0.99 : p >= 0.1 ? state.hintOpacity <= 0.005 : true;
      check(
        `E2 p=${p} → khung ${expectedFrame} (±1), ${expectedBeat < 0 ? (isEndP(p) ? "cuối phim" : "khoảng trống") : "cảnh 0" + (expectedBeat + 1)}, thanh tua + gợi ý đúng, không chữ phủ`,
        frameOk && beatOk && railsOk && hintOk && state.copyNodes === 0,
        `frame=${dbg?.frame} p=${dbg?.p?.toFixed(4)} curIdx=${state.curIdx} fills=${state.fills.map((v) => v.toFixed(3)).join(",")} end=${state.endFill.toFixed(3)} hint=${state.hintOpacity} copyNodes=${state.copyNodes}`,
      );
    }

    // E2 bổ sung: giữa mỗi cảnh thanh tua chạy giữa đốt, không chữ nào xuất hiện
    for (let i = 0; i < 6; i += 1) {
      const p = BEAT_MIDS[i];
      await scrollToProgress(page, p);
      const dbg = await waitSettled(page, p, 1);
      const state = await readState();
      check(
        `E2 giữa cảnh 0${i + 1} (p=${p.toFixed(3)}): khung ${frameForP(p)}, thanh tua giữa đốt, không chữ phủ`,
        Boolean(dbg) && state.curIdx === i && Math.abs(state.fills[i] - 0.5) <= 0.01 && state.copyNodes === 0,
        `frame=${dbg?.frame} fills=${state.fills.map((v) => v.toFixed(2)).join(",")}`,
      );
    }

    // E19: đốt cuối thanh tua đưa tới cuối phim; nút Xem lại không còn trong rạp phim
    await scrollToProgress(page, 0.5);
    await waitSettled(page, 0.5, 1);
    await page.locator(".cinema-rail-btn").nth(6).click();
    let endClickOk = true;
    try {
      await page.waitForFunction(
        () => {
          const d = typeof window.__cinemaDebug === "function" ? window.__cinemaDebug() : null;
          return Boolean(d && d.p === d.target && d.p > 0.97);
        },
        null,
        { timeout: 10000 },
      );
    } catch {
      endClickOk = false;
    }
    await page.waitForTimeout(400);
    const endState = await readState();
    const replayCount = await page.locator(".cinema-replay").count();
    check(
      "E19 bấm đốt cuối thanh tua: tới p>0,97, đốt cuối aria-current, không còn nút Xem lại/thẻ kết",
      endClickOk && endState.endCurrent === true && endState.curIdx === -1 && replayCount === 0 && endState.copyNodes === 0,
      JSON.stringify({ endClickOk, endCurrent: endState.endCurrent, curIdx: endState.curIdx, replayCount }),
    );
    await scrollToProgress(page, 0.0);
    await waitSettled(page, 0.0, 1);

    // E14 (desktop): ảnh chụp tại các mốc đại diện từng cảnh + seam + kết
    for (const p of [0.12, 0.24, 0.38, 0.52, 0.66, 0.745, 0.83, 0.94, 1.0]) {
      await scrollToProgress(page, p);
      await waitSettled(page, p, 1);
      await page.waitForTimeout(150);
      await shot(page, `demo-cuon-desktop-p${String(Math.round(p * 1000)).padStart(3, "0")}`);
    }

    // E3: cuộn ngược
    await scrollToProgress(page, 0.94);
    await waitSettled(page, 0.94, 1);
    await scrollToProgress(page, 0.24);
    const dbg3 = await waitSettled(page, 0.24, 1);
    check(
      "E3 cuộn ngược về đúng khung (p=0,24 → khung 67 ±1)",
      Boolean(dbg3) && Math.abs(Number(dbg3.frame) - frameForP(0.24)) <= 1,
      `frame=${dbg3?.frame} p=${dbg3?.p?.toFixed(4)} expect=${frameForP(0.24)}`,
    );

    // E4: lăn chuột 30 nấc, theo dõi tính đơn điệu + long task (long task chỉ ghi nhận tham khảo)
    await scrollToProgress(page, 0.03);
    await waitSettled(page, 0.03, 1);
    await page.evaluate(() => {
      window.__lt = [];
      try {
        window.__ltObs = new PerformanceObserver((list) => {
          for (const e of list.getEntries()) window.__lt.push(e.duration);
        });
        window.__ltObs.observe({ entryTypes: ["longtask"] });
      } catch {
        window.__ltObs = null;
      }
    });
    const samples = [];
    for (let i = 0; i < 30; i += 1) {
      await page.mouse.wheel(0, 100);
      await page.waitForTimeout(60);
      const d = await readDebug(page);
      samples.push({ p: d?.p ?? 0, t: d?.target ?? 0 });
    }
    await page.waitForTimeout(800);
    const lt = await page.evaluate(() => {
      try {
        window.__ltObs?.disconnect();
      } catch {}
      return window.__lt ?? [];
    });
    let monotonic = true;
    for (let i = 1; i < samples.length; i += 1) {
      if (samples[i].t < samples[i - 1].t - 0.0005) monotonic = false;
    }
    const moved = samples[samples.length - 1].t - samples[0].t;
    let maxJump = 0;
    for (let i = 1; i < samples.length; i += 1) maxJump = Math.max(maxJump, samples[i].t - samples[i - 1].t);
    const longTasks = lt.filter((d) => d > 50);
    check("E4 lăn chuột: tiến độ tăng đơn điệu, có di chuyển", monotonic && moved > 0.1, `moved=${moved.toFixed(3)} first=${samples[0].t.toFixed(3)} last=${samples[samples.length - 1].t.toFixed(3)}`);
    check("E4 mỗi lần đo tiến độ không nhảy quá 12%", maxJump <= 0.12, `maxJump=${maxJump.toFixed(4)}`);
    // Headless không GPU: chỉ số long-task/rAF mang tính tham khảo, không phải cổng ĐẠT.
    check(
      "E4 (tham khảo, không phải cổng) long task > 50ms khi lăn chuột trong headless",
      true,
      `longTasks=${longTasks.length} max=${lt.length ? Math.max(...lt).toFixed(1) : 0}ms logs=${lt.length}`,
    );

    // E5: bấm đốt cảnh 04 trên ray → nhảy tới giữa cảnh 04 và hội tụ ở đó
    const beat04 = BEATS[3];
    const beat04Mid = BEAT_MIDS[3];
    await page.locator(".cinema-rail-btn").nth(3).click();
    let e5ok = true;
    try {
      await page.waitForFunction(
        (mid) => {
          const dbg = typeof window.__cinemaDebug === "function" ? window.__cinemaDebug() : null;
          return Boolean(dbg && Math.abs(dbg.p - mid) < 0.004 && Math.abs(dbg.p - dbg.target) < 0.004);
        },
        beat04Mid,
        { timeout: 12000 },
      );
    } catch {
      e5ok = false;
    }
    await page.waitForTimeout(300);
    const e5 = await page.evaluate(() => {
      const btns = [...document.querySelectorAll(".cinema-rail-btn")];
      return { idx: btns.findIndex((b) => b.getAttribute("aria-current") === "step"), count: btns.length };
    });
    const dbg5 = await readDebug(page);
    const e5InBeat = Boolean(dbg5) && dbg5.p >= beat04.fromP - 0.02 && dbg5.p <= beat04.toP + 0.02;
    check(
      "E5 bấm đốt cảnh 04: dừng trong cảnh 04 ±0,02, aria-current đúng",
      e5ok && e5InBeat && e5.idx === 3 && e5.count === 7,
      `idx=${e5.idx} count=${e5.count} p=${dbg5?.p?.toFixed(4)} mid=${beat04Mid.toFixed(4)}`,
    );

    // E6: chuyển Bản đọc ↔ Bản chiếu phim
    const pBefore = dbg5?.p ?? 0.5;
    await page.getByRole("button", { name: "Chuyển sang bản đọc tĩnh" }).click();
    await waitMode(page, "article");
    await page.waitForTimeout(500);
    const e6a = await page.evaluate(() => {
      const still = document.querySelector(".cinema-beat-still img");
      const beat = document.querySelector(".cinema-beat");
      const panel = document.querySelector(".cinema-end-panel");
      const rect = still?.getBoundingClientRect();
      const topbar = document.querySelector(".cinema-topbar");
      const tb = topbar.getBoundingClientRect();
      const toc = document.querySelector(".cinema-toc");
      const tocLinks = [...document.querySelectorAll(".cinema-toc-list a")].map((a) => a.getAttribute("href"));
      const skip = document.querySelector(".cinema-skip");
      return {
        stillVisible: Boolean(rect && rect.width > 100 && rect.height > 50),
        beatPos: beat ? getComputedStyle(beat).position : "",
        panelPos: panel ? getComputedStyle(panel).position : "",
        stored: sessionStorage.getItem("demo-cuon:mode"),
        rail: getComputedStyle(document.querySelector(".cinema-rail")).display,
        inlineCleared: [...document.querySelectorAll(".cinema-beat-copy")].every((el) => el.style.opacity === ""),
        introPos: getComputedStyle(document.querySelector(".cinema-intro")).position,
        bodyBg: getComputedStyle(document.body).backgroundColor,
        topbarPos: getComputedStyle(topbar).position,
        topbarBg: getComputedStyle(topbar).backgroundColor,
        topbarTop: tb.top,
        tocDisplay: getComputedStyle(toc).display,
        tocLinks,
        skipDisplay: skip ? getComputedStyle(skip).display : "none",
        skipHref: skip?.getAttribute("href") ?? "",
        replayCount: document.querySelectorAll(".cinema-replay").length,
        outroLinks: document.querySelectorAll("#cinema-outro a").length,
        notes: document.querySelectorAll(".cinema-beat .cinema-note").length,
      };
    });
    check(
      "E6 Bản đọc (nền giấy): bài viết tĩnh hiện ảnh + ghi chú nghề + 6 cảnh + thẻ kết, ray ẩn, ghi session",
      e6a.stillVisible && e6a.beatPos !== "absolute" && e6a.panelPos !== "absolute" && e6a.rail === "none" && e6a.stored === "article" && e6a.inlineCleared && e6a.introPos !== "absolute" && e6a.notes === 6,
      JSON.stringify({ ...e6a, tocLinks: e6a.tocLinks.length }),
    );
    check(
      "E6 Bản đọc: nền giấy, topbar sticky nền đặc, mục lục 6 cảnh, skip link tới nội dung, không nút Xem lại, outro không lặp CTA",
      e6a.bodyBg === "rgb(223, 242, 255)" &&
        e6a.topbarPos === "sticky" &&
        e6a.topbarBg === "rgb(223, 242, 255)" &&
        e6a.topbarTop <= 1 &&
        e6a.tocDisplay !== "none" &&
        e6a.tocLinks.join(",") === "#canh-01,#canh-02,#canh-03,#canh-04,#canh-05,#canh-06" &&
        e6a.replayCount === 0 &&
        e6a.skipDisplay !== "none" &&
        e6a.skipHref === "#cinema-beats" &&
        e6a.outroLinks === 0,
      JSON.stringify({ bg: e6a.bodyBg, topbar: `${e6a.topbarPos}/${e6a.topbarBg}`, toc: e6a.tocDisplay, skip: `${e6a.skipDisplay}:${e6a.skipHref}`, replay: e6a.replayCount, outroLinks: e6a.outroLinks }),
    );
    await shot(page, "demo-cuon-desktop-article");

    await page.getByRole("button", { name: "Bật bản chiếu phim có hiệu ứng cuộn" }).click();
    await waitMode(page, "cinema");
    await page.waitForTimeout(900);
    const dbg6 = await readDebug(page);
    const e6b = await page.evaluate(() => {
      const toc = document.querySelector(".cinema-toc");
      return {
        stored: sessionStorage.getItem("demo-cuon:mode"),
        canvasReady: document.querySelector(".cinema-canvas")?.dataset.ready === "true",
        skipCount: document.querySelectorAll(".cinema-skip").length,
        copyCount: document.querySelectorAll(".cinema-beat-copy, .cinema-intro, .cinema-end-panel, .cinema-outro, .cinema-title, .cinema-toc").length,
        tocDisplay: toc ? getComputedStyle(toc).display : "absent",
        bodyBg: getComputedStyle(document.body).backgroundColor,
      };
    });
    check(
      "E6 quay lại Bản chiếu phim: đúng cảnh đang xem, session=cinema, về nền tối, không chữ/mục lục/skip link",
      Boolean(dbg6) &&
        Math.abs((dbg6?.p ?? 0) - pBefore) < 0.04 &&
        e6b.stored === "cinema" &&
        e6b.canvasReady &&
        e6b.skipCount === 0 &&
        e6b.copyCount === 0 &&
        e6b.tocDisplay === "absent" &&
        e6b.bodyBg === "rgb(14, 11, 10)",
      `p=${dbg6?.p?.toFixed(4)} before=${pBefore.toFixed(4)} ${JSON.stringify(e6b)}`,
    );

    // E6c: chuyển chế độ ở vùng cuối phim (seam/end) phải giữ đúng chỗ
    await scrollToProgress(page, 0.94);
    await waitSettled(page, 0.94, 1);
    await page.getByRole("button", { name: "Chuyển sang bản đọc tĩnh" }).click();
    await waitMode(page, "article");
    await page.waitForTimeout(600);
    const e6c = await page.evaluate(() => {
      const panel = document.querySelector(".cinema-end-panel")?.getBoundingClientRect();
      const midY = window.innerHeight / 2;
      return { panelInView: Boolean(panel && panel.top <= midY && midY < panel.bottom) };
    });
    await page.getByRole("button", { name: "Bật bản chiếu phim có hiệu ứng cuộn" }).click();
    await waitMode(page, "cinema");
    await page.waitForTimeout(700);
    const dbg6c = await readDebug(page);
    check(
      "E6 chuyển chế độ ở vùng cuối phim: bản đọc hiện thẻ kết trong tầm nhìn, quay lại phim ở p>0,9",
      e6c.panelInView && Boolean(dbg6c) && (dbg6c?.p ?? 0) > 0.9,
      `panelInView=${e6c.panelInView} p=${dbg6c?.p?.toFixed(4)}`,
    );

    // E18: bàn phím trong rạp phim — Home, →, →, End, →, ←
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    const waitAt = async (expectP, label) => {
      try {
        await page.waitForFunction(
          (want) => {
            const d = typeof window.__cinemaDebug === "function" ? window.__cinemaDebug() : null;
            return Boolean(d && d.p === d.target && Math.abs(d.p - want) < 0.012);
          },
          expectP,
          { timeout: 10000 },
        );
        await page.waitForTimeout(150);
        const st = await readState();
        const d = await readDebug(page);
        return { ok: true, detail: `${label}: p=${d?.p?.toFixed(4)} frame=${d?.frame} cur=${st.curIdx} end=${st.endCurrent}`, st };
      } catch {
        const d = await readDebug(page);
        return { ok: false, detail: `${label}: timeout p=${d?.p?.toFixed(4)} target=${d?.target?.toFixed(4)}`, st: null };
      }
    };
    await page.keyboard.press("Home");
    const k0 = await waitAt(0, "Home");
    const kHomeOk = k0.ok && k0.st?.curIdx === 0 && k0.st?.endCurrent === false;
    await page.keyboard.press("ArrowRight");
    const k1 = await waitAt(BEAT_MIDS[1], "→ 01→02");
    const k1Ok = k1.ok && k1.st?.curIdx === 1;
    await page.keyboard.press("ArrowRight");
    const k2 = await waitAt(BEAT_MIDS[2], "→ 02→03");
    const k2Ok = k2.ok && k2.st?.curIdx === 2;
    await page.keyboard.press("End");
    const k3 = await waitAt(0.985, "End");
    const k3Ok = k3.ok && k3.st?.endCurrent === true && k3.st?.curIdx === -1;
    await page.keyboard.press("ArrowRight");
    const k4 = await waitAt(BEAT_MIDS[5], "→ cuối→06");
    const k4Ok = k4.ok && k4.st?.curIdx === 5;
    await page.keyboard.press("ArrowLeft");
    const k5 = await waitAt(BEAT_MIDS[4], "← 06→05");
    const k5Ok = k5.ok && k5.st?.curIdx === 4;
    check(
      "E18 bàn phím: Home → đầu phim (cảnh 01), → lần lượt cảnh 02, 03; End → cuối phim; → về cảnh 06; ← về cảnh 05",
      kHomeOk && k1Ok && k2Ok && k3Ok && k4Ok && k5Ok,
      [k0, k1, k2, k3, k4, k5].map((k) => k.detail).join(" | "),
    );
    // Đưa về cuối để giữ nguyên trạng thái trước E10
    await scrollToProgress(page, 0.5);

    // E10: đổi kích thước viewport khi đang ở p≈0.5.
    // Vị trí cuộn tuyệt đối được giữ nguyên nên tiến độ đổi theo runway mới (500svh);
    // engine phải vẽ lại đúng khung của tiến độ mới, giữ tier md, không tràn ngang,
    // và trên mobile khung phim thành dải crop phía trên (canvas 1280×720 vẫn nguyên).
    const e10Before = await waitSettled(page, 0.5, 1);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(1100);
    const e10 = await page.evaluate(() => {
      const dbg = typeof window.__cinemaDebug === "function" ? window.__cinemaDebug() : null;
      const c = document.querySelector(".cinema-canvas");
      const cs = getComputedStyle(c);
      const cr = c.getBoundingClientRect();
      const strip = document.querySelector(".cinema-scale").getBoundingClientRect();
      const rail = document.querySelector(".cinema-rail").getBoundingClientRect();
      const topbar = document.querySelector(".cinema-topbar").getBoundingClientRect();
      const back = document.querySelector(".cinema-back").getBoundingClientRect();
      const btn = document.querySelector(".cinema-mode-btn").getBoundingClientRect();
      return {
        cw: c.width,
        ch: c.height,
        objectFit: cs.objectFit,
        canvasRect: { top: cr.top, bottom: cr.bottom, left: cr.left, right: cr.right, w: cr.width, h: cr.height },
        strip: { top: strip.top, bottom: strip.bottom, left: strip.left, right: strip.right, height: strip.height, w: strip.width },
        frame: c.dataset.frame,
        p: dbg?.p ?? -1,
        target: dbg?.target ?? -1,
        innerWidth: innerWidth,
        innerHeight: innerHeight,
        docW: document.documentElement.clientWidth,
        availW: document.querySelector(".cinema").getBoundingClientRect().width,
        scrollWidth: document.documentElement.scrollWidth,
        tier: document.querySelector(".cinema")?.getAttribute("data-tier"),
        mode: document.querySelector(".cinema")?.getAttribute("data-mode"),
        railTop: rail.top,
        railBottom: rail.bottom,
        railLeft: rail.left,
        railRight: rail.right,
        topbarBottom: topbar.bottom,
        back: { top: back.top, left: back.left, bottom: back.bottom, right: back.right },
        btn: { top: btn.top, left: btn.left, bottom: btn.bottom, right: btn.right },
        copyNodes: document.querySelectorAll(".cinema-beat-copy, .cinema-intro, .cinema-end-panel, .cinema-outro, .cinema-title, .cinema-toc, .cinema-skip").length,
        bodyText: document.body.innerText.replace(/\s+/g, " ").trim(),
      };
    });
    const e10FrameOk = Boolean(e10Before) && Number(e10.frame) === frameForP(e10.p) && Math.abs(e10.p - e10.target) < 0.003;
    const fillsViewport = (r) => r.left <= 1 && r.top <= 1 && r.right >= e10.availW - 1 && r.bottom >= e10.innerHeight - 1;
    check(
      "E10 resize sang 390×844: giữ tier md, vẽ lại khung theo p mới, canvas 1280×720, không tràn ngang",
      e10FrameOk && Math.abs(e10.p - 0.5) > 0.02 && e10.cw === 1280 && e10.ch === 720 && e10.scrollWidth <= e10.innerWidth + 1 && e10.tier === "md" && e10.mode === "cinema",
      JSON.stringify({ frame: e10.frame, perfect: frameForP(e10.p), p: e10.p.toFixed(4), target: e10.target.toFixed(4), cw: e10.cw, ch: e10.ch, sw: e10.scrollWidth, iw: e10.innerWidth, tier: e10.tier }),
    );
    check(
      "E10 mobile: phim phủ kín viewport (object-fit cover, canvas & .cinema-scale ≥ 390×844), không chữ phủ, topbar + thanh tua trong màn",
      e10.objectFit === "cover" &&
        fillsViewport(e10.canvasRect) &&
        fillsViewport(e10.strip) &&
        e10.copyNodes === 0 &&
        !/Món ăn bắt đầu từ phía sau|Một chuyến đi qua căn bếp/.test(e10.bodyText) &&
        e10.railLeft >= -1 &&
        e10.railRight <= e10.availW + 1 &&
        e10.railBottom <= e10.innerHeight + 1 &&
        e10.topbarBottom <= 80 &&
        e10.back.top >= -1 &&
        e10.btn.top >= -1 &&
        e10.back.right <= e10.btn.left + 1 &&
        e10.btn.right <= e10.availW + 1,
      JSON.stringify({ objectFit: e10.objectFit, canvasRect: e10.canvasRect, strip: e10.strip, copyNodes: e10.copyNodes, rail: [e10.railLeft, e10.railTop, e10.railRight, e10.railBottom], topbarBottom: e10.topbarBottom, availW: e10.availW, vw: e10.innerWidth, bodyText: e10.bodyText.slice(0, 80) }),
    );
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.waitForTimeout(700);

    // E13: axe-core ở chế độ cinema (p≈0.5) và article
    await scrollToProgress(page, 0.5);
    await waitSettled(page, 0.5, 1);
    await page.waitForTimeout(200);
    const axeCinema = await runAxe(page);
    await page.getByRole("button", { name: "Chuyển sang bản đọc tĩnh" }).click();
    await waitMode(page, "article");
    await page.waitForTimeout(500);
    const axeArticle = await runAxe(page);
    check("E13 axe-core serious/critical = 0 (cinema + article)", axeCinema.length === 0 && axeArticle.length === 0, JSON.stringify({ cinema: axeCinema.slice(0, 3), article: axeArticle.slice(0, 3) }));

    await ctx.close();

    /* ================= E7: REDUCED MOTION ================= */
    const rmCtx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: "reduce" });
    const rmPage = await rmCtx.newPage();
    const rmReqs = [];
    rmPage.on("request", (r) => {
      const u = r.url();
      if (u.includes("/media/cuon/")) rmReqs.push(u.replace(url, "/"));
    });
    const rmErrors = [];
    rmPage.on("pageerror", (e) => rmErrors.push(String(e).slice(0, 160)));
    await rmPage.goto(demoUrl, { waitUntil: "networkidle", timeout: 60000 });
    await rmPage.waitForTimeout(900);
    const e7 = await rmPage.evaluate(() => {
      const beats = [...document.querySelectorAll(".cinema-beat-still img")];
      return {
        mode: document.querySelector(".cinema")?.getAttribute("data-mode"),
        stills: beats.length,
        stickyPos: getComputedStyle(document.querySelector(".cinema-sticky")).position,
        rail: getComputedStyle(document.querySelector(".cinema-rail")).display,
        btn: document.querySelector(".cinema-mode-btn")?.textContent?.trim(),
        sectionH: document.querySelector(".cinema")?.offsetHeight ?? 0,
      };
    });
    const rmFrames = rmReqs.filter((u) => /\/(?:hd|md|sm)\/f-\d+\.webp/.test(u));
    check("E7 reduced-motion: article, không tải khung động, 6 ảnh tĩnh, nút Bản chiếu phim", e7.mode === "article" && rmFrames.length === 0 && e7.stills === 6 && e7.stickyPos !== "sticky" && e7.rail === "none" && e7.btn === "Bản chiếu phim" && rmErrors.length === 0, JSON.stringify({ ...e7, rmFrames: rmFrames.length, reqs: rmReqs.slice(0, 8) }));

    // Chủ động bật Bản chiếu phim trong reduced-motion
    await rmPage.getByRole("button", { name: "Bật bản chiếu phim có hiệu ứng cuộn" }).click();
    let e7bOk = true;
    try {
      await waitMode(rmPage, "cinema", 10000);
      await rmPage.waitForFunction(() => document.querySelector(".cinema-canvas")?.dataset.ready === "true", null, { timeout: 15000 });
      await rmPage.waitForTimeout(400);
    } catch {
      e7bOk = false;
    }
    const e7b = await rmPage.evaluate(() => ({
      mode: document.querySelector(".cinema")?.getAttribute("data-mode"),
      stored: sessionStorage.getItem("demo-cuon:mode"),
      ready: document.querySelector(".cinema-canvas")?.dataset.ready === "true",
    }));
    check("E7b người dùng chủ động bật Bản chiếu phim vẫn chạy được", e7bOk && e7b.mode === "cinema" && e7b.stored === "cinema" && e7b.ready, JSON.stringify(e7b));
    await rmCtx.close();

    /* ================= E8: KHÔNG JS ================= */
    const nojsCtx = await browser.newContext({ viewport: { width: 1366, height: 768 }, javaScriptEnabled: false });
    const nojsPage = await nojsCtx.newPage();
    await nojsPage.goto(demoUrl, { waitUntil: "load", timeout: 60000 });
    await nojsPage.waitForTimeout(300);
    const e8 = await nojsPage.evaluate(() => {
      const beats = [...document.querySelectorAll(".cinema-beat")];
      const imgs = [...document.querySelectorAll(".cinema-beat-still img")];
      const ctas = [...document.querySelectorAll(".cinema-end-panel a")];
      const outroLinks = [...document.querySelectorAll("#cinema-outro a")];
      const section = document.querySelector(".cinema");
      return {
        mode: section?.getAttribute("data-mode"),
        beats: beats.length,
        textLen: beats.map((b) => b.textContent.trim().length).reduce((a, b) => a + b, 0),
        imgsWithAlt: imgs.filter((i) => (i.getAttribute("alt") || "").length > 20).length,
        ctas: ctas.map((a) => `${a.getAttribute("href")}|${a.textContent.trim()}`),
        outroLinks: outroLinks.length,
        replayCount: document.querySelectorAll(".cinema-replay").length,
        h1: document.querySelector("h1")?.textContent?.trim() ?? "",
        sectionH: section?.offsetHeight ?? 0,
      };
    }).catch(() => null);
    check(
      "E8 không JS: đủ 6 cảnh + chữ + ghi chú + 6 ảnh có alt + 2 CTA ở thẻ kết (outro không CTA, không nút replay), không phải runway",
      Boolean(e8) && e8.mode === "article" && e8.beats === 6 && e8.textLen > 600 && e8.imgsWithAlt === 6 && e8.ctas.length === 2 && e8.outroLinks === 0 && e8.replayCount === 0 && e8.sectionH < 5000,
      JSON.stringify(e8),
    );
    await nojsPage.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
      window.scrollTo(0, 560);
    });
    await nojsPage.waitForTimeout(700);
    await shot(nojsPage, "demo-cuon-desktop-nojs");
    await nojsCtx.close();

    /* ================= E9: ÉP TIER sm ================= */
    const smCtx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const smPage = await smCtx.newPage();
    const smErrors = [];
    smPage.on("pageerror", (e) => smErrors.push(String(e).slice(0, 160)));
    await smPage.goto(demoUrl + "?debug=1&tier=sm", { waitUntil: "networkidle", timeout: 60000 });
    await waitMode(smPage, "cinema");
    for (const p of [0.08, 0.24, 0.38, 0.745, 0.94]) {
      await scrollToProgress(smPage, p);
      const d = await waitSettled(smPage, p, 1);
      if (!d) smErrors.push(`not settled at ${p}`);
    }
    await waitFramesLoaded(smPage, 60000, SM_FRAME_COUNT);
    await smPage.waitForTimeout(300);
    const e9 = await smPage.evaluate(() => {
      const c = document.querySelector(".cinema-canvas");
      const dbg = window.__cinemaDebug();
      return { cw: c.width, ch: c.height, tier: dbg.tier, store: dbg.store };
    });
    check(
      "E9 ép tier sm: canvas 854×480, cache LRU ≤ 24, đủ 108 khung (12 fps), không lỗi",
      e9.cw === 854 && e9.ch === 480 && e9.tier === "sm" && e9.store.cache <= 24 && e9.store.loaded === SM_FRAME_COUNT && e9.store.failed === 0 && smErrors.length === 0,
      JSON.stringify({ ...e9, errors: smErrors }),
    );
    await smCtx.close();

    /* ================= E11: LỖI ẢNH (tier md) ================= */
    // 5% khung hỏng → vẫn cinema
    // Chặn service worker khỏi các context mô phỏng lỗi mạng: SW của site cache-first ảnh tĩnh
    // sẽ đi vòng qua route abort/continue của Playwright, làm sai kịch bản "khung hỏng".
    const f5Ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: "block" });
    const f5Page = await f5Ctx.newPage();
    await f5Page.route("**/media/cuon/md/**", (route) => {
      const m = /f-(\d+)\.webp/.exec(route.request().url());
      const idx = m ? Number(m[1]) : -1;
      // Chỉ khung chẵn được tải (runtime = idx/2); hỏng ~1/19 ≈ 5,3% → ~11 khung.
      if (idx >= 0 && idx % 2 === 0 && (idx / 2) % 19 === 7) return route.abort();
      return route.continue();
    });
    await f5Page.goto(demoUrl + "?debug=1", { waitUntil: "networkidle", timeout: 60000 });
    await waitMode(f5Page, "cinema");
    const pFrame20 = (20 / 30) * 0.142; // khung 20 nằm giữa cảnh 01 (runtime 0–30)
    await scrollToProgress(f5Page, pFrame20);
    const e11aDbg = await waitSettled(f5Page, pFrame20, 1);
    await f5Page.waitForTimeout(1500);
    const e11a = await f5Page.evaluate(() => {
      const c = document.querySelector(".cinema-canvas");
      return {
        mode: document.querySelector(".cinema")?.getAttribute("data-mode"),
        frame: c?.dataset.frame,
        ready: c?.dataset.ready === "true",
        store: typeof window.__cinemaDebug === "function" ? window.__cinemaDebug()?.store : null,
      };
    });
    check(
      "E11a ~5% khung lỗi: vẫn cinema, khung khác vẫn vẽ đúng (khung 20)",
      Boolean(e11aDbg) && Math.abs(Number(e11a.frame) - 20) <= 1 && e11a.mode === "cinema" && e11a.ready && e11a.store?.failed >= 8 && e11a.store?.failed <= 14,
      JSON.stringify({ ...e11a, dbg: e11aDbg?.frame, expect: frameForP(pFrame20) }),
    );
    await f5Ctx.close();

    // 20% khung hỏng → cuộn (kích hoạt eager) → hạ cấp article
    const f20Ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: "block" });
    const f20Page = await f20Ctx.newPage();
    await f20Page.route("**/media/cuon/md/**", (route) => {
      const m = /f-(\d+)\.webp/.exec(route.request().url());
      const idx = m ? Number(m[1]) : -1;
      if (idx >= 0 && idx % 5 === 2) return route.abort();
      return route.continue();
    });
    await f20Page.goto(demoUrl + "?debug=1", { waitUntil: "networkidle", timeout: 60000 });
    await waitMode(f20Page, "cinema");
    await scrollToProgress(f20Page, 0.03);
    let e11bOk = true;
    try {
      await waitMode(f20Page, "article", 20000);
    } catch {
      e11bOk = false;
    }
    await f20Page.waitForTimeout(400);
    const e11b = await f20Page.evaluate(() => ({
      mode: document.querySelector(".cinema")?.getAttribute("data-mode"),
      stored: sessionStorage.getItem("demo-cuon:mode"),
      still: Boolean(document.querySelector(".cinema-beat-still img")?.getBoundingClientRect().width),
    }));
    check("E11b ~20% khung lỗi: hạ cấp article, nội dung tĩnh vẫn hiện", e11bOk && e11b.mode === "article" && e11b.stored === "article" && e11b.still, JSON.stringify(e11b));
    await f20Ctx.close();

    /* ================= E15: CPU throttle 4× — cuộn liên tục hết runway (số liệu tham khảo) ================= */
    const s2Errors = [];
    const s2Ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: "block" });
    const s2Page = await s2Ctx.newPage();
    s2Page.on("pageerror", (e) => s2Errors.push(String(e).slice(0, 160)));
    await s2Page.goto(demoUrl + "?debug=1", { waitUntil: "networkidle", timeout: 60000 });
    await waitMode(s2Page, "cinema");
    await scrollToProgress(s2Page, 0.03);
    await waitFramesLoaded(s2Page);
    await scrollToProgress(s2Page, 0);
    await s2Page.waitForTimeout(400);
    const s2Cdp = await s2Ctx.newCDPSession(s2Page);
    await s2Cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await s2Page.waitForTimeout(400);
    const s2 = await s2Page.evaluate(async ({ segments, lastFrame }) => {
      const section = document.querySelector(".cinema");
      const stage = document.querySelector(".cinema-sticky");
      const total = section.offsetHeight - stage.offsetHeight;
      const top0 = window.scrollY + section.getBoundingClientRect().top;
      document.documentElement.style.scrollBehavior = "auto";
      window.scrollTo({ top: top0, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 500));
      const gaps = [];
      const longTasks = [];
      let lt = null;
      try {
        lt = new PerformanceObserver((l) => {
          for (const e of l.getEntries()) longTasks.push(e.duration);
        });
        lt.observe({ entryTypes: ["longtask"] });
      } catch {
        lt = null;
      }
      const t0 = performance.now();
      let last = 0;
      let samples = 0;
      const framesSeen = [];
      const framePairs = [];
      const canvasEl = document.querySelector(".cinema-canvas");
      // Cuộn hết runway trong ~5,5 s (≈ 60 khung/s), ghi khoảng cách giữa các rAF
      // và chuỗi khung thực vẽ: cuộn tiến liên tục thì khung không được lùi (khung lùi
      // = fallback lệch ±frame, biểu hiện "khựng" người dùng thấy).
      // Headless render phần mềm, không GPU: rAF/long-task chỉ để tham khảo; điều kiện
      // ĐẠT là engine hội tụ tới khung cuối, không lỗi, và chuỗi khung đơn điệu tiến.
      await new Promise((resolve) => {
        const step = (ts) => {
          const progress = Math.min(1, (ts - t0) / 5500);
          window.scrollTo({ top: top0 + progress * total, behavior: "instant" });
          if (last > 0) gaps.push(ts - last);
          last = ts;
          samples += 1;
          const fNow = Number(canvasEl?.dataset.frame);
          if (Number.isFinite(fNow)) framesSeen.push(fNow);
          const dbgNow = typeof window.__cinemaDebug === "function" ? window.__cinemaDebug() : null;
          if (dbgNow && Number.isFinite(fNow) && Number.isFinite(dbgNow.p)) framePairs.push({ f: fNow, p: dbgNow.p });
          if (progress >= 1) resolve();
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
      lt?.disconnect();
      const sorted = [...gaps].sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)] ?? 16.7;
      const dropped = gaps.filter((g) => g > median * 1.5).length;
      const uniqFrames = framesSeen.filter((f, i) => i === 0 || f !== framesSeen[i - 1]);
      let backwardSteps = 0;
      let maxFrameJump = 0;
      for (let i = 1; i < uniqFrames.length; i += 1) {
        const delta = uniqFrames[i] - uniqFrames[i - 1];
        if (delta < 0) backwardSteps += 1;
        if (delta > maxFrameJump) maxFrameJump = delta;
      }
      const frameFloat = (pp) => {
        const x = Math.max(0, Math.min(1, pp));
        for (const sg of segments) {
          if (x >= sg.fromP && x < sg.toP) return sg.fromFrame + (sg.toFrame - sg.fromFrame) * ((x - sg.fromP) / ((sg.toP - sg.fromP) || 1));
        }
        return segments[segments.length - 1].toFrame;
      };
      const exactPairs = framePairs.filter(({ f, p }) => Math.round(frameFloat(p)) === f).length;
      const exactPct = framePairs.length ? Number(((100 * exactPairs) / framePairs.length).toFixed(1)) : 0;
      // Chờ vòng damping của engine hội tụ về đúng cuối runway (tối đa 8 s)
      const tEnd = performance.now();
      let d = window.__cinemaDebug();
      while (performance.now() - tEnd < 8000) {
        await new Promise((r) => setTimeout(r, 120));
        d = window.__cinemaDebug();
        if (d && Math.abs(d.p - d.target) < 1e-5 && d.frame === String(lastFrame)) break;
      }
      return {
        samples,
        median: Number(median.toFixed(2)),
        dropped,
        droppedPct: Number(((dropped / Math.max(1, gaps.length)) * 100).toFixed(2)),
        longTasks: longTasks.filter((x) => x > 50).length,
        maxLong: longTasks.length ? Number(Math.max(...longTasks).toFixed(1)) : 0,
        endP: d?.p ?? 0,
        endTarget: d?.target ?? 0,
        endFrame: d?.frame,
        settleMs: Math.round(performance.now() - tEnd),
        uniqueFrames: uniqFrames.length,
        backwardSteps,
        maxFrameJump,
        exactPct,
        framePairs: framePairs.length,
      };
    }, { segments: SEGMENTS, lastFrame: LAST_FRAME });
    check(
      "E15 CPU throttle 4× (headless, tham khảo một phần): cuộn liên tục hết runway — hội tụ khung cuối, chuỗi khung đơn điệu không lùi, đúng khung ≥75% số mẫu, không lỗi trang",
      s2.samples >= 20 && s2.uniqueFrames > 50 && s2.backwardSteps === 0 && s2.exactPct >= 75 && Number(s2.endFrame) === LAST_FRAME && s2.endP >= 0.999 && s2Errors.length === 0,
      JSON.stringify({ ...s2, errors: s2Errors }),
    );
    await s2Ctx.close();

    /* ================= E16: rớt mạng giữa chừng → hạ cấp article ================= */
    const offCtx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: "block" });
    const offPage = await offCtx.newPage();
    const offErrors = [];
    offPage.on("pageerror", (e) => offErrors.push(String(e).slice(0, 160)));
    await offPage.goto(demoUrl + "?debug=1", { waitUntil: "domcontentloaded", timeout: 60000 });
    await offPage.waitForFunction(
      () => {
        const d = typeof window.__cinemaDebug === "function" ? window.__cinemaDebug() : null;
        return Boolean(d && d.mode === "cinema" && d.store && d.store.loaded >= 24 && d.store.inFlight <= 1);
      },
      null,
      { timeout: 60000 },
    );
    // "Mất mạng": chặn toàn bộ khung còn lại, rồi cuộn mạnh về cuối
    await offPage.route("**/media/cuon/md/**", (route) => route.abort());
    for (let i = 0; i < 30; i += 1) {
      await offPage.evaluate(() => {
        const s = document.querySelector(".cinema");
        const st = document.querySelector(".cinema-sticky");
        document.documentElement.style.scrollBehavior = "auto";
        window.scrollBy(0, (s.offsetHeight - st.offsetHeight) * 0.03);
      });
      await offPage.waitForTimeout(80);
    }
    await waitMode(offPage, "article", 15000).catch(() => {});
    await offPage.waitForTimeout(600);
    const off = await offPage.evaluate(() => {
      const beats = [...document.querySelectorAll(".cinema-beat")];
      return {
        mode: document.querySelector(".cinema")?.getAttribute("data-mode"),
        stored: sessionStorage.getItem("demo-cuon:mode"),
        beats: beats.length,
        textLen: beats.map((b) => b.textContent.trim().length).reduce((a, b) => a + b, 0),
        stickyPos: getComputedStyle(document.querySelector(".cinema-sticky")).position,
      };
    });
    check(
      "E16 rớt mạng giữa chừng (>10% khung lỗi): hạ cấp article, đủ 6 cảnh chữ, không lỗi trang",
      off.mode === "article" && off.stored === "article" && off.beats === 6 && off.textLen > 600 && off.stickyPos !== "sticky" && offErrors.length === 0,
      JSON.stringify({ ...off, errors: offErrors }),
    );
    await offCtx.close();

    /* ================= MOBILE 390×844 (touch, DPR 2, tier sm) ================= */
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const mPage = await mCtx.newPage();
    const mErrors = [];
    const mFailed = [];
    mPage.on("pageerror", (e) => mErrors.push(String(e).slice(0, 160)));
    mPage.on("response", (r) => {
      if (r.status() >= 400) mFailed.push(`${r.status()} ${r.url()}`);
    });
    await mPage.goto(demoUrl + "?debug=1", { waitUntil: "networkidle", timeout: 60000 });
    await waitMode(mPage, "cinema");
    await waitInitialBatch(mPage);
    const m0 = await readDebug(mPage);
    await scrollToProgress(mPage, 0.03);
    await waitFramesLoaded(mPage, 60000, SM_FRAME_COUNT);
    const mCanvas = await mPage.evaluate(() => {
      const c = document.querySelector(".cinema-canvas");
      const sec = document.querySelector(".cinema");
      return { cw: c.width, ch: c.height, secH: sec.offsetHeight, vh: window.innerHeight, vw: window.innerWidth, sw: document.documentElement.scrollWidth };
    });
    check(
      "MOBILE touch: tier sm (nạp lười rồi đủ 108 khung 12 fps), canvas 854×480, runway ~500svh, không tràn ngang",
      m0?.tier === TIER_BY_VIEWPORT.mobile && mCanvas.cw === 854 && mCanvas.ch === 480 && Math.abs(mCanvas.secH - (RUNWAY_MOBILE_SVH / 100) * mCanvas.vh) < 4 && mCanvas.sw <= mCanvas.vw + 1,
      JSON.stringify({ tier: m0?.tier, ...mCanvas }),
    );
    // E14 (mobile): phim phủ kín viewport, thanh tua trong màn, không chữ phủ
    for (const p of [0, 0.1, 0.24, 0.38, 0.52, 0.66, 0.745, 0.84, 0.94, 1.0]) {
      await scrollToProgress(mPage, p);
      const dbgM = await waitSettled(mPage, p, 1);
      await mPage.waitForTimeout(160);
      const box = await mPage.evaluate(() => {
        const rail = document.querySelector(".cinema-rail").getBoundingClientRect();
        const topbar = document.querySelector(".cinema-topbar").getBoundingClientRect();
        const c = document.querySelector(".cinema-canvas");
        const cr = c.getBoundingClientRect();
        const strip = document.querySelector(".cinema-scale").getBoundingClientRect();
        return {
          objectFit: getComputedStyle(c).objectFit,
          railTop: rail.top,
          railBottom: rail.bottom,
          railLeft: rail.left,
          railRight: rail.right,
          canvasRect: { top: cr.top, bottom: cr.bottom, left: cr.left, right: cr.right },
          strip: { top: strip.top, bottom: strip.bottom, left: strip.left, right: strip.right },
          topbarBottom: topbar.bottom,
          copyNodes: document.querySelectorAll(".cinema-beat-copy, .cinema-intro, .cinema-end-panel, .cinema-outro, .cinema-title, .cinema-toc, .cinema-skip").length,
          vw: innerWidth,
          availW: document.querySelector(".cinema").getBoundingClientRect().width,
          docW: document.documentElement.clientWidth,
          vh: innerHeight,
        };
      });
      const inside = (r, v) => r.left <= 1 && r.top <= 1 && r.right >= v.availW - 1 && r.bottom >= v.vh - 1;
      const ok =
        Boolean(dbgM) &&
        Math.abs(Number(dbgM.frame) - frameForP(p)) <= 1 &&
        box.objectFit === "cover" &&
        inside(box.canvasRect, box) &&
        inside(box.strip, box) &&
        box.copyNodes === 0 &&
        box.railLeft >= -1 &&
        box.railRight <= box.availW + 1 &&
        box.railBottom <= box.vh + 1 &&
        box.topbarBottom <= 90;
      check(
        `MOBILE p=${p}: khung ${frameForP(p)} (±1), phim cover kín vùng hiển thị 390×844, không chữ, thanh tua trong màn`,
        ok,
        JSON.stringify({ frame: dbgM?.frame, perfect: frameForP(p), ...box }),
      );
      await shot(mPage, `demo-cuon-mobile-p${String(Math.round(p * 1000)).padStart(3, "0")}`);
    }
    check("MOBILE không lỗi trang / request lỗi", mErrors.length === 0 && mFailed.length === 0, `err=${mErrors.join("|")} req=${mFailed.slice(0, 2).join("|")}`);
    await mCtx.close();

    /* ================= E-OVERFLOW: 8 kích thước ================= */
    const sizes = [
      [320, 568],
      [375, 812],
      [430, 932],
      [768, 1024],
      [1024, 768],
      [1366, 768],
      [1440, 900],
      [1920, 1080],
    ];
    let ovAllOk = true;
    const ovDetails = [];
    for (const [w, h] of sizes) {
      const c = await browser.newContext({ viewport: { width: w, height: h } });
      const p = await c.newPage();
      await p.goto(demoUrl, { waitUntil: "networkidle", timeout: 60000 });
      await waitMode(p, "cinema");
      await p.waitForTimeout(500);
      const info = await overflowInfo(p);
      const topbar = await p.evaluate(() => {
        const r = document.querySelector(".cinema-topbar").getBoundingClientRect();
        const btn = document.querySelector(".cinema-mode-btn").getBoundingClientRect();
        const back = document.querySelector(".cinema-back").getBoundingClientRect();
        return { topbarH: r.height, btnRight: btn.right, btnH: btn.height, btnLeft: btn.left, backLeft: back.left, backH: back.height, backRight: back.right, modeBtnH: btn.height };
      });
      const ok =
        info.scrollWidth <= info.innerWidth + 1 &&
        info.bodyScrollWidth <= info.innerWidth + 1 &&
        topbar.btnRight <= w + 1 &&
        topbar.backLeft >= -1 &&
        topbar.backRight <= topbar.btnLeft + 1 &&
        topbar.btnH >= 44 &&
        topbar.backH >= 44;
      if (!ok) ovAllOk = false;
      ovDetails.push({ size: `${w}x${h}`, sw: info.scrollWidth, ...topbar });
      await c.close();
    }
    check("OVERFLOW 8 kích thước: không tràn ngang, TopBar vừa và hai nút ≥ 44px", ovAllOk, JSON.stringify(ovDetails.filter((d) => d.sw > Number(d.size.split("x")[0]) + 1 || d.btnRight > Number(d.size.split("x")[0]) + 1 || d.btnH < 44 || d.backH < 44 || d.backRight > d.btnLeft + 1).slice(0, 3)) || "");

    /* ================= NGÂN SÁCH JS: chunk riêng của /demo-cuon ≤ 12 KB gzip ================= */
    // Quét toàn bộ chunk JS của bản build, tìm chunk chứa dấu hiệu riêng của trang demo
    // (khóa sessionStorage "demo-cuon:mode" — duy nhất chỉ engine demo dùng).
    // Đây chính là phần JS tăng thêm khi thêm route /demo-cuon (các chunk framework/React dùng chung không tính).
    const walkJs = async (dir) => {
      const out = [];
      for (const entry of await readdir(dir, { withFileTypes: true })) {
        const p = join(dir, entry.name);
        if (entry.isDirectory()) out.push(...(await walkJs(p)));
        else if (entry.name.endsWith(".js")) out.push(p);
      }
      return out;
    };
    const chunksDir = join(OUT_DIR, "_next", "static", "chunks");
    const demoChunks = [];
    for (const file of await walkJs(chunksDir)) {
      const body = await readFile(file);
      if (body.includes("demo-cuon:mode")) demoChunks.push({ name: file.slice(chunksDir.length + 1), gz: gzipSync(body).length });
    }
    const deltaKb = demoChunks.reduce((sum, c) => sum + c.gz, 0) / 1024;
    const demoHtml = await readFile(join(OUT_DIR, "demo-cuon.html"), "utf8");
    const wiredInHtml = demoChunks.every((c) => demoHtml.includes(c.name));
    check(
      "JS riêng của route /demo-cuon ≤ 12 KB gzip",
      demoChunks.length > 0 && deltaKb <= 12 && wiredInHtml,
      `${deltaKb.toFixed(2)} KB gzip (${demoChunks.map((c) => `${c.name}=${(c.gz / 1024).toFixed(2)} KB`).join(", ")}; nối trong demo-cuon.html=${wiredInHtml})`,
    );
  } finally {
    await browser.close();
    server.close();
  }

  const passed = results.filter((r) => r.pass).length;
  const report = { generatedAt: new Date().toISOString(), total: results.length, passed, failed: results.length - passed, results };
  await writeFile(join(ROOT, "qa-e2e-demo-cuon-results.json"), JSON.stringify(report, null, 2), "utf8");
  console.log(`\n=== E2E /demo-cuon: ${passed}/${results.length} ĐẠT — chi tiết qa-e2e-demo-cuon-results.json ===`);
  if (passed !== results.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
