/**
 * Kiểm thử trình duyệt thật cho truyện tranh 3D “Hộp mẫu biến mất” (Chrome/Edge headless + playwright-core).
 * - Trang riêng /truyen-tranh: mở sách, điều hướng bàn phím/nút/kéo, trạng thái giữa lượt lật,
 *   Bản chữ, tiếng giấy (mặc định tắt), giảm chuyển động, WebGL tắt, mất context, CTA, responsive.
 * - Khung nhúng ở /muc-02-kham-pha#truyen-tranh: tự khởi động khi cuộn tới, toàn màn hình (focus trap,
 *   Esc, trả focus), nút “Mở tab mới”, CTA cuộn tới #thepass, fallback Bản chữ.
 * - Mặc định dùng ?tier=low để GPU phần mềm (SwiftShader) chạy nhanh; có kiểm tra riêng tier cao.
 *
 * Chạy: node scripts/e2e-comic.mjs        (ảnh chụp: qa-comic/, kết quả: qa-comic/results.json)
 *       COMIC_QUICK=1 node scripts/e2e-comic.mjs  (bỏ phần quét lâu 5 viewport/lượt lật, giữ basePath/offline)
 */
import { createServer } from "node:http";
import { readFile, stat, mkdir, writeFile } from "node:fs/promises";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "out");
const SHOT_DIR = join(ROOT, "qa-comic");
const AXE_PATH = join(ROOT, "node_modules", "axe-core", "axe.min.js");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".webmanifest": "application/manifest+json",
};

function chromeExecutable() {
  return [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].find((p) => existsSync(p));
}

async function startServer(basePath = "") {
  const server = createServer(async (req, res) => {
    try {
      let urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
      if (basePath && (urlPath === basePath || urlPath.startsWith(basePath + "/"))) {
        urlPath = urlPath.slice(basePath.length) || "/";
      }
      const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
      const filePath = normalize(join(OUT_DIR, rel));
      if (filePath !== OUT_DIR && !filePath.startsWith(OUT_DIR + sep)) {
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
      res.writeHead(200, {
        "Content-Type": MIME[extname(target).toLowerCase()] ?? "application/octet-stream",
        "Cache-Control": "no-store",
      });
      res.end(data);
    } catch {
      res.writeHead(404).end("not found");
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { server, url: `http://127.0.0.1:${server.address().port}/` };
}

const results = [];
function check(name, pass, detail = "") {
  results.push({ name, pass: Boolean(pass), detail: String(detail).slice(0, 400) });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? " — " + String(detail).slice(0, 220) : ""}`);
}
async function shot(page, name) {
  try {
    await page.screenshot({ path: join(SHOT_DIR, `${name}.png`), timeout: 20000 });
  } catch {
    /* bỏ qua ảnh lỗi */
  }
}

/** Chụp ảnh, lưu file (nếu có) và đo phân bố sáng/tương phản để phát hiện khung trắng/đen. */
async function analyzeScreenshot(page, file = null) {
  const buf = await page.screenshot({ type: "png", timeout: 20000 });
  if (file) await writeFile(file, buf);
  return page.evaluate(async (b64) => {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const blob = new Blob([bytes], { type: "image/png" });
    const bmp = await createImageBitmap(blob);
    const c = new OffscreenCanvas(160, 90);
    const ctx = c.getContext("2d");
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    let bright = 0;
    let sum = 0;
    let sum2 = 0;
    const n = px.length / 4;
    for (let i = 0; i < px.length; i += 4) {
      const l = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
      if (l > 110) bright++;
      sum += l;
      sum2 += l * l;
    }
    const mean = sum / n;
    return { bright: bright / n, mean, sd: Math.sqrt(Math.max(0, sum2 / n - mean * mean)) };
  }, buf.toString("base64"));
}

async function waitReady(page, timeout = 30000) {
  await page.waitForSelector('.comic-root[data-ready="1"]', { timeout });
  await page.waitForFunction(() => Boolean(window.__comicDebug?.()), null, { timeout });
  await page.waitForTimeout(300);
}

/** Chạy axe-core (đã inject) trên một vùng và trả về các lỗi serious/critical. */
async function axeViolations(page, selector) {
  return page.evaluate(async (sel) => {
    const root = document.querySelector(sel);
    if (!root || !window.axe) return [{ id: "axe-missing", impact: "critical", nodes: 1, target: [] }];
    const res = await window.axe.run(root, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
    });
    return res.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.length,
        target: v.nodes.slice(0, 2).map((n) => n.target.join(" ")),
      }));
  }, selector);
}

async function readDebug(page) {
  return page.evaluate(() => {
    const d = window.__comicDebug?.();
    if (!d) return null;
    const info = d.renderInfo;
    const stats = d.stats();
    return {
      state: d.state,
      spread: d.spread,
      page: d.page,
      progress: d.progress,
      mode: d.mode,
      tier: d.tier,
      restTurned: d.restTurned,
      active: d.active,
      cameraMoving: d.cameraMoving,
      textureIds: d.textureIds?.() ?? [],
      textureErrors: d.textureErrors?.() ?? {},
      renderInfo: info,
      stats: {
        p50Ms: stats.p50Ms,
        p95Ms: stats.p95Ms,
        fps: stats.fps,
        drawCalls: stats.drawCalls,
        triangles: stats.triangles,
        textures: stats.textures,
        geometries: stats.geometries,
        programs: stats.programs,
        frames: stats.frames,
      },
      canvas: (() => {
        const c = document.querySelector(".comic-canvas");
        if (!c) return null;
        const r = c.getBoundingClientRect();
        return { w: c.width, h: c.height, cw: Math.round(r.width), ch: Math.round(r.height) };
      })(),
    };
  });
}

/** Chờ lượt lật kết thúc (active = null) và camera lia xong. */
async function settle(page, timeout = 15000) {
  const start = Date.now();
  let idleSince = 0;
  while (Date.now() - start < timeout) {
    const busy = await page.evaluate(() => {
      const d = window.__comicDebug?.();
      return Boolean(d && (d.active || d.state.isTurning || d.cameraMoving));
    });
    if (!busy) {
      if (!idleSince) idleSince = Date.now();
      if (Date.now() - idleSince >= 90) return true;
    } else {
      idleSince = 0;
    }
    await page.waitForTimeout(60);
  }
  return false;
}

/** Bấm phím tới khi điều kiện restTurned/spread đạt; chờ giữa các lượt cho tới khi ổn định. */
async function pressUntil(page, keys, predicate, maxPresses = 30, timeout = 15000) {
  for (let i = 0; i < maxPresses; i++) {
    const d = await readDebug(page);
    if (d && predicate(d)) return true;
    await page.keyboard.press(keys[i % keys.length]);
    // Đợi lượt lật hoặc lia trang bắt đầu rồi kết thúc.
    await page.waitForTimeout(120);
    await settle(page, timeout);
    await page.waitForTimeout(120);
    const after = await readDebug(page);
    if (after && predicate(after)) return true;
  }
  return false;
}

async function main() {
  if (!existsSync(join(OUT_DIR, "index.html"))) {
    console.error("Chưa có out/ — chạy build trước.");
    process.exit(2);
  }
  const exe = chromeExecutable();
  if (!exe) {
    console.error("Không thấy Chrome/Edge hệ thống.");
    process.exit(2);
  }
  await mkdir(SHOT_DIR, { recursive: true });
  const base = (process.env.COMIC_BASE_PATH ?? "").replace(/\/+$/, "");
  const { server, url } = await startServer(base);
  const appUrl = (p) => `${url.replace(/\/$/, "")}${base}${p}`;
  const q = (p, params = "tier=low") => `${appUrl(p)}${params ? `?${params}` : ""}`;

  // Headless dùng GPU thật (ANGLE D3D11) khi có; fallback SwiftShader nếu máy không có GPU.
  const browser = await chromium.launch({
    executablePath: exe,
    headless: true,
    args: process.env.COMIC_FORCE_SWIFTSHADER ? ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--use-angle=swiftshader"] : ["--ignore-gpu-blocklist"],
  });

  const consoleErrors = [];
  const attachErrors = (page, label, ignoreConsole = null) => {
    page.on("console", (m) => {
      if (m.type() !== "error") return;
      const text = m.text() + " @ " + (m.location()?.url ?? "");
      // Trường hợp cố tình tắt WebGL để kiểm tra fallback: THREE tự log lỗi tạo context (đã được xử lý).
      if (ignoreConsole && ignoreConsole.test(text)) return;
      consoleErrors.push(`[${label}] ${text.slice(0, 260)}`);
    });
    page.on("pageerror", (e) => consoleErrors.push(`[${label}] ${String(e).slice(0, 240)}`));
    page.on("response", (r) => {
      if (r.status() >= 400) consoleErrors.push(`[${label}] HTTP ${r.status()} ${r.url()}`);
    });
  };

  const quick = process.env.COMIC_QUICK === "1";
  try {
    /* ================= A. Trang riêng /truyen-tranh: các khung hình chính ================= */
    if (!quick) for (const vp of [
      { w: 390, h: 844, name: "390x844" },
      { w: 768, h: 1024, name: "768x1024" },
      { w: 1024, h: 768, name: "1024x768" },
      { w: 1366, h: 768, name: "1366x768" },
      { w: 1920, h: 1080, name: "1920x1080" },
    ]) {
      const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachErrors(page, `standalone-${vp.name}`);
      await page.goto(q("/truyen-tranh"), { waitUntil: "domcontentloaded", timeout: 60000 });
      await waitReady(page, 40000);
      const closed = await readDebug(page);
      const modeOk = vp.w / vp.h >= 1.15 ? closed.mode === "spread" : closed.mode === "narrow";
      check(`${vp.name}: engine sẵn sàng, bìa đóng, mode ${closed.mode}`, closed.restTurned === 0 && closed.state.spread === -1 && closed.state.page === "cover" && modeOk, JSON.stringify({ mode: closed.mode, tier: closed.tier, canvas: closed.canvas, render: closed.renderInfo }));
      check(`${vp.name}: nút Mở truyện hiện`, await page.locator(".comic-open-btn").isVisible());
      await page.waitForTimeout(200);
      await shot(page, `standalone-${vp.name}-0-closed`);

      await page.locator(".comic-open-btn").click();
      await settle(page, 15000);
      await page.waitForTimeout(250);
      const s0 = await readDebug(page);
      check(`${vp.name}: mở bìa → spread 0 (p1)`, s0.state.spread === 0 && s0.state.page === "p1" && !s0.active, JSON.stringify({ spread: s0.spread, page: s0.page, label: s0.state.label, side: s0.state.side }));
      await shot(page, `standalone-${vp.name}-1-s0`);

      // Đi tới spread 5 (p10–p11) bằng bàn phím.
      await page.locator(".comic-root").focus();
      const reached5 = await pressUntil(page, ["ArrowRight"], (d) => d.state.spread >= 5, 30);
      await page.waitForTimeout(300);
      const s5 = await readDebug(page);
      check(`${vp.name}: tới được spread 5 (p10/p11)`, reached5 && s5.state.spread === 5, JSON.stringify({ spread: s5.spread, page: s5.page, label: s5.state.label, side: s5.state.side }));
      await shot(page, `standalone-${vp.name}-2-s5`);

      // Về bìa bằng Home, mở lại rồi snapTurn(0.5) giữa lượt lật lá 1 (p1 → p2).
      await page.keyboard.press("Home");
      await page.waitForTimeout(300);
      await settle(page, 5000);
      await page.locator(".comic-open-btn").click();
      await settle(page, 15000);
      await page.waitForTimeout(200);
      const beforeMid = await readDebug(page);
      await page.evaluate(() => window.__comicDebug?.().snapTurn(0.5));
      await page.waitForTimeout(500);
      const mid = await readDebug(page);
      check(`${vp.name}: snapTurn(0.5) giữa lượt lật (p1→p2)`, beforeMid.restTurned === 1 && mid.active && mid.active.kind === "debug" && Math.abs(mid.active.p - 0.5) < 0.02, JSON.stringify({ before: beforeMid.restTurned, active: mid.active }));
      await shot(page, `standalone-${vp.name}-3-turn`);
      await page.evaluate(() => window.__comicDebug?.().snapTurn(0));

      // Tới spread 7 (p14–p15). Ở màn hẹp, CTA chỉ hiện khi đang xem trang trái p14.
      const reached7 = await pressUntil(page, ["ArrowRight"], (d) => d.state.spread >= 7, 40);
      if (reached7 && vp.w / vp.h < 1.15) {
        const d7 = await readDebug(page);
        if (d7.state.side === "right") {
          await page.keyboard.press("ArrowLeft");
          await settle(page, 8000);
          await page.waitForTimeout(200);
        }
      }
      await page.waitForTimeout(250);
      const s7 = await readDebug(page);
      const ctaVisible = await page.locator(".comic-cta-row").isVisible().catch(() => false);
      check(`${vp.name}: spread 7 (p14–p15) và CTA hiện khi thấy trang kết`, s7.state.spread === 7 && ctaVisible, JSON.stringify({ spread: s7.spread, page: s7.page, side: s7.state.side, ctaVisible }));
      await shot(page, `standalone-${vp.name}-4-s7-cta`);

      // Bản chữ
      await page.locator(".comic-ctl-toggle").first().click();
      await page.waitForTimeout(300);
      const textVisible = await page.locator(".comic-text-reader").isVisible();
      check(`${vp.name}: chuyển sang Bản chữ`, textVisible && (await page.locator(".comic-root").getAttribute("data-view")) === "text");
      await shot(page, `standalone-${vp.name}-5-text`);
      await ctx.close();
    }

    /* ================= A2. Quét đủ 9 spread S0–S8 (1366×768, tier low) ================= */
    if (!quick) {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachErrors(page, "sweep");
      await page.goto(q("/truyen-tranh"), { waitUntil: "domcontentloaded", timeout: 60000 });
      await waitReady(page, 40000);
      const expected = [
        { label: "Trang 1 / 16", page: "p1", pages: ["e1", "p1"] },
        { label: "Trang 2–3 / 16", page: "p3", pages: ["p2", "p3"] },
        { label: "Trang 4–5 / 16", page: "p5", pages: ["p4", "p5"] },
        { label: "Trang 6–7 / 16", page: "p7", pages: ["p6", "p7"] },
        { label: "Trang 8–9 / 16", page: "p9", pages: ["p8", "p9"] },
        { label: "Trang 10–11 / 16", page: "p11", pages: ["p10", "p11"] },
        { label: "Trang 12–13 / 16", page: "p13", pages: ["p12", "p13"] },
        { label: "Trang 14–15 / 16", page: "p15", pages: ["p14", "p15"] },
        { label: "Trang 16 / 16", page: "e2", pages: ["p16", "e2"] },
      ];
      let sweepOk = true;
      const bad = [];
      const summary = [];
      for (let i = 0; i < expected.length; i++) {
        await page.evaluate((s) => window.__comicDebug?.().goToSpread(s), i);
        await settle(page, 10000);
        await page.waitForTimeout(320);
        const d = await readDebug(page);
        const tex = new Set(d.textureIds);
        const errs = Object.keys(d.textureErrors);
        const stats = await analyzeScreenshot(page, join(SHOT_DIR, `sweep-s${i}.png`));
        const ctaVisible = await page.locator(".comic-cta-row").isVisible().catch(() => false);
        const ctaOk = i === 7 ? ctaVisible : !ctaVisible;
        const pixelOk = stats.bright > 0.08 && stats.sd > 25 && stats.mean > 40;
        const ok =
          d.state.spread === i &&
          d.state.page === expected[i].page &&
          d.state.label === expected[i].label &&
          d.restTurned === i + 1 &&
          !d.active &&
          d.mode === "spread" &&
          errs.length === 0 &&
          expected[i].pages.every((id) => tex.has(id)) &&
          ctaOk &&
          pixelOk;
        if (!ok) sweepOk = false;
        const row = {
          s: i,
          spread: d.spread,
          page: d.page,
          label: d.state.label,
          rest: d.restTurned,
          mode: d.mode,
          errs: errs.length,
          tex: tex.size,
          ctaOk,
          bright: +stats.bright.toFixed(2),
          sd: +stats.sd.toFixed(0),
        };
        summary.push(row);
        if (!ok) bad.push(row);
      }
      check(
        "Quét S0–S8: đủ trang, không lỗi bake, ảnh không trắng/đen, CTA chỉ hiện ở S7",
        sweepOk,
        `ok=${summary.length - bad.length}/${summary.length}` + (bad.length ? ` bad=${JSON.stringify(bad)}` : ""),
      );
      await ctx.close();
    }

    /* ================= B. Tương tác chức năng trên desktop 1366×768 ================= */
    if (!quick) {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachErrors(page, "func");
      await page.goto(q("/truyen-tranh"), { waitUntil: "domcontentloaded", timeout: 60000 });
      await waitReady(page, 40000);
      const first = await readDebug(page);
      check("Tự chọn tier hợp lệ", ["high", "mid", "low"].includes(first.tier), `tier=${first.tier}`);
      await page.locator(".comic-root").focus();
      await page.keyboard.press("Enter");
      await settle(page, 15000);
      await page.waitForTimeout(200);
      let d = await readDebug(page);
      check("Enter trên bìa đóng mở sách", d.restTurned === 1 && d.state.spread === 0, `restTurned=${d.restTurned}`);

      await page.locator('.comic-ctl-btn[aria-label="Trang tiếp"]').click();
      await settle(page, 12000);
      d = await readDebug(page);
      check("Nút Trang tiếp đi tới spread 1", d.state.spread === 1 && d.state.label === "Trang 2–3 / 16", `${d.state.spread} ${d.state.label}`);
      await page.locator('.comic-ctl-btn[aria-label="Trang trước"]').click();
      await settle(page, 12000);
      d = await readDebug(page);
      check("Nút Trang trước lùi về spread 0", d.state.spread === 0, `spread=${d.state.spread}`);

      // Kéo chuột giữa lượt lật (nửa phải, kéo sang trái) rồi thả để hoàn tất.
      const box = await page.locator(".comic-canvas").boundingBox();
      if (box) {
        const y = box.y + box.height * 0.5;
        await page.mouse.move(box.x + box.width * 0.72, y);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width * 0.6, y, { steps: 4 });
        await page.mouse.move(box.x + box.width * 0.34, y, { steps: 8 });
        await page.waitForTimeout(150);
        const dragging = await readDebug(page);
        await page.mouse.up();
        await page.waitForTimeout(80);
        const afterUp = await readDebug(page);
        await settle(page, 15000);
        await page.waitForTimeout(150);
        const after = await readDebug(page);
        check("Kéo ngang trên nửa phải bắt đầu lượt lật", Boolean(dragging.active && dragging.active.kind === "drag" && dragging.active.p > 0.2), JSON.stringify(dragging.active));
        check("Thả tay hoàn tất lượt lật (LeafThrough tự rơi hoặc đã sang trang)", Boolean(afterUp.active === null || afterUp.active.kind === "auto" || afterUp.active.kind === "spring"), JSON.stringify(afterUp.active));
        check("Sau khi kéo trang tới spread 1", after.state.spread === 1, `spread=${after.state.spread}`);
      } else {
        check("Lấy được hộp canvas", false);
      }

      await page.locator(".comic-root").focus();
      await page.keyboard.press("Home");
      await page.waitForTimeout(250);
      d = await readDebug(page);
      check("Home đưa về bìa đóng", d.restTurned === 0 && d.state.spread === -1, `restTurned=${d.restTurned}`);
      await shot(page, "func-closed");

      await page.keyboard.press("End");
      await page.waitForTimeout(300);
      d = await readDebug(page);
      check("End nhảy tới spread cuối (Trang 16)", d.state.spread === 8 && d.state.label === "Trang 16 / 16", `${d.state.spread} ${d.state.label}`);

      // Bản chữ: nút Trang trước đổi spread hiển thị; quay lại 3D đúng vị trí.
      await page.locator(".comic-ctl-toggle").first().click();
      await page.waitForTimeout(250);
      await page.locator('.comic-ctl-btn[aria-label="Trang trước"]').click();
      await page.waitForTimeout(300);
      const textLabel = (await page.locator(".comic-page-label").first().textContent().catch(() => "")) ?? "";
      check("Bản chữ điều hướng được (Trang 14–15 / 16)", textLabel === "Trang 14–15 / 16", textLabel);
      await page.locator(".comic-ctl-toggle").first().click();
      await settle(page, 8000);
      await page.waitForTimeout(350);
      d = await readDebug(page);
      check("Quay lại 3D từ Bản chữ đúng spread", d.state.spread === 7, `spread=${d.state.spread}`);

      const ctaHref = await page.locator(".comic-cta-row a.comic-cta-primary").getAttribute("href").catch(() => null);
      check("CTA ở trang kết trỏ tới /muc-02-kham-pha#thepass", ctaHref === `${base}/muc-02-kham-pha#thepass`, String(ctaHref));

      const soundBtn = page.locator('button.comic-ctl-toggle[aria-label*="tiếng giấy"]');
      let soundLabel = await soundBtn.getAttribute("aria-label");
      check("Tiếng giấy mặc định tắt", soundLabel === "Bật tiếng giấy", String(soundLabel));
      await soundBtn.click();
      await page.waitForTimeout(150);
      soundLabel = await soundBtn.getAttribute("aria-label");
      check("Bật tiếng giấy đổi nhãn", soundLabel === "Tắt tiếng giấy", String(soundLabel));
      await page.reload({ waitUntil: "domcontentloaded" });
      await waitReady(page, 40000);
      await page.locator(".comic-root").focus();
      await page.keyboard.press("End");
      await page.waitForTimeout(300);
      const persisted = await page.locator('button.comic-ctl-toggle[aria-label*="tiếng giấy"]').getAttribute("aria-label");
      check("Tuỳ chọn tiếng giấy được ghi nhớ", persisted === "Tắt tiếng giấy", String(persisted));
      await ctx.close();
    }

    /* ================= C. Giảm chuyển động ================= */
    {
      const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, reducedMotion: "reduce", deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachErrors(page, "reduced");
      await page.goto(q("/truyen-tranh"), { waitUntil: "domcontentloaded", timeout: 60000 });
      await waitReady(page, 40000);
      const before = await readDebug(page);
      check("reduced-motion: state báo reducedMotion", before.state.reducedMotion === true);
      await page.locator(".comic-open-btn").click();
      await page.waitForTimeout(300);
      const after = await readDebug(page);
      check("reduced-motion: mở bìa tức thì (không lượt lật dở)", after.restTurned === 1 && !after.active, JSON.stringify({ rest: after.restTurned, active: after.active }));
      const soundDisabled = await page.locator('button.comic-ctl-toggle[aria-label*="tiếng giấy"]').isDisabled();
      check("reduced-motion: tiếng giấy bị khoá", soundDisabled);
      await ctx.close();
    }

    /* ================= D. WebGL tắt → tự về Bản chữ ================= */
    {
      const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachErrors(page, "nowebgl", /THREE\.WebGLRenderer|Error creating WebGL context/i);
      await page.addInitScript(() => {
        const orig = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
          if (String(type).includes("webgl")) return null;
          return orig.call(this, type, ...rest);
        };
      });
      await page.goto(q("/truyen-tranh"), { waitUntil: "domcontentloaded", timeout: 60000 });
      await page.waitForTimeout(2500);
      const notice = await page.locator(".comic-notice").textContent().catch(() => null);
      const view = await page.locator(".comic-root").getAttribute("data-view");
      check("WebGL tắt: tự chuyển Bản chữ kèm thông báo", view === "text" && Boolean(notice && notice.includes("WebGL")), String(notice).slice(0, 80));
      await shot(page, "nowebgl-text");
      await ctx.close();
    }

    /* ================= E. Mất context WebGL → Bản chữ ================= */
    {
      const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachErrors(page, "lostctx");
      await page.goto(q("/truyen-tranh"), { waitUntil: "domcontentloaded", timeout: 60000 });
      await waitReady(page, 40000);
      const lost = await page.evaluate(() => window.__comicDebug?.()?.simulateContextLoss?.() ?? false);
      await page.waitForTimeout(1800);
      const view = await page.locator(".comic-root").getAttribute("data-view");
      const notice = await page.locator(".comic-notice").textContent().catch(() => null);
      check("Mất context WebGL: fallback Bản chữ", lost && view === "text" && Boolean(notice && notice.includes("gián đoạn")), `lost=${lost} view=${view} notice=${String(notice).slice(0, 60)}`);
      await ctx.close();
    }

    /* ================= F. Nhúng /muc-02-kham-pha: toàn màn hình, focus, CTA, tab mới ================= */
    if (!quick) {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachErrors(page, "embed");
      await page.goto(q("/muc-02-kham-pha", ""), { waitUntil: "domcontentloaded", timeout: 60000 });
      const newTabHref = await page.locator('#truyen-tranh a:has-text("Mở tab mới")').getAttribute("href");
      check("Nút Mở tab mới trỏ /truyen-tranh", newTabHref === `${base}/truyen-tranh`, String(newTabHref));
      await page.locator("#truyen-tranh").scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await waitReady(page, 40000);
      const embedded = await readDebug(page);
      check("Khung nhúng tự khởi động engine khi cuộn tới", embedded.restTurned === 0 && (await page.locator("#truyen-tranh .comic-root").isVisible()), `mode=${embedded.mode}`);
      await shot(page, "embed-inline");
      await page.addScriptTag({ path: AXE_PATH });
      const vEmbed = await axeViolations(page, "#truyen-tranh");

      await page.getByRole("button", { name: "Mở toàn màn hình" }).click();
      await page.waitForTimeout(500);
      const dialog = page.getByRole("dialog", { name: /toàn màn hình/i });
      check("Mở toàn màn hình: hộp thoại + focus nút Đóng", (await dialog.isVisible()) && (await page.evaluate(() => document.activeElement?.textContent?.includes("Đóng"))));
      const vFullscreen = await axeViolations(page, '[role="dialog"]');
      check(
        "axe-core: 0 lỗi serious/critical ở khung nhúng + toàn màn hình",
        vEmbed.length === 0 && vFullscreen.length === 0,
        JSON.stringify({ vEmbed: vEmbed.slice(0, 4), vFullscreen: vFullscreen.slice(0, 4) }),
      );
      const inDialog1 = await page.evaluate(() => {
        const shell = document.querySelector('[role="dialog"]');
        return Boolean(shell && document.activeElement && shell.contains(document.activeElement));
      });
      await page.keyboard.press("Tab");
      const inDialog2 = await page.evaluate(() => {
        const shell = document.querySelector('[role="dialog"]');
        return Boolean(shell && document.activeElement && shell.contains(document.activeElement));
      });
      check("Focus trap: Tab vẫn ở trong hộp thoại", inDialog1 && inDialog2);
      await page.keyboard.press("ArrowRight");
      await settle(page, 15000);
      await page.waitForTimeout(250);
      const fsState = await readDebug(page);
      check("Toàn màn hình: ArrowRight mở trang", fsState.restTurned >= 1, `rest=${fsState.restTurned}`);
      await shot(page, "embed-fullscreen");

      await page.keyboard.press("Escape");
      await page.waitForTimeout(350);
      const dialogGone = !(await dialog.isVisible().catch(() => false));
      const focusBack = await page.evaluate(() => document.activeElement?.textContent?.includes("Mở toàn màn hình") ?? false);
      check("Esc đóng toàn màn hình và trả focus nút mở", dialogGone && focusBack, `gone=${dialogGone} focusBack=${focusBack}`);

      await page.getByRole("button", { name: "Mở toàn màn hình" }).click();
      await page.waitForTimeout(400);
      await page.keyboard.press("End");
      await page.waitForTimeout(350);
      await page.keyboard.press("ArrowLeft");
      await settle(page, 15000);
      await page.waitForTimeout(400);
      const ctaBtn = page.locator(".comic-cta-row button.comic-cta-primary");
      const hasCta = await ctaBtn.isVisible().catch(() => false);
      check("Toàn màn hình: CTA Vào Trạm Kiểm Duyệt hiện ở trang kết", hasCta);
      if (hasCta) {
        await ctaBtn.click();
        await page.waitForTimeout(1200);
        const closed = !(await dialog.isVisible().catch(() => false));
        const scrolled = await page.evaluate(() => {
          const el = document.getElementById("thepass");
          if (!el) return false;
          const r = el.getBoundingClientRect();
          return r.top < window.innerHeight * 0.8 && r.bottom > 0;
        });
        check("CTA đóng toàn màn hình và cuộn tới #thepass", closed && scrolled, `closed=${closed} scrolled=${scrolled}`);
      }
      await ctx.close();
    }

    /* ================= G. Offline sau lần đầu (SW) ================= */
    {
      const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      // Đang cố ý ngắt mạng: prefetch điều hướng của Next và ảnh lazy ngoài vùng xem
      // sẽ báo lỗi tải mạng trong console — không phải lỗi của truyện.
      attachErrors(page, "offline", /Failed to load resource: net::ERR_(?:INTERNET_DISCONNECTED|FAILED)/);
      await page.goto(q("/truyen-tranh"), { waitUntil: "domcontentloaded", timeout: 60000 });
      await waitReady(page, 40000);
      const sw = await page.evaluate(async () => {
        if (!("serviceWorker" in navigator)) return { ok: false, reason: "no-sw" };
        const timeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);
        const reg = await timeout(navigator.serviceWorker.ready, 15000);
        if (!reg) return { ok: false, reason: "ready-timeout" };
        if (!navigator.serviceWorker.controller) {
          await timeout(
            new Promise((resolve) => {
              navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true });
            }),
            8000,
          );
        }
        const keys = await caches.keys();
        return { ok: Boolean(navigator.serviceWorker.controller), active: Boolean(reg.active), keys, scope: reg.scope };
      });
      check(
        "Offline: SW kích hoạt, scope đúng và có cache v25",
        sw.ok && sw.scope?.endsWith(`${base}/`) && sw.keys?.includes("viet-len-uoc-mo-v25"),
        JSON.stringify(sw),
      );
      let offlineOk = false;
      let offlineDetail = "";
      try {
        await ctx.setOffline(true);
        await page.reload({ waitUntil: "domcontentloaded", timeout: 60000 });
        await waitReady(page, 30000);
        const o0 = await readDebug(page);
        const pairs = [
          ["e1", "p1"],
          ["p2", "p3"],
          ["p4", "p5"],
          ["p6", "p7"],
          ["p8", "p9"],
          ["p10", "p11"],
          ["p12", "p13"],
          ["p14", "p15"],
          ["p16", "e2"],
        ];
        const bad = [];
        for (let i = 0; i < pairs.length; i++) {
          await page.evaluate((s) => window.__comicDebug?.().goToSpread(s), i);
          await settle(page, 8000);
          await page.waitForTimeout(260);
          const d = await readDebug(page);
          const errs = Object.keys(d.textureErrors);
          const tex = new Set(d.textureIds);
          if (d.state.spread !== i || errs.length > 0 || !pairs[i].every((id) => tex.has(id))) {
            bad.push({ i, spread: d.state.spread, errs, tex: tex.size });
          }
        }
        offlineOk = o0.restTurned === 0 && bad.length === 0;
        offlineDetail = JSON.stringify({ rest: o0.restTurned, bad });
      } catch (e) {
        offlineDetail = String(e).slice(0, 200);
      }
      check("Offline: tải lại /truyen-tranh và lật đủ S0–S8 bằng cache", offlineOk, offlineDetail);
      await ctx.setOffline(false);
      await ctx.close();
    }

    /* ================= H. Build basePath (nếu truyền) ================= */
    if (base) {
      const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachErrors(page, "basepath");
      await page.goto(q("/truyen-tranh"), { waitUntil: "domcontentloaded", timeout: 60000 });
      await waitReady(page, 40000);
      const st = await readDebug(page);
      const assetOk = await page.evaluate(async (b) => {
        const img = document.querySelector(".comic-poster-art");
        if (img) await img.decode().catch(() => {});
        return Boolean(
          img && img.complete && img.naturalWidth > 0 && img.getAttribute("src")?.startsWith(`${b}/comic/art/`),
        );
      }, base);
      check(
        "BasePath: trang /SocMo/truyen-tranh + engine + ảnh poster đúng tiền tố",
        st.restTurned === 0 && st.state.page === "cover" && assetOk,
        `page=${st.state.page} assetOk=${assetOk}`,
      );
      await ctx.close();
    }

    /* ================= I. axe-core trên khối truyện (3D + Bản chữ) ================= */
    {
      const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachErrors(page, "axe");
      await page.goto(q("/truyen-tranh"), { waitUntil: "domcontentloaded", timeout: 60000 });
      await waitReady(page, 40000);
      await page.addScriptTag({ path: AXE_PATH });

      // Canvas WebGL phải có nhãn (role=img + aria-label theo trang) thay vì chỉ aria-hidden.
      await page.evaluate(() => window.__comicDebug?.().goToSpread(0));
      await page.waitForTimeout(250);
      const canvasA11y = await page.evaluate(() => {
        const c = document.querySelector(".comic-canvas");
        return {
          role: c?.getAttribute("role"),
          label: c?.getAttribute("aria-label"),
          hidden: c?.getAttribute("aria-hidden"),
        };
      });
      check(
        "Canvas WebGL: role=img, aria-label theo trang, không aria-hidden",
        canvasA11y.role === "img" &&
          canvasA11y.hidden !== "true" &&
          Boolean(canvasA11y.label?.includes("Hộp mẫu biến mất")) &&
          Boolean(canvasA11y.label?.includes("Trang 1 / 16")),
        JSON.stringify(canvasA11y),
      );

      // Audit lettering bằng metrics canvas thật + font đã nạp ở cả 3 cỡ bake; nếu lỗi chụp ảnh trang.
      const audit = await page.evaluate(() => window.__comicDebug?.().auditLettering?.() ?? null);
      const auditOk = Boolean(audit && audit.widths?.length === 3 && audit.issues?.length === 0);
      if (!auditOk) await shot(page, "lettering-audit-fail");
      check(
        "Audit lettering thật (960/1152/1536): caption + bong bóng không tràn, không chồng",
        auditOk,
        JSON.stringify({
          widths: audit?.widths,
          issues: audit?.issues?.slice(0, 5),
          shot: auditOk ? undefined : "qa-comic/lettering-audit-fail.png",
        }),
      );

      const v3d = await axeViolations(page, ".comic-root");
      await page.locator(".comic-ctl-toggle").first().click();
      await page.waitForTimeout(400);
      const vtext = await axeViolations(page, ".comic-root");
      check(
        "axe-core: 0 lỗi serious/critical ở khối truyện (3D + Bản chữ)",
        v3d.length === 0 && vtext.length === 0,
        JSON.stringify({ v3d: v3d.slice(0, 4), vtext: vtext.slice(0, 4) }),
      );
      await ctx.close();
    }

    /* ================= J. Ổn định bộ nhớ texture & vòng lặp khi ngoài viewport ================= */
    if (!quick) {
      {
        // 30 lượt lật qua lại (reduced-motion để tức thì) kiểm tra cache texture không rò.
        const ctx = await browser.newContext({
          viewport: { width: 1024, height: 768 },
          reducedMotion: "reduce",
          deviceScaleFactor: 1,
        });
        const page = await ctx.newPage();
        attachErrors(page, "perf");
        await page.goto(q("/truyen-tranh"), { waitUntil: "domcontentloaded", timeout: 60000 });
        await waitReady(page, 40000);
        await page.locator(".comic-root").focus();
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1200);
        const base = await readDebug(page);
        for (let i = 0; i < 15; i++) {
          await page.keyboard.press("ArrowRight");
          await page.waitForTimeout(60);
          await page.keyboard.press("ArrowLeft");
          await page.waitForTimeout(60);
        }
        await settle(page, 10000);
        await page.waitForTimeout(1200);
        const after = await readDebug(page);
        const noErrors = Object.keys(after.textureErrors).length === 0;
        const cacheOk = after.textureIds.length <= 4;
        const gpuOk = after.renderInfo.textures <= base.renderInfo.textures + 2;
        check(
          "Sau 30 lượt lật (headless, tier low): cache texture ≤ 4, không rò texture, không lỗi bake",
          noErrors && cacheOk && gpuOk && after.stats.frames > base.stats.frames,
          JSON.stringify({
            ids: after.textureIds,
            renderTextures: { base: base.renderInfo.textures, after: after.renderInfo.textures },
            errors: after.textureErrors,
            frames: after.stats.frames - base.stats.frames,
          }),
        );
        await ctx.close();
      }
      {
        // Cuộn comic ra ngoài viewport: IntersectionObserver phải dừng vòng lặp (0 frame mới).
        const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 });
        const page = await ctx.newPage();
        attachErrors(page, "offscreen");
        await page.goto(q("/muc-02-kham-pha", ""), { waitUntil: "domcontentloaded", timeout: 60000 });
        await page.locator("#truyen-tranh").scrollIntoViewIfNeeded();
        await page.waitForTimeout(500);
        await waitReady(page, 40000);
        await page.waitForTimeout(400);
        await page.evaluate(() => {
          window.scrollTo(0, 0);
        });
        await page.waitForTimeout(700);
        let rect = await page.evaluate(() => {
          const c = document.querySelector("#truyen-tranh .comic-canvas");
          if (!c) return null;
          const r = c.getBoundingClientRect();
          return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: window.innerHeight };
        });
        if (rect && rect.bottom > 0 && rect.top < rect.vh) {
          await page.evaluate(() => {
            window.scrollTo(0, document.documentElement.scrollHeight);
          });
          await page.waitForTimeout(700);
          rect = await page.evaluate(() => {
            const c = document.querySelector("#truyen-tranh .comic-canvas");
            if (!c) return null;
            const r = c.getBoundingClientRect();
            return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: window.innerHeight };
          });
        }
        const off1 = await readDebug(page);
        await page.waitForTimeout(900);
        const off2 = await readDebug(page);
        const outOfView = Boolean(rect && (rect.bottom <= 0 || rect.top >= rect.vh));
        const stopped = off2.stats.frames - off1.stats.frames === 0;
        await page.locator("#truyen-tranh").scrollIntoViewIfNeeded();
        await page.waitForTimeout(500);
        const back1 = await readDebug(page);
        await page.waitForTimeout(900);
        const back2 = await readDebug(page);
        const resumed = back2.stats.frames > back1.stats.frames;
        check(
          "Ngoài viewport: dừng vòng lặp (0 frame mới); cuộn lại: chạy tiếp",
          outOfView && stopped && resumed,
          JSON.stringify({
            rect,
            offDelta: off2.stats.frames - off1.stats.frames,
            backDelta: back2.stats.frames - back1.stats.frames,
          }),
        );
        await ctx.close();
      }
    }

    check("Không có lỗi console/HTTP nghiêm trọng", consoleErrors.length === 0, consoleErrors.slice(0, 6).join(" | "));
  } finally {
    await browser.close();
    server.close();
  }

  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass);
  await writeFile(join(SHOT_DIR, "results.json"), JSON.stringify({ passed, failed: failed.length, results }, null, 2), "utf8");
  console.log(`\nKết quả: ${passed}/${results.length} đạt${failed.length ? `, ${failed.length} lỗi` : ""}`);
  if (failed.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
