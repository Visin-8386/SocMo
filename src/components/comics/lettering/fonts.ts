/**
 * Nạp font cho canvas bake:
 * - Be Vietnam Pro tự host trong public/comic/fonts (500/700/800) đăng ký bằng FontFace
 *   dưới tên "Comic BV" để không phụ thuộc tên family sinh tự động của next/font.
 * - Viaoda Libre / Xanh Mono đọc từ CSS variables của next/font (--font-display, --font-mono).
 */

export interface FontFamilies {
  sans: string;
  display: string;
  mono: string;
}

export const COMIC_COLORS = {
  paper: "#FAF4E6",
  paperLight: "#FFF7E9",
  paperShade: "#EFE3CB",
  ink: "#1C1917",
  inkSoft: "#4A3F37",
  accent: "#C2410C",
  accentDeep: "#9A3412",
  caption: "#FFF3D6",
  bubble: "#FFFDF8",
  gold: "#E9B44C",
  goldLight: "#F6D88C",
  cloth: "#B23E12",
  clothDark: "#7C2A0C",
  teal: "#1F5C6B",
  sky: "#2B6E8F",
  herb: "#3F7D3A",
} as const;

const SANS_FAMILY = '"Comic BV", "Be Vietnam Pro", system-ui, sans-serif';
const SAMPLE = "Hộp mẫu biến mất — Ợ~ 2–8°C Sóc Dẻ Bếp trưởng";

let registered: Promise<FontFamilies> | null = null;

function withBase(basePath: string, path: string): string {
  if (!basePath) return path;
  return `${basePath.replace(/\/+$/, "")}${path}`;
}

async function registerComicBv(basePath: string): Promise<void> {
  if (typeof document === "undefined" || typeof FontFace === "undefined") return;
  const ranges: Record<string, string> = {
    vietnamese:
      "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB",
    "latin-ext":
      "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF",
    latin:
      "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
  };
  const jobs: Promise<FontFace>[] = [];
  for (const weight of [500, 700, 800]) {
    for (const subset of ["vietnamese", "latin-ext", "latin"]) {
      const url = withBase(basePath, `/comic/fonts/bv-${weight}-${subset}.woff2`);
      const face = new FontFace("Comic BV", `url(${JSON.stringify(url)}) format("woff2")`, {
        weight: String(weight),
        style: "normal",
        display: "swap",
        unicodeRange: ranges[subset],
      });
      jobs.push(face.load().then((loaded) => {
        document.fonts.add(loaded);
        return loaded;
      }));
    }
  }
  // Chỉ cần ít nhất một subset nạp được; subset thiếu sẽ rơi về font hệ thống.
  const settled = await Promise.allSettled(jobs);
  if (!settled.some((r) => r.status === "fulfilled")) {
    // Font tự host lỗi (hiếm): vẫn cho phép fallback system-ui.
  }
}

function readCssFamily(varName: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  try {
    const root = document.documentElement;
    const body = document.body;
    const raw =
      getComputedStyle(root).getPropertyValue(varName).trim() ||
      (body ? getComputedStyle(body).getPropertyValue(varName).trim() : "");
    if (!raw) return fallback;
    // Giá trị custom property có thể còn var(...) lồng nhau; thử đọc qua font-family thực của phần tử.
    if (raw.includes("var(")) {
      const probe = document.createElement("span");
      probe.style.cssText = `position:absolute;left:-9999px;top:-9999px;font-family:var(${varName})`;
      body?.appendChild(probe);
      const resolved = getComputedStyle(probe).fontFamily;
      probe.remove();
      if (resolved && !resolved.includes("var(")) return resolved;
      return fallback;
    }
    return raw;
  } catch {
    return fallback;
  }
}

/** Nạp mọi font cần cho lettering, trả về bộ family dùng trong chuỗi font canvas. */
export function loadComicFonts(basePath = ""): Promise<FontFamilies> {
  if (registered) return registered;
  registered = (async () => {
    await registerComicBv(basePath);
    const display = readCssFamily("--font-display", '"Viaoda Libre", Georgia, "Times New Roman", serif');
    const mono = readCssFamily("--font-mono", '"Xanh Mono", ui-monospace, "Courier New", monospace');
    const families: FontFamilies = { sans: SANS_FAMILY, display, mono };
    if (typeof document !== "undefined" && document.fonts?.load) {
      await Promise.allSettled([
        document.fonts.load(`500 48px ${families.sans}`, SAMPLE),
        document.fonts.load(`700 48px ${families.sans}`, SAMPLE),
        document.fonts.load(`800 48px ${families.sans}`, SAMPLE),
        document.fonts.load(`400 64px ${families.display}`, "Hộp mẫu biến mất"),
        document.fonts.load(`400 32px ${families.mono}`, "TẬP 1 · 24 GIỜ"),
      ]);
    }
    return families;
  })();
  return registered;
}

/** Dùng trong test/SSR: bộ family mặc định không cần DOM. */
export const FALLBACK_FONTS: FontFamilies = {
  sans: SANS_FAMILY,
  display: '"Viaoda Libre", Georgia, serif',
  mono: '"Xanh Mono", ui-monospace, monospace',
};
