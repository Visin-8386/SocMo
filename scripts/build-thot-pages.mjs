/**
 * Rasterise the 19 SVG pages of "Chiếc thớt vạn năng" into PNG pages for LeafThrough.
 * Source: scripts/source/chieu-thot-van-nang.html (single-file SVG comic).
 * Output: public/thot/pages/01.png … 19.png + public/thot/pages.json
 *
 * The source expects two custom fonts (PH = handwriting, BG = display) that are not
 * bundled in the file. We substitute Vietnamese-capable Google fonts (Mali / Baloo 2),
 * download their woff2 subsets once into public/thot/fonts, and bake the lettering into
 * each PNG so LeafThrough renders the pages identically without any font dependency.
 */
import { existsSync } from "node:fs";
import { mkdir, writeFile, readFile, rm, cp } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const SOURCE = join(ROOT, "scripts", "source", "chieu-thot-van-nang.html");
const TEMP = join(ROOT, "scripts", "source", ".render-thot.html");
const PNG_DIR = join(ROOT, "scripts", "source", ".thot-png");
const FONT_DIR = join(ROOT, "scripts", "source", "fonts");
const PAGE_DIR = join(ROOT, "public", "thot", "pages");
const META = join(ROOT, "public", "thot", "pages.json");
const DATA = join(ROOT, "src", "data", "comic", "chieu-thot-van-nang.ts");

const FONTS = [
  {
    file: "baloo2-800-vietnamese.woff2",
    url: "https://fonts.gstatic.com/s/baloo2/v23/wXK0E3kTposypRydzVT08TS3JnAmtdiayppn_led7Q.woff2",
    family: "BG",
    weight: 800,
    range: "U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB",
  },
  {
    file: "baloo2-800-latin.woff2",
    url: "https://fonts.gstatic.com/s/baloo2/v23/wXK0E3kTposypRydzVT08TS3JnAmtdiayppo_lc.woff2",
    family: "BG",
    weight: 800,
    range: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0300-0304, U+0308-0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
  },
  {
    file: "mali-400-vietnamese.woff2",
    url: "https://fonts.gstatic.com/s/mali/v13/N0ba2SRONuN4SDnED2xx.woff2",
    family: "PH",
    weight: 400,
    range: "U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB",
  },
  {
    file: "mali-400-latin.woff2",
    url: "https://fonts.gstatic.com/s/mali/v13/N0ba2SRONuN4SCPED2xx.woff2",
    family: "PH",
    weight: 400,
    range: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0300-0304, U+0308-0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
  },
  {
    file: "mali-700-vietnamese.woff2",
    url: "https://fonts.gstatic.com/s/mali/v13/N0bV2SRONuN4QJbhGkdQJObW.woff2",
    family: "PH",
    weight: 700,
    range: "U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB",
  },
  {
    file: "mali-700-latin.woff2",
    url: "https://fonts.gstatic.com/s/mali/v13/N0bV2SRONuN4QJbhGl1QJObW.woff2",
    family: "PH",
    weight: 700,
    range: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0300-0304, U+0308-0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
  },
];

function chromeExecutable() {
  return [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].find((p) => existsSync(p));
}

async function main() {
  await mkdir(FONT_DIR, { recursive: true });
  await mkdir(PAGE_DIR, { recursive: true });
  await rm(PNG_DIR, { recursive: true, force: true });
  await mkdir(PNG_DIR, { recursive: true });

  for (const f of FONTS) {
    const dest = join(FONT_DIR, f.file);
    if (!existsSync(dest)) {
      console.log(`Tải font ${f.file}…`);
      const r = await fetch(f.url);
      if (!r.ok) throw new Error(`Font download failed: ${f.url} (${r.status})`);
      await writeFile(dest, Buffer.from(await r.arrayBuffer()));
    }
  }

  const faceCss = await Promise.all(
    FONTS.map(async (f) => {
      const b64 = (await readFile(join(FONT_DIR, f.file))).toString("base64");
      const weight = f.family === "BG" ? "100 900" : String(f.weight);
      return `@font-face{font-family:'${f.family}';font-style:normal;font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${b64}) format('woff2');unicode-range:${f.range};}`;
    })
  ).then((rules) => rules.join("\n"));

  const raw = await readFile(SOURCE, "utf8");
  if (!raw.includes("/* DÁN LẠI 6 DÒNG @font-face")) {
    throw new Error("Nguồn không còn chỗ chèn @font-face — kiểm tra lại file gốc.");
  }
  const html = raw.replace("/* DÁN LẠI 6 DÒNG @font-face (PH và BG) TỪ FILE GỐC VÀO ĐÂY */", faceCss);
  await writeFile(TEMP, html, "utf8");

  const exe = chromeExecutable();
  if (!exe) throw new Error("Không tìm thấy Chrome/Edge trên máy.");
  const browser = await chromium.launch({ executablePath: exe, headless: true });
  let alts = [];
  let texts = [];
  try {
    const context = await browser.newContext({ viewport: { width: 900, height: 1000 }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    page.on("pageerror", (e) => console.error("[pageerror]", e.message));
    await page.goto(`file:///${TEMP.replace(/\\/g, "/")}`, { waitUntil: "load" });

    await page.evaluate(async () => {
      await Promise.all([
        document.fonts.load('700 60px BG', 'CHÚ TÁM THỚT'),
        document.fonts.load('400 29px PH', 'Chú ơi đ'),
        document.fonts.ready,
      ]);
      // bubbles() chạy lại sau khi phông đã sẵn sàng để khung bong bóng khít chữ.
      bubbles();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });

    const count = await page.evaluate(() => P.length);
    alts = await page.evaluate(() => P.map((p) => p.alt));
    texts = [];
    for (let i = 0; i < count; i++) {
      const sec = page.locator(".page").nth(i);
      const text = await sec.evaluate((node) => {
        const parts = [];
        let prev = "";
        for (const t of node.querySelectorAll("text")) {
          const s = t.textContent?.trim() ?? "";
          if (s && s !== prev) parts.push(s);
          prev = s;
        }
        return parts.join(" ");
      });
      const file = `${String(i + 1).padStart(2, "0")}.png`;
      await sec.screenshot({ path: join(PNG_DIR, file), animations: "disabled" });
      texts.push(text);
      console.log(`[${i + 1}/${count}] ${file} — ${alts[i].slice(0, 60)}`);
    }
  } finally {
    await browser.close();
  }

  execFileSync("python", [join(ROOT, "scripts", "convert-thot-pages.py"), PNG_DIR, PAGE_DIR], {
    stdio: "inherit",
  });
  await rm(PNG_DIR, { recursive: true, force: true });
  await rm(TEMP, { force: true });

  const meta = alts.map((alt, i) => ({
    src: `/thot/pages/${String(i + 1).padStart(2, "0")}.webp`,
    alt,
    text: texts[i],
  }));
  await writeFile(META, JSON.stringify({ title: "Chiếc thớt vạn năng", pages: meta }, null, 2) + "\n", "utf8");

  const ts =
    `import { withBasePath } from "@/lib/base-path";\n\n` +
    `/** Trang truyện "Chiếc thớt vạn năng" — sinh tự động từ scripts/build-thot-pages.mjs. */\n` +
    `export interface ThotPage {\n  src: string;\n  alt: string;\n  text: string;\n}\n\n` +
    `export const THOT_PAGES: ThotPage[] = [\n` +
    meta
      .map(
        (p) =>
          `  { src: withBasePath(${JSON.stringify(p.src)}), alt: ${JSON.stringify(p.alt)}, text: ${JSON.stringify(p.text)} },`
      )
      .join("\n") +
    `\n];\n`;
  await mkdir(join(ROOT, "src", "data", "comic"), { recursive: true });
  await writeFile(DATA, ts, "utf8");

  // Bản HTML độc lập dùng <leaf-through> Web Component + vendor cục bộ (chạy offline trên mọi host tĩnh).
  const VENDOR = join(ROOT, "public", "thot", "vendor");
  await rm(VENDOR, { recursive: true, force: true });
  await mkdir(join(VENDOR, "leafthrough"), { recursive: true });
  await cp(join(ROOT, "node_modules", "leafthrough", "dist"), join(VENDOR, "leafthrough", "dist"), {
    recursive: true,
    filter: (src) => !src.endsWith(".map"),
  });
  await cp(join(ROOT, "node_modules", "three", "build", "three.module.js"), join(VENDOR, "three.module.js"));
  await cp(join(ROOT, "node_modules", "three", "build", "three.core.js"), join(VENDOR, "three.core.js"));

  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const figures = meta
    .map(
      (p) =>
        `      <figure>\n        <img src="${p.src.replace(/^\/thot\//, "")}" alt="${esc(p.alt)}" />\n        <figcaption>${esc(p.text)}</figcaption>\n      </figure>`
    )
    .join("\n");
  const LAST = meta.length - 1;
  const standalone = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,">
<title>Chiếc thớt vạn năng — LeafThrough</title>
<meta name="description" content="Truyện tranh lật trang 3D “Chiếc thớt vạn năng” dựng bằng LeafThrough: bài học về nhiễm chéo trong bếp chú Tám.">
<style>
:root{--ink:#3b2a22;--accent:#a94405;--line:#e5d2b6}
*{box-sizing:border-box}
html,body{margin:0;height:100%;background:radial-gradient(95% 78% at 50% 34%,#fffdf7 0%,#f8ecda 58%,#ead7bc 100%);color:var(--ink);font-family:system-ui,-apple-system,sans-serif}
body{display:flex;flex-direction:column;height:100vh;height:100dvh;overflow:hidden}
header,footer{display:flex;align-items:center;justify-content:center;gap:16px;padding:10px 16px;flex:0 0 auto}
h1{margin:0;font-size:18px;font-weight:600;letter-spacing:.01em;color:#143c5e}
button{font:inherit;font-size:14px;font-weight:700;color:var(--ink);background:rgba(255,253,248,.94);border:1px solid var(--line);border-radius:999px;padding:6px 15px;cursor:pointer;box-shadow:0 6px 18px -12px rgba(92,55,25,.6)}
button:hover:not(:disabled){background:var(--accent);border-color:var(--accent);color:#fffdf7}
button:disabled{opacity:.3;cursor:default}
#stage{flex:1 1 auto;min-height:0;position:relative}
leaf-through{width:100%;height:100%}
#num{min-width:110px;text-align:center;font-size:15px;font-weight:700}
#track{width:min(60vw,340px);height:5px;border-radius:3px;background:#d9c3a5;overflow:hidden}
#bar{height:100%;width:0;background:var(--accent);transition:width .25s}
figure{margin:0}
figcaption{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
<script type="importmap">
{"imports":{"three":"./vendor/three.module.js","leafthrough/element":"./vendor/leafthrough/dist/element.js"}}
</script>
</head>
<body>
<header>
  <button id="prev" type="button" aria-label="Trang trước">◀</button>
  <h1>Chiếc thớt vạn năng</h1>
  <button id="next" type="button" aria-label="Trang sau">▶</button>
</header>
<div id="stage">
  <leaf-through id="book" layout="auto" page-aspect="1.2" loop label="Chiếc thớt vạn năng" keyboard="global">
${figures}
  </leaf-through>
</div>
<footer aria-label="Lật trang">
  <span id="num" aria-live="polite">Bìa</span>
  <div id="track" aria-hidden="true"><div id="bar"></div></div>
</footer>
<script type="module">
import "leafthrough/element";
const book = document.getElementById("book");
book.options = {
  paper: { backColor: "#fffaf0", grainStrength: 0.06, roughness: 0.62 },
  lighting: {
    ambient: { sky: "#fffdf7", ground: "#d9c4a5", intensity: 1.75 },
    sun: { color: "#fff4de", intensity: 1.25, position: [1.2, 1.8, 2.4] },
    floorShadow: 0.18,
  },
};
const num = document.getElementById("num"), bar = document.getElementById("bar");
const prev = document.getElementById("prev"), next = document.getElementById("next");
const LAST = ${LAST};
const label = i => i === 0 ? "Bìa" : i === LAST ? "Sổ tay" : \`Trang \${i} / \${LAST - 1}\`;
function sync() {
  const p = book.page;
  num.textContent = label(p);
  bar.style.width = (p / LAST * 100) + "%";
  prev.disabled = p === 0;
  next.textContent = p === LAST ? "↺" : "▶";
  next.setAttribute("aria-label", p === LAST ? "Đọc lại từ đầu" : "Trang sau");
}
book.addEventListener("pagechange", sync);
book.addEventListener("ready", sync);
prev.onclick = () => book.prev();
next.onclick = () => book.page === LAST ? book.goTo(0, { animate: true }) : book.next();
sync();
</script>
</body>
</html>
`;
  await writeFile(join(ROOT, "public", "thot", "leafthrough.html"), standalone, "utf8");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
