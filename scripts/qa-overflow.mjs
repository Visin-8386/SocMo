/**
 * QA tự động: tràn ngang theo PHẦN TỬ (không chỉ scrollWidth, vì overflow-x: clip che lỗi),
 * axe accessibility, lỗi console/hydration, LCP/CLS mô phỏng + ảnh chụp các mốc viewport.
 * Chạy: npm run qa  (cần bản build tĩnh trong out/ — chạy `npm run build` trước)
 */
import { createServer } from "node:http";
import { readFile, stat, mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "out");
const SHOT_DIR = join(ROOT, "qa-screenshots");
const require = createRequire(import.meta.url);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function chromeExecutable() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Chromium\\Application\\chrome.exe",
  ];
  return candidates.find((p) => existsSync(p)) ?? null;
}

async function startStaticServer() {
  // Suy ra basePath từ bản build (CI build với PAGES_BASE_PATH=/SocMo), để QA chạy
  // đúng trên cùng URL mà người dùng gặp, không bị 404 hàng loạt do thiếu tiền tố.
  const indexHtml = await readFile(join(OUT_DIR, "index.html"), "utf8");
  const baseMatch = /"(\/[^"/]+)\/_next\//.exec(indexHtml);
  const basePath = baseMatch ? baseMatch[1] : "";
  const server = createServer(async (req, res) => {
    try {
      let urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
      if (basePath && (urlPath === basePath || urlPath.startsWith(basePath + "/"))) {
        urlPath = urlPath.slice(basePath.length) || "/";
      }
      const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
      const filePath = normalize(join(OUT_DIR, rel));
      if (!filePath.startsWith(OUT_DIR)) {
        res.writeHead(403).end();
        return;
      }
      let target = filePath;
      for (const cand of [filePath, filePath + ".html", join(filePath, "index.html")]) {
        const ci = await stat(cand).catch(() => null);
        if (ci && ci.isFile()) { target = cand; break; }
      }
      const segs = rel.split("/").flatMap((p) => {
        const idx = p.lastIndexOf(".__PAGE__");
        return p.startsWith("__next.") && idx > 0 ? [p.slice(0, idx), p.slice(idx + 1)] : [p];
      });
      const cand = join(OUT_DIR, ...segs);
      const ci = await stat(cand).catch(() => null);
      if (ci?.isFile()) target = cand;
      const data = await readFile(target);
      res.writeHead(200, { "Content-Type": MIME[extname(target)] ?? "application/octet-stream" });
      res.end(data);
    } catch {
      res.writeHead(404, { "Content-Type": "text/html" }).end("not found");
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return { server, url: `http://127.0.0.1:${port}${basePath}/` };
}

const VIEWPORTS = [
  { name: "320x568", width: 320, height: 568 },
  { name: "375x812", width: 375, height: 812 },
  { name: "430x932", width: 430, height: 932 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1024x768-may-chieu", width: 1024, height: 768 },
  { name: "1366x768-laptop-truong", width: 1366, height: 768 },
  { name: "1366x650-viewport-thap", width: 1366, height: 650 },
  { name: "1024x650-viewport-thap", width: 1024, height: 650 },
  { name: "1280x600-viewport-thap", width: 1280, height: 600 },
  { name: "844x390-ngang", width: 844, height: 390 },
  { name: "1440x900", width: 1440, height: 900 },
  { name: "1920x1080", width: 1920, height: 1080 },
  { name: "683x384-zoom200", width: 683, height: 384, deviceScaleFactor: 2 },
];

const SCREENSHOT_VIEWPORTS = new Set(["320x568", "768x1024", "1024x768-may-chieu", "1366x768-laptop-truong"]);

async function measureOverflow(page) {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const offenders = [];
    const els = document.querySelectorAll("body *");
    for (const el of els) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.right <= vw + 1 && rect.left >= -1) continue;
      // Bỏ qua phần tử đã bị tổ tiên overflow:hidden/clip cắt trong viewport (vd marquee).
      let clipped = false;
      let node = el.parentElement;
      while (node && node !== document.body) {
        const style = getComputedStyle(node);
        const overflowX = style.overflowX;
        if (overflowX === "hidden" || overflowX === "clip" || overflowX === "auto" || overflowX === "scroll") {
          const nr = node.getBoundingClientRect();
          // Chính ancestor này cũng tràn khung (vd <svg> nền trời đặt lệch) thì leo tiếp lên
          // cha ngoài cùng mới biết có bị cắt hay không.
          if (nr.right <= vw + 1 && nr.left >= -1) {
            clipped = true;
            break;
          }
        }
        node = node.parentElement;
      }
      if (clipped) continue;
      const chain = [];
      let cursor = el;
      for (let depth = 0; depth < 6 && cursor; depth += 1) {
        const cls = typeof cursor.className === "string" ? cursor.className.slice(0, 60) : "";
        chain.push(`${cursor.tagName.toLowerCase()}${cursor.id ? `#${cursor.id}` : ""}.${cls}`);
        cursor = cursor.parentElement;
      }
      offenders.push({
        tag: el.tagName.toLowerCase(),
        className: typeof el.className === "string" ? el.className.slice(0, 120) : "",
        text: (el.textContent ?? "").trim().slice(0, 60),
        right: Math.round(rect.right),
        left: Math.round(rect.left),
        chain,
      });
      if (offenders.length >= 12) break;
    }
    return {
      innerWidth: vw,
      scrollWidth: document.documentElement.scrollWidth,
      offenders,
    };
  });
}

async function main() {
  if (!existsSync(join(OUT_DIR, "index.html"))) {
    console.error("Chưa có thư mục out/ — chạy `npm run build` trước.");
    process.exit(2);
  }
  const exe = chromeExecutable();
  if (!exe) {
    console.error("Không tìm thấy Chrome/Edge hệ thống để chạy QA.");
    process.exit(2);
  }
  await mkdir(SHOT_DIR, { recursive: true });
  const { server, url } = await startStaticServer();
  // Trang /hanh-trinh là bản đồ hành trình có Header/Sổ tay (trang chủ "/" là phim cuộn).
  const journeyUrl = url + "hanh-trinh";
  const browser = await chromium.launch({ executablePath: exe, headless: true });
  const results = [];
  let totalOffenders = 0;
  let axeSeriousTotal = 0;
  let axeModerateTotal = 0;
  const consoleErrorsAll = [];
  const routeChecks = [];
  const routeIssues = [];

  try {
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: vp.deviceScaleFactor ?? 1,
        isMobile: vp.width < 600,
        hasTouch: vp.width < 1024,
      });
      const page = await context.newPage();
      const errors = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text().slice(0, 240));
      });
      page.on("pageerror", (err) => errors.push(String(err).slice(0, 240)));

      // Observer LCP/CLS gắn từ trước khi trang tải để không bỏ lỡ entry buffered.
      await page.addInitScript(() => {
        window.__qaLcp = 0;
        window.__qaCls = 0;
        try {
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) window.__qaLcp = e.startTime;
          }).observe({ type: "largest-contentful-paint", buffered: true });
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) if (!e.hadRecentInput) window.__qaCls += e.value;
          }).observe({ type: "layout-shift", buffered: true });
        } catch {}
      });
      await page.goto(journeyUrl, { waitUntil: "networkidle", timeout: 45000 });
      await page.waitForTimeout(900);
      const overflow = await measureOverflow(page);

      let axe = null;
      if (["320x568", "768x1024", "1366x768-laptop-truong"].includes(vp.name)) {
        await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
        axe = await page.evaluate(async () => {
          // axe-core dùng window.axe sau khi inject script.
          const res = await window.axe.run(document, { resultTypes: ["violations"] });
          return res.violations
            .filter((v) => ["serious", "critical", "moderate"].includes(v.impact))
            .map((v) => ({
              id: v.id,
              impact: v.impact,
              nodes: v.nodes.length,
              samples: v.nodes.slice(0, 4).map((n) => ({
                target: n.target,
                html: (n.html ?? "").slice(0, 180),
                failure: (n.failureSummary ?? "").slice(0, 220),
              })),
            }));
        });
        axeSeriousTotal += axe
          .filter((v) => v.impact === "serious" || v.impact === "critical")
          .reduce((s, v) => s + v.nodes, 0);
        axeModerateTotal += axe
          .filter((v) => v.impact === "moderate")
          .reduce((s, v) => s + v.nodes, 0);
      }

      let perf = null;
      if (vp.name === "375x812" || vp.name === "1366x768-laptop-truong") {
        perf = await page.evaluate(async () => {
          const out = { lcp: null, cls: 0, fcp: null };
          try {
            const paints = performance.getEntriesByType("paint");
            const fcp = paints.find((p) => p.name === "first-contentful-paint");
            if (fcp) out.fcp = Math.round(fcp.startTime);
          } catch {}
          try {
            if (window.__qaLcp) out.lcp = Math.round(window.__qaLcp);
            else {
              const lcps = performance.getEntriesByType("largest-contentful-paint");
              if (lcps.length) out.lcp = Math.round(lcps[lcps.length - 1].startTime);
            }
          } catch {}
          try {
            out.cls = Math.round((window.__qaCls ?? 0) * 1000) / 1000;
          } catch {}
          return out;
        });
      }

      if (SCREENSHOT_VIEWPORTS.has(vp.name)) {
        await page.screenshot({ path: join(SHOT_DIR, `${vp.name}.png`) });
      }

      consoleErrorsAll.push(...errors.map((e) => `[${vp.name}] ${e}`));
      totalOffenders += overflow.offenders.length;
      const line = {
        viewport: vp.name,
        innerWidth: overflow.innerWidth,
        scrollWidth: overflow.scrollWidth,
        offenders: overflow.offenders,
        consoleErrors: errors.length,
        axeSerious: axe,
        perf,
      };
      results.push(line);
      console.log(
        `${vp.name}: scrollWidth=${overflow.scrollWidth} offenders=${overflow.offenders.length} consoleErrors=${errors.length}` +
          (axe ? ` axeSeriousNodes=${axe.reduce((s, v) => s + v.nodes, 0)}` : "") +
          (perf ? ` LCP=${perf.lcp}ms CLS=${perf.cls} FCP=${perf.fcp}ms` : ""),
      );
      if (overflow.offenders.length) console.log("  ", JSON.stringify(overflow.offenders.slice(0, 4)));
      if (errors.length) console.log("   console:", errors.slice(0, 3).join(" || "));
      await context.close();
    }

    // Kịch bản hydration: tải lại khi đã có dữ liệu lưu + khi storage bị chặn.
    const hydrationChecks = [];
    {
      const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await context.newPage();
      const errors = [];
      page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); });
      page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
      await page.goto(journeyUrl, { waitUntil: "networkidle" });
      await page.evaluate(() => {
        const skills = {};
        ["sk-math-ratio", "sk-food-science", "sk-english-terms", "sk-food-safety", "sk-knife", "sk-fire-control", "sk-seasoning", "sk-mise-en-place", "sk-time-rush", "sk-calm-pressure", "sk-team-communicate", "sk-discipline"].forEach((id) => (skills[id] = 3));
        localStorage.setItem(
          "career:v1:chef",
          JSON.stringify({
            version: 1,
            updatedAt: new Date().toISOString(),
            data: {
              quizAnswers: { q1: 0, q2: 1, q3: 2, q4: 0, q5: 1, q6: 2, q7: 0, q8: 1 },
              strengths: ["s-cook-home", "s-good-taste", "s-calm"],
              timelineViewed: ["t-1100", "t-1400"],
              favoriteEnvironments: ["env-bakery"],
              kitchen: { "pho-bo-tai": { stars: 5, passed: true } },
              skills,
              skillsConfirmed: true,
              routeId: "route-highschool-college",
              ladderId: "ladder-3",
              notesRead: [],
              sevenDays: { d1: { done: true, note: "da xem" } },
              plan: { nameClass: "An · 9A2", goal3Months: "Nau 3 mon chin", smallStep: "Phu nau thu 7", shareWith: "Me" },
            },
          }),
        );
      });
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(600);
      const bannerText = await page.evaluate(() => {
        const el = [...document.querySelectorAll("body *")].find((n) =>
          (n.textContent ?? "").includes("Đang mở hồ sơ đã lưu"),
        );
        return el ? (el.textContent ?? "").trim().slice(0, 160) : null;
      });
      // Sau reload: dữ liệu trong storage không được bị ghi đè bởi state khởi tạo,
      // header phải khôi phục 5/5 và mốc timeline đầu tiên được tự ghi nhận.
      const persisted = await page.evaluate(() => {
        const stored = JSON.parse(localStorage.getItem("career:v1:chef") ?? "{}");
        return {
          header: document.querySelector("header")?.innerText.replace(/\s+/g, " ").slice(0, 160) ?? null,
          quizCount: Object.keys(stored?.data?.quizAnswers ?? {}).length,
          timelineViewed: stored?.data?.timelineViewed ?? null,
          name: stored?.data?.plan?.nameClass ?? null,
        };
      });
      hydrationChecks.push({ scenario: "reload-co-du-lieu", consoleErrors: errors, bannerText, persisted });
      await context.close();
    }
    {
      const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
      await context.addInitScript(() => {
        try {
          Object.defineProperty(window, "localStorage", {
            get() { throw new Error("storage blocked (mo phong Safari Private)"); },
          });
        } catch {}
        try {
          Object.defineProperty(window, "sessionStorage", {
            get() { throw new Error("session storage blocked"); },
          });
        } catch {}
      });
      const page = await context.newPage();
      const errors = [];
      page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); });
      page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
      await page.goto(journeyUrl, { waitUntil: "networkidle" });
      await page.waitForTimeout(600);
      const headingVisible = await page.evaluate(() => document.body.innerText.includes("Viết lên ước mơ"));
      hydrationChecks.push({ scenario: "storage-bi-chan", consoleErrors: errors, headingVisible });
      await context.close();
    }

    // Kịch bản Poster PNG 9:16: mở modal, chuyển tab ảnh, chờ tạo ảnh thành công.
    {
      const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e).slice(0, 240)));
      await page.goto(journeyUrl, { waitUntil: "networkidle" });
      await page.goto(url + "muc-05-hanh-dong", { waitUntil: "networkidle", timeout: 60000 });
      await page.waitForTimeout(1000);
      await page.getByText("TẠO HỒ SƠ ƯỚC MƠ CỦA TÔI").click();
      await page.waitForTimeout(500);
      await page.locator("#certificate-student-name").fill("An · 9A2");
      await page.getByRole("button", { name: /Lưu tên & tạo chứng chỉ/ }).click();
      await page.waitForURL(/\/ho-so-uoc-mo\/?$/, { timeout: 15000 });
      await page.waitForTimeout(700);
      const printRootCount = await page.evaluate(() => document.querySelectorAll("#print-root").length);
      await page.getByRole("tab", { name: /9:16/ }).click();
      let pngReady = false;
      try {
        await page.getByRole("button", { name: /Tải ảnh PNG 9:16/ }).waitFor({ state: "visible", timeout: 25000 });
        pngReady = true;
      } catch {}
      const errorShown = await page.evaluate(() => document.body.innerText.includes("Chưa tạo được ảnh"));
      await page.screenshot({ path: join(SHOT_DIR, "poster-1366.png") });
      hydrationChecks.push({ scenario: "poster-png-9x16", printRootCount, pngReady, errorShown, consoleErrors: errors });
      await context.close();
    }

    // Kịch bản NotebookDrawer: mở bằng nút Sổ tay, focus nằm trong dialog, Escape đóng và trả focus.
    {
      const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await context.newPage();
      await page.goto(journeyUrl, { waitUntil: "networkidle" });
      await page.waitForTimeout(500);
      await page.getByRole("button", { name: /Sổ tay 0\/5/ }).click();
      await page.waitForTimeout(600);
      const focusInside = await page.evaluate(() => {
        const dialog = document.querySelector('[role="dialog"]');
        return dialog ? dialog.contains(document.activeElement) : false;
      });
      await page.keyboard.press("Escape");
      await page.waitForTimeout(500);
      const dialogGone = await page.evaluate(() => !document.querySelector('[role="dialog"]'));
      const focusReturned = await page.evaluate(() => {
        const btn = [...document.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? "").startsWith("Sổ tay"));
        return btn ? document.activeElement === btn : false;
      });
      hydrationChecks.push({ scenario: "notebook-drawer-escape", focusInside, dialogGone, focusReturned });
      await context.close();
    }

    // Quét tất cả route còn lại ở 2 viewport đại diện: tràn ngang, lỗi console,
    // ID trùng, <main> lồng nhau, basePath gắn kép và axe serious/critical/moderate.
    const ALL_ROUTES = [
      "", "muc-01-hieu-minh", "muc-02-kham-pha", "muc-03-ban-do-tuong-lai",
      "muc-04-hanh-trang", "muc-05-hanh-dong", "ho-so-uoc-mo", "ve-noi-dung",
      "truyen-tranh", "chieu-thot-van-nang", "demo-cuon",
    ];
    for (const vp of [
      { name: "all-routes-desktop", width: 1366, height: 768 },
      { name: "all-routes-mobile", width: 390, height: 844 },
    ]) {
      for (const route of ALL_ROUTES) {
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          isMobile: vp.width < 600,
          hasTouch: vp.width < 600,
        });
        const page = await context.newPage();
        const errs = [];
        page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 240)); });
        page.on("pageerror", (e) => errs.push(String(e).slice(0, 240)));
        try {
          await page.goto(url + route, { waitUntil: "domcontentloaded", timeout: 45000 });
          await page.waitForTimeout(700);
          const basePrefix = new URL(url).pathname;
          const info = await page.evaluate((prefix) => {
            const seen = new Set();
            const dupIds = [];
            for (const el of document.querySelectorAll("[id]")) {
              if (seen.has(el.id)) dupIds.push(el.id);
              seen.add(el.id);
            }
            return {
              sw: document.documentElement.scrollWidth,
              iw: window.innerWidth,
              dupIds: [...new Set(dupIds)],
              mains: document.querySelectorAll("main").length,
              doubleBase: [...document.querySelectorAll('a[href]')]
                .map((a) => a.getAttribute("href"))
                .filter((h) => h && prefix.length > 1 && h.startsWith(prefix + prefix.replace(/\/$/, ""))),
            };
          }, basePrefix);
          await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
          const axe = await page.evaluate(async () => {
            const r = await window.axe.run(document, { resultTypes: ["violations"] });
            return r.violations
              .filter((v) => ["serious", "critical", "moderate"].includes(v.impact))
              .map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }));
          });
          axeSeriousTotal += axe.filter((v) => v.impact !== "moderate").reduce((s, v) => s + v.nodes, 0);
          axeModerateTotal += axe.filter((v) => v.impact === "moderate").reduce((s, v) => s + v.nodes, 0);
          const issues = [];
          if (info.sw > info.iw + 2) issues.push(`overflow ${info.sw}>${info.iw}`);
          if (info.dupIds.length) issues.push(`dupIds=${info.dupIds.join(",")}`);
          if (info.mains > 1) issues.push(`multipleMain=${info.mains}`);
          if (info.doubleBase.length) issues.push(`doubleBasePath=${info.doubleBase.length}`);
          if (errs.length) issues.push(`console=${errs.slice(0, 2).join(" | ")}`);
          if (axe.length) issues.push(`axe=${axe.map((v) => v.id + ":" + v.nodes).join(",")}`);
          consoleErrorsAll.push(...errs.map((e) => `[${vp.name}:${route || "/"}] ${e}`));
          routeChecks.push({ viewport: vp.name, route: route || "/", issues });
          if (issues.length) routeIssues.push(`${vp.name}:${route || "/"} => ${issues.join(" ;; ")}`);
        } catch (e) {
          routeIssues.push(`${vp.name}:${route || "/"} => EXCEPTION ${String(e).slice(0, 120)}`);
        }
        await context.close();
      }
    }
    if (routeIssues.length) console.log("  Route issues:", routeIssues.join("\n  "));

    // Kịch bản hydration đổi ngày trên bản export tĩnh: chặn HTML và dời ngày build +1.
    {
      const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await context.newPage();
      const errs = [];
      page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 240)); });
      page.on("pageerror", (e) => errs.push(String(e).slice(0, 240)));
      await page.route((u) => u.pathname.endsWith("/ho-so-uoc-mo"), async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replace(
          /Ngày (\d+) tháng (\d+) năm (\d+)/,
          (_, d, m, y) => `Ngày ${Number(d) + 1} tháng ${m} năm ${y}`,
        );
        await route.fulfill({ response, body });
      });
      await page.goto(url + "ho-so-uoc-mo", { waitUntil: "networkidle" });
      await page.waitForTimeout(600);
      hydrationChecks.push({ scenario: "poster-date-shift-hydration", consoleErrors: errs });
      consoleErrorsAll.push(...errs.map((e) => `[date-shift] ${e}`));
      await context.close();
    }

    // Kịch bản ConfirmDialog lồng trong NotebookDrawer: Escape chỉ đóng hộp xác nhận.
    {
      const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await context.newPage();
      await page.goto(journeyUrl, { waitUntil: "networkidle" });
      await page.getByRole("button", { name: /Sổ tay 0\/5/ }).click();
      await page.getByRole("button", { name: "Phiên học sinh mới" }).click();
      await page.keyboard.press("Escape");
      await page.waitForTimeout(900);
      const dialogs = await page.locator('[role="dialog"]').count();
      const notebookOpen = (await page.locator("#notebook-title").count()) === 1;
      hydrationChecks.push({ scenario: "nested-confirm-escape", dialogsAfterEscape: dialogs, notebookOpen });
      if (dialogs !== 1 || !notebookOpen) routeIssues.push(`nested-confirm-escape => dialogs=${dialogs} notebookOpen=${notebookOpen}`);
      await context.close();
    }

    const report = {
      generatedAt: new Date().toISOString(),
      url,
      chrome: exe,
      viewports: results,
      routeChecks,
      totalOffenders,
      axeSeriousNodesTotal: axeSeriousTotal,
      axeModerateNodesTotal: axeModerateTotal,
      consoleErrorsAll,
      hydrationChecks,
    };
    await writeFile(join(ROOT, "qa-results.json"), JSON.stringify(report, null, 2), "utf8");
    console.log(
      `\nTỔNG: offenders=${totalOffenders} axeSeriousNodes=${axeSeriousTotal} axeModerateNodes=${axeModerateTotal} consoleErrors=${consoleErrorsAll.length} routeIssues=${routeIssues.length} — chi tiết: qa-results.json, ảnh: qa-screenshots/`,
    );
    if (totalOffenders > 0 || axeSeriousTotal > 0 || routeIssues.length > 0 || consoleErrorsAll.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(2);
});
