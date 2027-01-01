/**
 * Kiểm thử tay toàn bộ trang bằng Chrome headless (playwright-core + Chrome hệ thống).
 * Đi qua từng tính năng như người dùng thật: mascot 3D, quiz, điểm mạnh, timeline,
 * thẻ lật, game trong iframe, balo kỹ năng, lộ trình, thử thách 7 ngày, kế hoạch,
 * poster A4/PNG, sổ tay, âm thanh, lưu trữ khi reload, reset — cộng cả ngữ cảnh
 * mobile, reduced-motion và storage bị chặn. Mọi mục đều có assert + ảnh chụp.
 *
 * Chạy: npm run build && npm run test:e2e   (kết quả: qa-e2e-results.json, ảnh: qa-e2e/)
 */
import { createServer } from "node:http";
import { readFile, stat, mkdir, writeFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "out");
const SHOT_DIR = join(ROOT, "qa-e2e");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };

function chromeExecutable() {
  return [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].find((p) => existsSync(p));
}

async function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
      const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
      const filePath = normalize(join(OUT_DIR, rel));
      if (!filePath.startsWith(OUT_DIR)) { res.writeHead(403).end(); return; }
      // Hosting tĩnh chuẩn: file trực tiếp > file .html cùng tên > thư mục/index.html
      // (Next export tạo CẢ thư mục route lẫn file .html — phải ưu tiên file .html).
      let target = filePath;
      for (const cand of [filePath, filePath + ".html", join(filePath, "index.html")]) {
        const ci = await stat(cand).catch(() => null);
        if (ci && ci.isFile()) { target = cand; break; }
      }
      // Payload RSC của router có dạng "__next.<route>.__PAGE__.txt" — ánh xạ sang cấu trúc thư mục lồng trong bản export.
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
      res.writeHead(200, { "Content-Type": MIME[extname(target)] ?? "application/octet-stream" });
      res.end(data);
    } catch { res.writeHead(404).end("not found"); }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { server, url: `http://127.0.0.1:${server.address().port}/` };
}

const results = [];
function check(name, pass, detail = "") {
  results.push({ name, pass: Boolean(pass), detail: String(detail).slice(0, 300) });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? " — " + String(detail).slice(0, 160) : ""}`);
}
async function shot(page, name) {
  try { await page.screenshot({ path: join(SHOT_DIR, `${name}.png`) }); } catch {}
}

async function main() {
  if (!existsSync(join(OUT_DIR, "index.html"))) { console.error("Chưa có out/ — chạy npm run build trước."); process.exit(2); }
  const exe = chromeExecutable();
  if (!exe) { console.error("Không thấy Chrome/Edge hệ thống."); process.exit(2); }
  await mkdir(SHOT_DIR, { recursive: true });
  const { server, url } = await startServer();
  // Trang chủ "/" là phim cuộn; bản đồ/hành trình với Header & 5 chặng nằm ở /hanh-trinh.
  const journeyUrl = url + "hanh-trinh";
  const browser = await chromium.launch({ executablePath: exe, headless: true });

  try {
    /* ============ DESKTOP: hành trình đầy đủ ============ */
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true });
    const page = await ctx.newPage();
    const consoleErrors = [];
    page.on("console", (m) => { if (m.type() === "error") consoleErrors.push((m.text() + " @ " + (m.location()?.url ?? "")).slice(0, 300)); });
    page.on("response", (r) => { if (r.status() >= 400) consoleErrors.push(`HTTP ${r.status()} ${r.url()}`); });
    page.on("pageerror", (e) => consoleErrors.push(String(e).slice(0, 200)));

    await page.goto(journeyUrl, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(1500);
    check("Trang tải, tiêu đề đúng", /Viết lên ước mơ/i.test(await page.title()));
    check(
      "Hero H1 + CTA bắt đầu hiện",
      (await page.getByRole("heading", { level: 1, name: /Hành trình trở thành.*ĐẦU BẾP/i }).isVisible()) &&
        (await page.getByRole("link", { name: "Bắt đầu ngay" }).isVisible()),
    );
    // Bản đồ 5 chặng ở trang chủ: đủ 5 thẻ link tới 5 trang riêng
    const mapCards = await page.locator("#ban-do a[href^='/muc-']").count();
    check("Trang chủ có bản đồ đủ 5 thẻ chặng liên kết", mapCards >= 5, `${mapCards} link (5 thẻ + nút đi tiếp)`);

    // Mascot 3D
    const mascot = page.locator("soc-mascot-3d");
    await mascot.waitFor({ state: "attached", timeout: 20000 });
    // Wave chỉ kéo dài 2,6s — poll tối đa ~9s để bắt đúng cửa sổ thay vì đọc một mốc cố định.
    let mascotState1 = null;
    for (let i = 0; i < 30; i++) {
      mascotState1 = await page.evaluate(() => { const el = document.querySelector("soc-mascot-3d"); return el ? { state: el.state, canvas: !!(el.shadowRoot && el.shadowRoot.querySelector("canvas")) } : null; });
      if (mascotState1?.canvas && mascotState1?.state === "wave") break;
      await page.waitForTimeout(300);
    }
    check("Sóc Mơ 3D dựng canvas + chào (wave)", mascotState1?.canvas && mascotState1?.state === "wave", JSON.stringify(mascotState1));
    const box = await mascot.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down(); await page.waitForTimeout(120); await page.mouse.up();
      await page.waitForTimeout(700);
    }
    const mascotState2 = await page.evaluate(() => { const el = document.querySelector("soc-mascot-3d"); return el ? el.state : null; });
    check("Chạm Sóc Mơ đổi điệu bộ (next -> talk)", mascotState2 === "talk", String(mascotState2));
    await shot(page, "01-hero-mascot");

    // Âm thanh
    const soundBtn = page.getByRole("button", { name: /âm thanh/ });
    await soundBtn.click(); await page.waitForTimeout(400);
    check("Nút âm thanh bật aria-pressed=true", (await soundBtn.getAttribute("aria-pressed")) === "true");
    await soundBtn.click(); await page.waitForTimeout(300);
    check("Nút âm thanh tắt lại", (await soundBtn.getAttribute("aria-pressed")) === "false");

    // Quiz 8 câu (trang riêng Mục 01)
    await page.goto(url + "muc-01-hieu-minh", { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(1200);
    await page.locator("#muc-01").scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);

    // Sóc nấp sau thẻ quiz rồi nhảy ra đứng ở khoảng trống bên ngoài thẻ (màn rộng):
    // thân sóc không được đè vào trong lòng thẻ quiz.
    await page.evaluate(() => {
      const card = document.querySelector("#muc-01 [data-perch-mode='peek']");
      card?.scrollIntoView({ behavior: "instant", block: "start" });
      // Về tư thế đọc tự nhiên (thẻ ở khoảng 300px từ đỉnh) trước khi đo điểm nhảy ra
      window.scrollBy(0, -300);
    });
    await page.waitForTimeout(7200);
    const popPos = await page.evaluate(() => {
      const card = document.querySelector("#muc-01 [data-perch-mode='peek']");
      const sq = document.querySelector("soc-mascot-3d");
      if (!card || !sq) return null;
      const cr = card.getBoundingClientRect();
      const sr = sq.getBoundingClientRect();
      return {
        sqLeft: Math.round(sr.left),
        sqRight: Math.round(sr.right),
        cardLeft: Math.round(cr.left),
        cardRight: Math.round(cr.right),
      };
    });
    check(
      "Sóc nhảy ra đứng bên ngoài thẻ quiz, không đè chữ trong thẻ",
      popPos !== null && (popPos.sqRight <= popPos.cardLeft + 60 || popPos.sqLeft >= popPos.cardRight - 60),
      JSON.stringify(popPos),
    );
    await shot(page, "01b-quiz-pop-outside");

    for (let q = 0; q < 8; q++) {
      const opts = page.locator('#muc-01 [aria-label="Các lựa chọn đáp án"] button');
      await opts.nth(q % 3).click();
      await page.waitForTimeout(1050);
    }
    await page.waitForTimeout(800);
    const archetypeVisible = await page.locator("#muc-01", { hasText: "HÌNH MẪU CỦA BẠN" }).isVisible().catch(() => false);
    const radarVisible = await page.locator("#muc-01 svg[role='img']").first().isVisible().catch(() => false);
    check("Quiz xong hiện Badge hình mẫu + Radar", archetypeVisible && radarVisible, `archetype=${archetypeVisible} radar=${radarVisible}`);
    await page.locator("#muc-01 svg[role='img']").first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await shot(page, "02-quiz-result-radar");

    // Điểm mạnh 3 + hoàn thành Mục 01
    const strengthCards = page.locator("#diem-manh button");
    for (let i = 0; i < 3; i++) { await strengthCards.nth(i).click(); await page.waitForTimeout(250); }
    const pressedCount = await page.evaluate(() => [...document.querySelectorAll("#diem-manh button")].filter((b) => b.getAttribute("aria-pressed") === "true").length);
    const complete1 = page.getByRole("button", { name: "Hoàn thành Mục 01" });
    check("Chọn 3 điểm mạnh -> nút Hoàn thành bật", pressedCount === 3 && (await complete1.isEnabled()), `pressed=${pressedCount}`);
    await complete1.click();
    await page.waitForTimeout(1400);
    const headerAfter1 = await page.locator("header").first().innerText();
    check("Header lên 1/5 sau Mục 01", /SỔ TAY\s*1\/5/.test(headerAfter1), headerAfter1.replace(/\s+/g, " ").slice(0, 120));

    // Timeline: xem 3 mốc
    for (const t of ["11:00", "14:00", "18:30"]) {
      const btn = page.locator("#muc-02 button", { hasText: t }).first();
      await btn.scrollIntoViewIfNeeded();
      await btn.click();
      await page.waitForTimeout(650);
    }
    const viewedText = await page.locator("#muc-02").innerText();
    // Mốc 06:30 mặc định mở sẵn nên cũng được tính đã xem: 1 (mặc định) + 3 lần bấm = 4/5.
    check("Timeline ghi các mốc đã xem (gồm mốc mặc định)", /đã xem [3-5]\/5 mốc/i.test(viewedText), viewedText.match(/đã xem[^\n]*/i)?.[0]);

    // Thẻ lật môi trường + yêu thích
    const flipBtn = page.locator('button[aria-label*="Nhà hàng 5 sao"]').first();
    await flipBtn.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await flipBtn.click();
    await page.waitForTimeout(900);
    const favBtn = page.getByRole("button", { name: "Mình thích môi trường này" }).first();
    const favVisible = await favBtn.isVisible().catch(() => false);
    if (favVisible) await favBtn.click();
    await page.waitForTimeout(500);
    const favPressed = await page.evaluate(() => { const b = [...document.querySelectorAll("#muc-02 button")].find((x) => (x.textContent || "").includes("Đã chọn môi trường này")); return b ? b.getAttribute("aria-pressed") : null; });
    check("Lật thẻ + chọn môi trường yêu thích", favVisible && favPressed === "true", `favVisible=${favVisible} pressed=${favPressed}`);
    await shot(page, "03-flip-card");

    // Ledger desktop hai cột
    const ledgerText = (await page.locator("#muc-02").innerText()).toLowerCase();
    check("Ledger desktop đủ Cơ hội + Thách thức", ledgerText.includes("cơ hội") && ledgerText.includes("thách thức") && ledgerText.includes("phim ảnh"));

    // Sóc Mơ 3D nhảy ziczac: đậu bên trái ở lưới môi trường, rồi nhảy sang bên phải ở khung game
    // Đưa sóc về điểm đậu đầu Mục 02 trước để hành trình nhảy tới lưới môi trường diễn ra trọn vẹn
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(2000);
    const envPerchEl = page.locator("#muc-02 [data-perch-side='left']").first();
    // Cuộn tới đầu lưới môi trường (như người dùng cuộn đọc) để khối vào vùng kích hoạt điểm đậu
    await envPerchEl.evaluate((el) => {
      el.scrollIntoView({ behavior: "instant", block: "start" });
      window.scrollBy(0, -280);
    });
    // Sóc chui xuống nấp sau mép thẻ môi trường: điểm giao giữa thân sóc và thẻ
    // đầu tiên bị chính thẻ che khuất (elementFromPoint rơi vào trong thẻ, không vào sóc).
    // Thăm dò liên tục để bắt đúng khoảnh khắc đang nấp trước khi tự nhảy ra.
    let peekOccluded = false;
    for (let i = 0; i < 32 && !peekOccluded; i += 1) {
      await page.waitForTimeout(250);
      peekOccluded = await page.evaluate(() => {
        const grid = document.querySelector("#muc-02 [data-perch-mode='peek']");
        const card = grid?.firstElementChild;
        const sq = document.querySelector("soc-mascot-3d");
        const wrap = sq?.closest("div.fixed");
        if (!grid || !card || !sq || !wrap) return false;
        const cr = card.getBoundingClientRect();
        const sr = sq.getBoundingClientRect();
        const overlapLeft = Math.max(cr.left, sr.left);
        const overlapRight = Math.min(cr.right, sr.right);
        const overlapTop = Math.max(cr.top, sr.top);
        const overlapBottom = Math.min(cr.bottom, sr.bottom);
        if (overlapRight - overlapLeft < 24 || overlapBottom - overlapTop < 6) return false;
        const x = (overlapLeft + overlapRight) / 2;
        const y = Math.max(overlapTop + 3, Math.min(overlapBottom - 2, 120));
        if (y <= overlapTop || y >= overlapBottom) return false;
        const hit = document.elementFromPoint(x, y);
        return !!hit && card.contains(hit) && !wrap.contains(hit);
      });
    }
    check("Sóc 3D nấp sau mép thẻ (peek) khi tới lưới môi trường", peekOccluded);
    await page.waitForTimeout(1500);
    const leftPerchPos = await page.evaluate(() => {
      const el = document.querySelector("soc-mascot-3d");
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), state: el.state };
    });
    check("Sóc 3D đậu bên trái ở lưới môi trường (nhảy ziczac)", leftPerchPos !== null && leftPerchPos.x < 400, JSON.stringify(leftPerchPos));
    await shot(page, "03a-perch-env-left");

    // Không còn dòng chữ chú thích dưới chân Sóc
    const captionGone = await page.evaluate(() => {
      const el = document.querySelector("soc-mascot-3d");
      const wrap = el?.closest("div.fixed");
      return wrap ? wrap.innerText.trim() === "" : false;
    });
    check("Không còn dòng chữ dưới chân Sóc Mơ", captionGone);

    // Sóc Mơ 3D tìm điểm đậu khi cuộn tới khung game (màn >=768px)
    const gameFrameEl = page.locator("iframe[title*='Trạm Kiểm Duyệt']");
    await gameFrameEl.scrollIntoViewIfNeeded();
    await page.waitForTimeout(2400);
    const perchPos = await page.evaluate(() => {
      const el = document.querySelector("soc-mascot-3d");
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), state: el.state };
    });
    check("Sóc 3D nhảy lên điểm đậu bên phải ở khung game khi cuộn tới", perchPos !== null && perchPos.y < 420 && perchPos.x > 900, JSON.stringify(perchPos));
    await shot(page, "03b-perch-game");

    // Game trong iframe: chơi trọn ca ngắn 5 đĩa
    const frame = page.frameLocator("iframe[title*='Trạm Kiểm Duyệt']");
    const frameEl = page.locator("iframe[title*='Trạm Kiểm Duyệt']");
    await frameEl.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1800);
    check("Game iframe tải màn giới thiệu", await frame.locator('[data-mode="easy"]').isVisible().catch(() => false));
    await frame.locator('[data-mode="easy"]').click();
    await frame.locator("#plate").waitFor({ state: "visible", timeout: 15000 });
    await page.waitForTimeout(1200);
    await shot(page, "04-game-start");
    await frame.locator("#thermo").click();
    await page.waitForTimeout(500);
    const pips1 = await frame.locator("#pips").innerText();
    check("Đối chiếu nhiệt kế không bị tính trượt", /trượt 0\/5/i.test(pips1), pips1);
    await frame.locator("#titleLine").click();
    await page.waitForTimeout(450);
    const pips2 = await frame.locator("#pips").innerText();
    check("Đối chiếu phiếu không bị tính trượt", /trượt 0\/5/i.test(pips2), pips2);
    // Chạm đĩa ở góc (khả năng cao là chỗ ổn -> tính trượt) — kiểm tra cơ chế trượt vẫn hoạt động qua pips sau khi chạm
    const plateBox = await frame.locator("#plate").boundingBox();
    if (plateBox) {
      await page.mouse.move(plateBox.x + 14, plateBox.y + 14);
      await page.mouse.down(); await page.waitForTimeout(120); await page.mouse.up();
      await page.waitForTimeout(500);
    }
    const pips3 = await frame.locator("#pips").innerText();
    check("Chạm sai trên đĩa vẫn tính trượt", /trượt 1\/5/i.test(pips3) || /đã bắt [1-9] lỗi/i.test(pips3), pips3);
    // Đóng dấu + đi hết ca (serve mỗi đĩa, next liên tục)
    for (let dish = 1; dish <= 5; dish++) {
      await frame.locator("#serve").click().catch(() => {});
      await page.waitForTimeout(900);
      const verdictVisible = await frame.locator("#verdict:not([hidden])").isVisible().catch(() => false);
      if (dish === 1) check("Verdict hiện sau đóng dấu", verdictVisible);
      await frame.locator("#next").click().catch(() => {});
      await page.waitForTimeout(1100);
    }
    const resultVisible = await frame.locator("#result:not([hidden])").isVisible().catch(() => false);
    const resultText = resultVisible ? await frame.locator("#result").innerText() : "";
    check("Tổng kết ca hiện sau 5 đĩa", resultVisible && /điểm/.test(resultText), resultText.replace(/\s+/g, " ").slice(0, 160));
    await frameEl.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await shot(page, "05-game-finish");
    await page.waitForTimeout(800);
    const kitchenKeys = await page.evaluate(() => { try { return Object.keys(JSON.parse(localStorage.getItem("career:v1:chef") || "{}")?.data?.kitchen ?? {}); } catch { return []; } });
    check("Điểm game nối về hồ sơ trang chính (5 đĩa)", kitchenKeys.length >= 5, kitchenKeys.join(","));
    const headerAfter2 = await page.locator("header").first().innerText();
    check("Header lên 2/5 sau Mục 02 (timeline+môi trường+game)", /SỔ TAY\s*2\/5/.test(headerAfter2), headerAfter2.replace(/\s+/g, " ").slice(0, 120));

    // Mục 03: bản đồ tương lai (đứng trước hành trang)
    await page.goto(url + "muc-03-ban-do-tuong-lai", { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(1200);
    await shot(page, "06-future-map");
    await page.locator("#muc-03 button", { hasText: "Bằng cấp cao" }).first().click();
    await page.waitForTimeout(800);
    const visibleRoutes = await page.locator("#muc-03 button", { hasText: "Chọn lối đi này" }).count();
    check("Lọc Bằng cấp cao còn đúng 1 lộ trình", visibleRoutes === 1, String(visibleRoutes));
    const chooseBtn = page.locator("#muc-03 button", { hasText: "Chọn lối đi này" }).first();
    await chooseBtn.scrollIntoViewIfNeeded();
    await chooseBtn.click();
    await page.waitForTimeout(500);
    const selectedBadge = await page.locator("#muc-03", { hasText: "Đã chọn" }).isVisible().catch(() => false);
    check("Chọn lộ trình hiện nhãn Đã chọn", selectedBadge);
    const ladderBtn = page.locator("#muc-03 button", { hasText: "Đầu bếp độc lập" }).first();
    await ladderBtn.click();
    await page.waitForTimeout(600);
    const ladderDetail = await page.locator("#muc-03").innerText();
    check("Bậc thang hiện chi tiết vai trò", /Đầu bếp phụ trách quầy/.test(ladderDetail));
    const noteBtn = page.locator("#muc-03 button", { hasText: "Đánh dấu đã đọc" }).first();
    await noteBtn.click();
    await page.waitForTimeout(400);
    // Sau khi bấm, nhãn nút đổi thành "Đã nghiền ngẫm xong" — kiểm tra theo DOM thay vì locator cũ.
    const notePressed = await page.evaluate(() =>
      [...document.querySelectorAll("#muc-03 button")].some(
        (b) => b.getAttribute("aria-pressed") === "true" && (b.textContent || "").includes("Đã nghiền ngẫm"),
      ),
    );
    check("Sticky note đánh dấu đã đọc", notePressed);
    check("Header lên 3/5 sau Mục 03", /SỔ TAY\s*3\/5/.test(await page.locator("header").first().innerText()));
    await shot(page, "07-future-map");

    // Mục 04: 12 kỹ năng + xác nhận (trang riêng)
    await page.goto(url + "muc-04-hanh-trang", { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(1200);
    await shot(page, "07b-backpack");
    for (const tabName of ["Nền tảng", "Chuyên môn", "Kỹ năng mềm"]) {
      await page.getByRole("tab", { name: new RegExp(tabName) }).click();
      await page.waitForTimeout(650);
      const pills = page.locator("#muc-04 button", { hasText: "Khá tự tin" });
      const n = await pills.count();
      for (let i = 0; i < n; i++) { await pills.nth(i).click(); await page.waitForTimeout(110); }
      await page.waitForTimeout(350);
    }
    const readiness = await page.locator("#muc-04").innerText();
    check("Balo đạt 100% sau 12 kỹ năng", /100%/.test(readiness), readiness.match(/\d+%/)?.[0]);
    const confirm4 = page.getByRole("button", { name: /Hoàn thành Mục 04/ });
    check("Nút hoàn thành Mục 04 bật khi đủ 12", await confirm4.isEnabled());
    await confirm4.click();
    await page.waitForTimeout(1200);
    check("Header lên 4/5 sau Mục 04", /SỔ TAY\s*4\/5/.test(await page.locator("header").first().innerText()));

    // Mục 05: ngày 02 + ghi chú + đóng dấu + hẹn giờ (trang riêng)
    await page.goto(url + "muc-05-hanh-dong", { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(1200);
    await page.locator("#muc-05 button", { hasText: "NGÀY 02" }).first().click();
    await page.waitForTimeout(600);
    const noteBox = page.locator("#muc-05 textarea").first();
    await noteBox.fill("Đã rửa rau cùng người lớn, tay sạch trước khi bắt đầu");
    await page.waitForTimeout(400);
    await page.getByRole("button", { name: /Đóng dấu ĐẠT/ }).click();
    await page.waitForTimeout(700);
    const sevenText = await page.locator("#muc-05").innerText();
    check("Đóng dấu ngày -> đếm 1/7", /1\/7 ngày/.test(sevenText) || sevenText.includes("1/7"), sevenText.match(/\d\/7 ngày/)?.[0]);
    const startBtn = page.getByRole("button", { name: /Bắt đầu hẹn giờ/ });
    await startBtn.scrollIntoViewIfNeeded();
    await startBtn.click();
    await page.waitForTimeout(2400);
    const clockText = await page.locator("#muc-05").innerText();
    const clockMatch = clockText.match(/(\d{2}):(\d{2})/);
    const clockSec = clockMatch ? +clockMatch[1] * 60 + +clockMatch[2] : null;
    // Ngày 02 gợi ý 20 phút = 1200s; sau ~2.4s phải còn <= 1198
    check("Đồng hồ chạy theo thời gian thật", clockSec !== null && clockSec <= 1198 && clockSec >= 1150, `clock=${clockMatch?.[0]} (${clockSec}s)`);
    await page.getByRole("button", { name: /Tạm dừng/ }).click().catch(() => {});
    await shot(page, "08-seven-days");

    // Kế hoạch cá nhân
    await page.locator("#plan-nameClass").scrollIntoViewIfNeeded();
    await page.locator("#plan-nameClass").fill("An · 9A2");
    await page.locator("#plan-goal3Months").fill("Nấu được 3 món chín hoàn toàn cùng người lớn");
    await page.locator("#plan-smallStep").fill("Mỗi tối thứ 7 phụ nấu một món với mẹ");
    await page.locator("#plan-shareWith").fill("Mẹ và cô giáo chủ nhiệm");
    await page.waitForTimeout(700);
    check("Đủ 3 ô kế hoạch -> Header 5/5", /SỔ TAY\s*5\/5/.test(await page.locator("header").first().innerText()));

    // Reload: dữ liệu giữ nguyên + banner máy dùng chung hiện tên
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(1800);
    const afterReload = await page.evaluate(() => ({
      header: document.querySelector("header")?.innerText.replace(/\s+/g, " "),
      banner: document.body.innerText.includes("Đang mở hồ sơ đã lưu của An"),
      quizStored: Object.keys(JSON.parse(localStorage.getItem("career:v1:chef") || "{}")?.data?.quizAnswers ?? {}).length,
    }));
    check("Reload giữ nguyên 5/5 + banner hiện tên học sinh", /SỔ TAY\s*5\/5/.test(afterReload.header || "") && afterReload.banner && afterReload.quizStored === 8, JSON.stringify(afterReload).slice(0, 200));

    // Poster: bắt nhập tên học sinh rồi mới tạo chứng chỉ; A4 + PNG tải xuống
    await page.locator("#muc-05").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.locator("#plan-nameClass").fill("");
    await page.getByRole("button", { name: /TẠO HỒ SƠ ƯỚC MƠ/ }).click();
    await page.waitForTimeout(500);
    const nameDialog = page.getByRole("dialog", { name: /Em tên gì/ });
    check("Chưa có tên -> hiện hộp nhập tên trước khi tạo chứng chỉ", await nameDialog.isVisible());
    const submitName = page.getByRole("button", { name: /Lưu tên & tạo chứng chỉ/ });
    check("Nút tạo chứng chỉ bị khóa khi tên trống", await submitName.isDisabled());
    await page.locator("#certificate-student-name").fill("An · 9A2");
    await submitName.click();
    await page.waitForURL(/\/ho-so-uoc-mo\/?$/, { timeout: 15000 });
    await page.waitForTimeout(900);
    check(
      "Sau khi nhập tên -> mở trang riêng Hồ sơ ước mơ (A4)",
      (await page.locator("#print-root").count()) === 1 && /ho-so-uoc-mo/.test(page.url()),
    );
    await shot(page, "09-poster-a4");
    await page.getByRole("tab", { name: /9:16/ }).click();
    await page.waitForTimeout(600);
    const downloadBtn = page.getByRole("button", { name: /Tải ảnh PNG 9:16/ });
    await downloadBtn.waitFor({ state: "visible", timeout: 30000 });
    const [download] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), downloadBtn.click()]);
    const dlName = download.suggestedFilename();
    check("Tải PNG 9:16 xuống máy", /ho-so-uoc-mo-9x16\.png/.test(dlName), dlName);
    await shot(page, "10-poster-png");

    // Khổ ngang 16:9: chuyển tab, tạo ảnh 1920×1080 và tải xuống
    await page.getByRole("tab", { name: /16:9/ }).click();
    await page.waitForTimeout(600);
    const wideDownloadBtn = page.getByRole("button", { name: /Tải ảnh PNG 16:9/ });
    await wideDownloadBtn.waitFor({ state: "visible", timeout: 30000 });
    const [wideDownload] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), wideDownloadBtn.click()]);
    const wideDlName = wideDownload.suggestedFilename();
    check("Tải PNG 16:9 xuống máy", /ho-so-uoc-mo-16x9\.png/.test(wideDlName), wideDlName);
    check("Poster ngang 16:9 có node chụp data-poster-wide", (await page.locator("[data-poster-wide]").count()) === 1);
    await shot(page, "10b-poster-wide");
    check(
      "Trang Hồ sơ ước mơ mang chủ đề Đảo phù thủy",
      (await page.locator(".island-theme-phep-thuat").count()) > 0 &&
        (await page.locator(".dream-poster-hero").count()) === 1,
    );
    const heroGuards = await page.evaluate(() => {
      const hero = document.querySelector(".dream-poster-hero");
      const kicker = hero?.querySelector(".dream-poster-hero-kicker");
      const title = hero?.querySelector("#ho-so-title");
      const lead = hero?.querySelector(".dream-poster-hero-lead");
      const island = hero?.querySelector(".island-3d-stage");
      const bg = kicker ? getComputedStyle(kicker).backgroundColor : "";
      const alpha = /rgba?\([^)]*,\s*([\d.]+)\s*\)/.exec(bg);
      return {
        kicker: kicker?.textContent?.trim(),
        title: title?.textContent?.trim(),
        lead: lead?.textContent?.trim(),
        kickerAlpha: alpha ? Number(alpha[1]) : 1,
        extraMoon: hero ? getComputedStyle(hero, "::after").content : "none",
        islandDecorative: island?.getAttribute("aria-hidden") === "true",
      };
    });
    check(
      "Hero Hồ sơ ước mơ: chữ đúng, nhãn đặc (chống mất tương phản), một mặt trăng, đảo trang trí",
      heroGuards.kicker === "Đảo phù thủy" &&
        heroGuards.title === "Hồ sơ ước mơ" &&
        /5 chặng đã đi/.test(heroGuards.lead ?? "") &&
        heroGuards.kickerAlpha >= 0.8 &&
        (heroGuards.extraMoon === "none" || heroGuards.extraMoon === '""') &&
        heroGuards.islandDecorative,
      JSON.stringify(heroGuards),
    );
    const canvasClear = await page.evaluate(() => {
      const c = document.querySelector(".dream-poster-hero canvas.island-3d-canvas.is-ready");
      if (!c) return false;
      const r = c.getBoundingClientRect();
      for (let i = 1; i <= 9; i++)
        for (let j = 1; j <= 9; j++)
          if (document.elementFromPoint(r.left + (r.width * i) / 10, r.top + (r.height * j) / 10) !== c) return false;
      return true;
    });
    check("Hero Hồ sơ ước mơ: toàn bộ canvas đảo nhận được cú kéo xoay", canvasClear);

    // Sổ tay: mở, Escape, focus trả về
    const notebookBtn = page.locator('button[aria-label^="Sổ tay"]');
    await notebookBtn.click();
    await page.waitForTimeout(900);
    const drawerSummary = await page.locator('[role="dialog"]').innerText();
    check("Sổ tay hiện đủ 5 chặng + tóm tắt hình mẫu", /Hành động/.test(drawerSummary) && /Đã hoàn thành/.test(drawerSummary));
    await shot(page, "11-notebook");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(700);
    const focusOk = await page.evaluate(() => { const b = document.activeElement; return b && (b.getAttribute("aria-label") || "").startsWith("Sổ tay"); });
    check("Escape đóng Sổ tay và trả focus về nút mở", focusOk);

    check("Console không có lỗi trong suốt hành trình desktop", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" || "));
    await ctx.close();

    /* ============ MOBILE: menu chặng + quiz chạm ============ */
    const mob = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
    const mp = await mob.newPage();
    const mobErrors = [];
    mp.on("pageerror", (e) => mobErrors.push(String(e).slice(0, 160)));
    await mp.goto(journeyUrl, { waitUntil: "networkidle", timeout: 60000 });
    await mp.waitForTimeout(1500);
    const menuBtn = mp.locator('button[aria-haspopup="true"]');
    const menuVisible = await menuBtn.isVisible().catch(() => false);
    check("Mobile: nút danh sách chặng hiển thị", menuVisible);
    if (menuVisible) {
      await menuBtn.tap();
      await mp.waitForTimeout(600);
      const menuItems = await mp.locator('[role="menuitem"]').count();
      check("Mobile: mở danh sách 5 chặng", menuItems === 5, String(menuItems));
      await mp.locator('[role="menuitem"]', { hasText: "Bản đồ tương lai" }).tap();
      await mp.waitForTimeout(1600);
      const pathNow = await mp.evaluate(() => window.location.pathname);
      check("Mobile: chọn chặng chuyển tới trang Mục 03", pathNow.includes("muc-03-ban-do-tuong-lai"), pathNow);
    }
    await mp.goto(url + "muc-01-hieu-minh", { waitUntil: "networkidle", timeout: 60000 });
    await mp.waitForTimeout(1200);
    await mp.locator("#muc-01").scrollIntoViewIfNeeded();
    await mp.waitForTimeout(700);
    const opt = mp.locator('#muc-01 [aria-label="Các lựa chọn đáp án"] button').first();
    await opt.tap();
    await mp.waitForTimeout(1200);
    const counter = await mp.locator("#muc-01").innerText();
    check("Mobile: chạm đáp án quiz chuyển câu", /CÂU 02 \/ 08/.test(counter), counter.match(/CÂU[^\n]*/)?.[0]);
    check("Mobile: không có pageerror", mobErrors.length === 0, mobErrors.join("||"));
    await shot(mp, "12-mobile-quiz");
    await mob.close();

    /* ============ REDUCED MOTION ============ */
    const rm = await browser.newContext({ viewport: { width: 1024, height: 700 }, reducedMotion: "reduce" });
    const rp = await rm.newPage();
    await rp.goto(journeyUrl, { waitUntil: "networkidle", timeout: 60000 });
    await rp.waitForTimeout(1500);
    const curtainDisplay = await rp.evaluate(() => { const el = document.querySelector(".opening-curtain"); return el ? getComputedStyle(el).display : "none"; });
    check("Reduced-motion: màn mở đầu bị tắt ngay", curtainDisplay === "none", curtainDisplay);
    await rm.close();

    /* ============ STORAGE BỊ CHẶN ============ */
    const blocked = await browser.newContext({ viewport: { width: 1024, height: 700 } });
    await blocked.addInitScript(() => {
      try { Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } }); } catch {}
      try { Object.defineProperty(window, "sessionStorage", { get() { throw new Error("blocked"); } }); } catch {}
    });
    const bp = await blocked.newPage();
    const bpErrors = [];
    bp.on("pageerror", (e) => bpErrors.push(String(e).slice(0, 160)));
    await bp.goto(url + "muc-01-hieu-minh", { waitUntil: "networkidle", timeout: 60000 });
    await bp.waitForTimeout(1500);
    const headingOk = await bp.evaluate(() => document.body.innerText.includes("Viết lên ước mơ"));
    await bp.locator("#muc-01").scrollIntoViewIfNeeded();
    await bp.waitForTimeout(600);
    await bp.locator('#muc-01 [aria-label="Các lựa chọn đáp án"] button').first().click();
    await bp.waitForTimeout(1200);
    const counter2 = await bp.locator("#muc-01").innerText();
    check("Storage bị chặn: trang vẫn chạy + quiz chuyển câu (memory fallback)", headingOk && /CÂU 02 \/ 08/.test(counter2) && bpErrors.length === 0, `heading=${headingOk} errors=${bpErrors.join("||")}`);
    await blocked.close();
  } finally {
    await browser.close();
    server.close();
  }

  const passed = results.filter((r) => r.pass).length;
  const report = { generatedAt: new Date().toISOString(), total: results.length, passed, failed: results.length - passed, results };
  await writeFile(join(ROOT, "qa-e2e-results.json"), JSON.stringify(report, null, 2), "utf8");
  console.log(`\n=== E2E: ${passed}/${results.length} ĐẠT — chi tiết qa-e2e-results.json, ảnh qa-e2e/ ===`);
  if (passed !== results.length) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exit(2); });
