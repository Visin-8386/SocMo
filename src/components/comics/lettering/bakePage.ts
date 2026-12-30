/**
 * Bake trang truyện lên canvas 2D: giấy → tranh (cắt từ panel, không chữ) → props →
 * caption → bong bóng → SFX → số trang. Chữ tiếng Việt luôn được vẽ tươi bằng font
 * thật (Be Vietnam Pro / Viaoda Libre) nên sắc nét và sửa được bằng dữ liệu.
 */
import {
  END_RULES,
  PAGE_H,
  PAGES,
  SPEAKER_NAMES,
  STORY,
  type PageId,
  type PanelId,
  type PropSpec,
} from "@/data/comic/hop-mau-bien-mat";
import {
  drawCaption,
  drawSpeechBubble,
  layoutBubble,
  placeBubbleBox,
  roundRectPath,
  wrapText,
  type TextMeasure,
} from "./balloons";
import { COMIC_COLORS as C, type FontFamilies } from "./fonts";

export interface ArtImage {
  source: CanvasImageSource;
  width: number;
  height: number;
}

export type ArtLookup = (panel: PanelId) => ArtImage | null | undefined;

export interface BakeOptions {
  /** Chiều rộng canvas trang (px); chiều cao = width × 1.35. */
  width: number;
  fonts: FontFamilies;
  art: ArtLookup;
}

const INK = C.ink;

/* ---------------------------------- tiện ích vẽ ---------------------------------- */

function fontStr(weight: number, px: number, family: string): string {
  return `${weight} ${px}px ${family}`;
}

export function makeMeasure(ctx: CanvasRenderingContext2D): TextMeasure {
  return (text, font) => {
    ctx.font = font;
    return ctx.measureText(text).width;
  };
}

/** Vẽ đoạn văn nhiều kiểu chữ (spans) có ngắt dòng; trả về chiều cao đã vẽ. */
interface RichSpan {
  text: string;
  weight?: number;
  color?: string;
}

function drawRichParagraph(
  ctx: CanvasRenderingContext2D,
  spans: RichSpan[],
  x: number,
  y: number,
  maxWidth: number,
  fontSize: number,
  lineHeight: number,
  family: string,
  baseWeight: number,
  baseColor: string,
): number {
  interface Word {
    text: string;
    weight: number;
    color: string;
    width: number;
  }
  const words: Word[] = [];
  for (const span of spans) {
    const weight = span.weight ?? baseWeight;
    const color = span.color ?? baseColor;
    ctx.font = fontStr(weight, fontSize, family);
    for (const part of span.text.trim().split(/\s+/).filter(Boolean)) {
      words.push({ text: part, weight, color, width: ctx.measureText(part).width });
    }
  }
  const spaceWidth = fontSize * 0.3;
  const lines: Word[][] = [];
  let line: Word[] = [];
  let lineW = 0;
  for (const word of words) {
    const add = (line.length ? spaceWidth : 0) + word.width;
    if (line.length && lineW + add > maxWidth) {
      lines.push(line);
      line = [word];
      lineW = word.width;
    } else {
      line.push(word);
      lineW += add;
    }
  }
  if (line.length) lines.push(line);
  let cx = x;
  let cy = y;
  for (const ln of lines) {
    cx = x;
    for (const word of ln) {
      ctx.font = fontStr(word.weight, fontSize, family);
      ctx.fillStyle = word.color;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(word.text, cx, cy + fontSize * 0.86);
      cx += word.width + spaceWidth;
    }
    cy += lineHeight;
  }
  return cy - y;
}

/* ---------------------------------- giấy nền ---------------------------------- */

let grainTile: HTMLCanvasElement | null = null;

function getGrainTile(): HTMLCanvasElement | null {
  if (grainTile) return grainTile;
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 160;
  const g = c.getContext("2d");
  if (!g) return null;
  const img = g.createImageData(c.width, c.height);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    const v = rand();
    const dark = v < 0.5;
    img.data[i] = dark ? 92 : 255;
    img.data[i + 1] = dark ? 70 : 248;
    img.data[i + 2] = dark ? 45 : 232;
    img.data[i + 3] = Math.floor(Math.abs(v - 0.5) * 2 * 46);
  }
  g.putImageData(img, 0, 0);
  grainTile = c;
  return c;
}

/**
 * Nền giấy kem thủ công: gradient ấm, vân hạt, thớ giấy, hơi ố vàng ở mép,
 * bóng gáy mềm ở phía gáy (side = "left" → gáy bên phải; "right" → gáy bên trái).
 */
export function paintPaper(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  side: "left" | "right",
  tone: "cream" | "white" | "dark" = "cream",
): void {
  const base = tone === "white" ? "#FFFBF1" : tone === "dark" ? "#1B3B4D" : C.paper;
  ctx.save();
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);
  const grad = ctx.createLinearGradient(0, 0, W, H);
  if (tone === "dark") {
    grad.addColorStop(0, "rgba(43,110,143,0.34)");
    grad.addColorStop(0.55, "rgba(27,59,77,0)");
    grad.addColorStop(1, "rgba(11,32,45,0.42)");
  } else {
    grad.addColorStop(0, "rgba(255,252,240,0.55)");
    grad.addColorStop(0.5, "rgba(250,244,230,0)");
    grad.addColorStop(1, "rgba(214,192,152,0.24)");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const tile = getGrainTile();
  if (tile) {
    const pattern = ctx.createPattern(tile, "repeat");
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  // Thớ giấy: vài đường cong rất nhạt.
  ctx.save();
  ctx.lineWidth = Math.max(1, W * 0.0007);
  ctx.strokeStyle = tone === "dark" ? "rgba(255,240,210,0.055)" : "rgba(120,92,52,0.045)";
  let seed = 4242;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 26; i++) {
    const y0 = rnd() * H;
    const x0 = rnd() * W * 0.6;
    const len = W * (0.15 + rnd() * 0.5);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(x0 + len * 0.3, y0 + (rnd() - 0.5) * H * 0.03, x0 + len * 0.7, y0 + (rnd() - 0.5) * H * 0.03, x0 + len, y0 + (rnd() - 0.5) * H * 0.02);
    ctx.stroke();
  }
  ctx.restore();

  if (tone !== "dark") {
    // Hơi ngả vàng ở mép ngoài.
    const edge = ctx.createLinearGradient(0, 0, 0, H);
    edge.addColorStop(0, "rgba(148,112,64,0.12)");
    edge.addColorStop(0.035, "rgba(148,112,64,0)");
    edge.addColorStop(0.965, "rgba(148,112,64,0)");
    edge.addColorStop(1, "rgba(128,92,48,0.16)");
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, W, H);
  }

  // Bóng rãnh gáy (vẽ ở mép gáy của trang).
  const gutterW = W * 0.2;
  const gx = side === "left" ? W - gutterW : 0;
  const gutter = ctx.createLinearGradient(side === "left" ? W : 0, 0, side === "left" ? W - gutterW : gutterW, 0);
  gutter.addColorStop(0, tone === "dark" ? "rgba(8,22,32,0.55)" : "rgba(58,36,18,0.3)");
  gutter.addColorStop(0.3, tone === "dark" ? "rgba(8,22,32,0.22)" : "rgba(58,36,18,0.11)");
  gutter.addColorStop(1, "rgba(58,36,18,0)");
  ctx.fillStyle = gutter;
  ctx.fillRect(gx, 0, gutterW, H);
  // Đường gờ sáng mảnh cạnh gáy.
  const ridge = ctx.createLinearGradient(
    side === "left" ? W - W * 0.055 : W * 0.055,
    0,
    side === "left" ? W - W * 0.035 : W * 0.035,
    0,
  );
  ridge.addColorStop(0, "rgba(255,255,255,0)");
  ridge.addColorStop(0.5, tone === "dark" ? "rgba(255,240,210,0.06)" : "rgba(255,255,255,0.22)");
  ridge.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = ridge;
  ctx.fillRect(side === "left" ? W - W * 0.055 : 0, 0, W * 0.055, H);
  ctx.restore();
}

/* ---------------------------------- tranh & props ---------------------------------- */

function drawRoundedImage(
  ctx: CanvasRenderingContext2D,
  art: ArtImage,
  crop: [number, number, number, number],
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  radius: number,
  frame = true,
): void {
  ctx.save();
  if (frame) {
    ctx.save();
    ctx.shadowColor = "rgba(50,30,12,0.32)";
    ctx.shadowBlur = dw * 0.045;
    ctx.shadowOffsetY = dh * 0.018;
    roundRectPath(ctx, dx, dy, dw, dh, radius);
    ctx.fillStyle = "#F1E4CC";
    ctx.fill();
    ctx.restore();
  }
  roundRectPath(ctx, dx, dy, dw, dh, radius);
  ctx.clip();
  const sx = crop[0] * art.width;
  const sy = crop[1] * art.height;
  const sw = (crop[2] - crop[0]) * art.width;
  const sh = (crop[3] - crop[1]) * art.height;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  // Ảnh nguồn có thể lệch tỉ lệ nhẹ so với khung — phủ kín khung (cover).
  const scale = Math.max(dw / sw, dh / sh);
  const cw = sw * scale;
  const ch = sh * scale;
  ctx.drawImage(art.source, sx, sy, sw, sh, dx + (dw - cw) / 2, dy + (dh - ch) / 2, cw, ch);
  // Ánh sáng in nhẹ trên mặt tranh.
  const sheen = ctx.createLinearGradient(dx, dy, dx + dw, dy + dh);
  sheen.addColorStop(0, "rgba(255,255,255,0.12)");
  sheen.addColorStop(0.4, "rgba(255,255,255,0)");
  sheen.addColorStop(1, "rgba(40,20,5,0.1)");
  ctx.fillStyle = sheen;
  ctx.fillRect(dx, dy, dw, dh);
  ctx.restore();
  if (frame) {
    roundRectPath(ctx, dx, dy, dw, dh, radius);
    ctx.strokeStyle = "rgba(28,25,23,0.62)";
    ctx.lineWidth = Math.max(1.5, dw * 0.008);
    ctx.stroke();
    // Viền giấy trắng mảnh bên trong viền mực.
    roundRectPath(ctx, dx + dw * 0.012, dy + dw * 0.012, dw - dw * 0.024, dh - dw * 0.024, Math.max(2, radius * 0.8));
    ctx.strokeStyle = "rgba(255,250,238,0.4)";
    ctx.lineWidth = Math.max(1, dw * 0.004);
    ctx.stroke();
  }
}

function drawFridgeProp(
  ctx: CanvasRenderingContext2D,
  prop: Extract<PropSpec, { kind: "fridge" }>,
  W: number,
  fonts: FontFamilies,
): void {
  const x = prop.x * W;
  const y = prop.y * W;
  const w = prop.w * W;
  const h = prop.h * W;
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(prop.rot ?? 0);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = "rgba(50,30,12,0.28)";
  ctx.shadowBlur = w * 0.07;
  ctx.shadowOffsetY = h * 0.06;
  roundRectPath(ctx, 0, 0, w, h, w * 0.07);
  ctx.fillStyle = "#F2FAFC";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "#2F7B93";
  ctx.lineWidth = Math.max(2, w * 0.022);
  ctx.stroke();
  // Ba ngăn tủ mát.
  const pad = w * 0.07;
  const gap = w * 0.035;
  const cellW = (w - pad * 2 - gap * 2) / 3;
  const topPad = h * 0.11;
  const shelfH = h * 0.54;
  prop.items.forEach((label, i) => {
    const cx0 = pad + i * (cellW + gap);
    const empty = i === 2;
    roundRectPath(ctx, cx0, topPad, cellW, shelfH, cellW * 0.14);
    ctx.fillStyle = empty ? "rgba(255,255,255,0.7)" : "#FFFFFF";
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, w * 0.011);
    ctx.setLineDash(empty ? [w * 0.035, w * 0.028] : []);
    ctx.strokeStyle = empty ? "#C2410C" : "#2F7B93";
    ctx.stroke();
    ctx.setLineDash([]);
    // Nắp hộp xanh cho hai ngăn đầu.
    if (!empty) {
      ctx.fillStyle = "#3E9AB8";
      roundRectPath(ctx, cx0 + cellW * 0.14, topPad - shelfH * 0.12, cellW * 0.72, shelfH * 0.22, cellW * 0.08);
      ctx.fill();
      ctx.strokeStyle = "rgba(28,25,23,0.45)";
      ctx.lineWidth = Math.max(1, w * 0.007);
      ctx.stroke();
    }
    ctx.fillStyle = empty ? C.accent : INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const size = empty ? cellW * 0.19 : cellW * 0.21;
    ctx.font = fontStr(700, size, fonts.sans);
    const lines = label.split(" ");
    const ly = topPad + shelfH * (empty ? 0.55 : 0.7);
    lines.forEach((ln, li) => ctx.fillText(ln, cx0 + cellW / 2, ly + li * size * 1.06 - (lines.length - 1) * size * 0.53));
  });
  // Nhiệt độ tủ mát.
  ctx.fillStyle = "#1F5C6B";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = fontStr(700, h * 0.17, fonts.mono);
  ctx.fillText(prop.note, w / 2, h - h * 0.14);
  ctx.restore();
}

function drawNotebookProp(
  ctx: CanvasRenderingContext2D,
  prop: Extract<PropSpec, { kind: "notebook" }>,
  W: number,
  fonts: FontFamilies,
): void {
  const x = prop.x * W;
  const y = prop.y * W;
  const w = prop.w * W;
  const h = prop.h * W;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(prop.rot ?? 0);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = "rgba(50,30,12,0.28)";
  ctx.shadowBlur = w * 0.06;
  ctx.shadowOffsetY = h * 0.06;
  roundRectPath(ctx, 0, 0, w, h, w * 0.045);
  ctx.fillStyle = "#FFFDF8";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = C.accent;
  ctx.lineWidth = Math.max(2, w * 0.018);
  ctx.stroke();
  // Gáy sổ.
  ctx.fillStyle = C.accent;
  ctx.fillRect(w * 0.06, 0, w * 0.045, h);
  const left = w * 0.16;
  ctx.fillStyle = C.accentDeep;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = fontStr(800, h * 0.15, fonts.sans);
  ctx.fillText(prop.title, left, h * 0.24);
  ctx.strokeStyle = "rgba(28,25,23,0.25)";
  ctx.lineWidth = Math.max(1, w * 0.006);
  ctx.beginPath();
  ctx.moveTo(left, h * 0.3);
  ctx.lineTo(w * 0.93, h * 0.3);
  ctx.stroke();
  const rows = prop.rows.slice(0, 3);
  rows.forEach((row, i) => {
    const ry = h * (0.45 + i * 0.17);
    ctx.fillStyle = C.inkSoft;
    ctx.font = fontStr(700, h * 0.09, fonts.mono);
    ctx.fillText(row, left, ry);
    ctx.strokeStyle = "rgba(28,25,23,0.35)";
    ctx.lineWidth = Math.max(1, w * 0.005);
    ctx.beginPath();
    ctx.moveTo(left + w * 0.25, ry + h * 0.01);
    ctx.lineTo(w * 0.93, ry + h * 0.01);
    ctx.stroke();
  });
  ctx.fillStyle = C.accent;
  ctx.textAlign = "right";
  ctx.font = fontStr(700, h * 0.115, fonts.mono);
  ctx.fillText(prop.note, w * 0.91, h * 0.93);
  ctx.restore();
}

function drawProps(
  ctx: CanvasRenderingContext2D,
  props: PropSpec[] | undefined,
  W: number,
  fonts: FontFamilies,
): void {
  if (!props) return;
  for (const prop of props) {
    if (prop.kind === "fridge") drawFridgeProp(ctx, prop, W, fonts);
    else if (prop.kind === "notebook") drawNotebookProp(ctx, prop, W, fonts);
  }
}

/* ---------------------------------- SFX “Ợ~” vẽ tay ---------------------------------- */

export function drawBurstSfx(
  ctx: CanvasRenderingContext2D,
  opts: { x: number; y: number; size: number; rot: number; pageWidth: number },
): void {
  const s = opts.size * opts.pageWidth;
  ctx.save();
  ctx.translate(opts.x * opts.pageWidth, opts.y * opts.pageWidth);
  ctx.rotate(opts.rot);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const traceGlyph = () => {
    // Chữ O.
    ctx.beginPath();
    ctx.ellipse(-s * 0.42, 0, s * 0.3, s * 0.38, -0.12, 0, Math.PI * 2);
    // Dấu móc (Ơ).
    ctx.moveTo(-s * 0.2, -s * 0.33);
    ctx.quadraticCurveTo(-s * 0.02, -s * 0.44, -s * 0.11, -s * 0.62);
    // Dấu ngã ~.
    ctx.moveTo(s * 0.14, s * 0.02);
    ctx.bezierCurveTo(s * 0.28, -s * 0.24, s * 0.42, s * 0.28, s * 0.56, 0.02 * s);
    ctx.bezierCurveTo(s * 0.68, -s * 0.2, s * 0.82, s * 0.24, s * 0.98, -s * 0.02);
  };

  // Lớp viền kem dày phía sau.
  ctx.strokeStyle = "#FFF3D6";
  ctx.lineWidth = s * 0.32;
  traceGlyph();
  ctx.stroke();
  ctx.fillStyle = "#FFF3D6";
  ctx.beginPath();
  ctx.ellipse(-s * 0.42, s * 0.57, s * 0.12, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Nét mực đen hơi nghiêng, đầu bút tròn.
  ctx.strokeStyle = INK;
  ctx.lineWidth = s * 0.13;
  traceGlyph();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(-s * 0.42, s * 0.57, s * 0.066, s * 0.056, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Vài nét gạch nhấn quanh chữ cho cảm giác bật ra.
  ctx.strokeStyle = C.accent;
  ctx.lineWidth = s * 0.055;
  const ticks: Array<[number, number, number, number]> = [
    [-s * 0.86, -s * 0.5, -s * 0.98, -s * 0.66],
    [-s * 0.03, -s * 0.78, -s * 0.08, -s * 0.98],
    [s * 1.02, -s * 0.3, s * 1.18, -s * 0.4],
    [-s * 0.82, s * 0.25, -s * 0.98, s * 0.36],
  ];
  for (const [x1, y1, x2, y2] of ticks) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------------------------------- đầu trang / chân trang ---------------------------------- */

function drawFolio(ctx: CanvasRenderingContext2D, side: "left" | "right", folio: number, W: number, fonts: FontFamilies): void {
  const y = 1.297 * W;
  ctx.save();
  ctx.fillStyle = "rgba(28,25,23,0.62)";
  ctx.font = fontStr(500, 0.022 * W, fonts.mono);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = side === "left" ? "left" : "right";
  ctx.fillText(String(folio).padStart(2, "0"), (side === "left" ? 0.075 : 0.925) * W, y);
  // Chấm trang trí nhỏ.
  ctx.fillStyle = "rgba(194,65,12,0.6)";
  ctx.beginPath();
  ctx.arc((side === "left" ? 0.145 : 0.855) * W, y - 0.006 * W, 0.005 * W, 0, Math.PI * 2);
  ctx.fill();
  // Tên truyện chạy đầu trang.
  ctx.fillStyle = "rgba(28,25,23,0.42)";
  ctx.font = fontStr(500, 0.0155 * W, fonts.mono);
  ctx.textAlign = side === "left" ? "left" : "right";
  ctx.fillText("HỘP MẪU BIẾN MẤT · TẬP 1", (side === "left" ? 0.075 : 0.925) * W, 0.042 * W);
  ctx.restore();
}

/* ---------------------------------- trang nội dung ---------------------------------- */

export interface LetteringIssue {
  page: PageId;
  width: number;
  kind: "caption" | "bubble" | "overlap" | "safe-area" | "folio" | "measure";
  detail: string;
}

interface LetteringBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Kiểm tra hộp caption/bong bóng bằng chính công thức và bộ đo được truyền vào.
 * Dùng chung cho unit test (bộ đo xấp xỉ) và audit trong trình duyệt (metrics canvas thật).
 */
export function auditLetteringLayout(
  W: number,
  fonts: FontFamilies,
  measure: TextMeasure,
): LetteringIssue[] {
  const issues: LetteringIssue[] = [];
  const pageH = PAGE_H * W;
  const bodyPx = 0.036 * W;
  const namePx = 0.0255 * W;
  const lineH = bodyPx * 1.32;
  const padX = 0.031 * W;
  const padY = 0.029 * W;
  const eps = 0.75;

  for (const pageId of Object.keys(PAGES) as PageId[]) {
    const layout = PAGES[pageId];
    if (!layout || (!layout.caption && !(layout.bubbles?.length ?? 0))) continue;
    const safe =
      layout.side === "left"
        ? { left: 0.07 * W, right: 0.08 * W, top: 0.06 * W, bottom: 0.06 * W }
        : { left: 0.08 * W, right: 0.07 * W, top: 0.06 * W, bottom: 0.06 * W };
    const boxes: Array<LetteringBox & { label: string }> = [];

    const checkBox = (label: string, box: LetteringBox): void => {
      if (
        box.x < safe.left - eps ||
        box.y < safe.top - eps ||
        box.x + box.w > W - safe.right + eps ||
        box.y + box.h > pageH - safe.bottom + eps
      ) {
        issues.push({
          page: pageId,
          width: W,
          kind: "safe-area",
          detail: `${label} vượt vùng an toàn: ${JSON.stringify(box)}`,
        });
      }
      if (box.y >= pageH * 0.82) {
        issues.push({
          page: pageId,
          width: W,
          kind: "folio",
          detail: `${label} chạm vùng số trang: y=${box.y.toFixed(1)}`,
        });
      }
      for (const other of boxes) {
        const overlapX = Math.min(box.x + box.w, other.x + other.w) - Math.max(box.x, other.x);
        const overlapY = Math.min(box.y + box.h, other.y + other.h) - Math.max(box.y, other.y);
        if (overlapX > 1 && overlapY > 1) {
          issues.push({
            page: pageId,
            width: W,
            kind: "overlap",
            detail: `${label} chồng ${other.label}: ${JSON.stringify(box)} vs ${JSON.stringify(other)}`,
          });
        }
      }
      boxes.push({ ...box, label });
    };

    if (layout.caption) {
      const cap = layout.caption;
      const capFontSize = 0.0335 * W;
      const capPadX = 0.03 * W;
      const capPadY = 0.025 * W;
      const capLineH = capFontSize * 1.34;
      const capFont = fontStr(600, capFontSize, fonts.sans);
      const innerW = cap.w * W - capPadX * 2;
      const lines = wrapText(cap.text, capFont, innerW, measure);
      for (const line of lines) {
        if (measure(line, capFont) > innerW + eps) {
          issues.push({
            page: pageId,
            width: W,
            kind: "caption",
            detail: `Dòng caption rộng hơn hộp: ${JSON.stringify(line)}`,
          });
        }
      }
      const box: LetteringBox = {
        x: cap.x * W,
        y: cap.y * W,
        w: cap.w * W,
        h: Math.ceil(capPadY * 2 + lines.length * capLineH),
      };
      checkBox("caption", box);
    }

    for (const [index, bubble] of (layout.bubbles ?? []).entries()) {
      const maxW = bubble.w * W;
      const bl = layoutBubble(
        {
          name: SPEAKER_NAMES[bubble.who],
          text: bubble.text,
          maxWidth: maxW,
          fontSize: bodyPx,
          nameFontSize: namePx,
          lineHeight: lineH,
          padX,
          padY,
          minWidth: 0.24 * W,
          fontFamily: fonts.sans,
          textWeight: 600,
          nameWeight: 800,
        },
        measure,
      );
      const label = `bubble#${index + 1}`;
      if (bl.width > maxW + eps) {
        issues.push({
          page: pageId,
          width: W,
          kind: "bubble",
          detail: `${label} rộng ${bl.width.toFixed(1)} > maxW ${maxW.toFixed(1)}`,
        });
      }
      const textInner = bl.width - padX * 2;
      for (const line of bl.lines) {
        if (measure(line, bl.textFont) > textInner + eps) {
          issues.push({
            page: pageId,
            width: W,
            kind: "bubble",
            detail: `${label} chữ tràn ngang: ${JSON.stringify(line)}`,
          });
        }
      }
      if (bl.name && measure(bl.name, bl.nameFont) > textInner + eps) {
        issues.push({
          page: pageId,
          width: W,
          kind: "bubble",
          detail: `${label} tên tràn ngang: ${JSON.stringify(bl.name)}`,
        });
      }
      const slotX = bubble.x * W + (maxW - bl.width) / 2;
      const box = placeBubbleBox(bl, slotX, bubble.y * W, safe, W, pageH);
      checkBox(label, box);
    }
  }
  return issues;
}

function drawBubblesAndCaption(
  ctx: CanvasRenderingContext2D,
  pageId: PageId,
  W: number,
  fonts: FontFamilies,
): void {
  const layout = PAGES[pageId];
  if (!layout) return;
  const measure = makeMeasure(ctx);
  const bodyPx = 0.036 * W;
  const namePx = 0.0255 * W;
  const lineH = bodyPx * 1.32;
  const padX = 0.031 * W;
  const padY = 0.029 * W;
  // Vùng an toàn: gáy 8% bề rộng trang, lề ngoài 7%, trên/dưới 6%.
  const safe =
    layout.side === "left"
      ? { left: 0.07 * W, right: 0.08 * W, top: 0.06 * W, bottom: 0.06 * W }
      : { left: 0.08 * W, right: 0.07 * W, top: 0.06 * W, bottom: 0.06 * W };

  if (layout.caption) {
    const cap = layout.caption;
    // Đặt caption: nếu vượt đáy trang thì kéo lên vừa vùng an toàn.
    drawCaption(ctx, {
      text: cap.text,
      x: cap.x * W,
      y: cap.y * W,
      w: cap.w * W,
      fontSize: 0.0335 * W,
      lineHeight: 0.0335 * W * 1.34,
      padX: 0.03 * W,
      padY: 0.025 * W,
      fontFamily: fonts.sans,
      measure,
      ink: INK,
      fill: C.caption,
      strokeWidth: 0.0042 * W,
    });
  }

  for (const bubble of layout.bubbles ?? []) {
    const maxW = bubble.w * W;
    const bl = layoutBubble(
      {
        name: SPEAKER_NAMES[bubble.who],
        text: bubble.text,
        maxWidth: maxW,
        fontSize: bodyPx,
        nameFontSize: namePx,
        lineHeight: lineH,
        padX,
        padY,
        minWidth: 0.24 * W,
        fontFamily: fonts.sans,
        textWeight: 600,
        nameWeight: 800,
      },
      measure,
    );
    const slotX = bubble.x * W + (maxW - bl.width) / 2;
    const box = placeBubbleBox(bl, slotX, bubble.y * W, safe, W, PAGE_H * W);
    const tail = bubble.tail ? { x: bubble.tail[0] * W, y: bubble.tail[1] * W } : null;
    drawSpeechBubble(ctx, {
      layout: bl,
      box,
      tailTip: tail,
      tailAt: bubble.tailAt,
      tailWidth: 0.09 * W,
      ink: INK,
      fill: C.bubble,
      accent: "#B93C0B",
      strokeWidth: 0.0048 * W,
    });
  }

  if (layout.sfx) {
    drawBurstSfx(ctx, {
      x: layout.sfx.x,
      y: layout.sfx.y,
      size: layout.sfx.size,
      rot: layout.sfx.rot,
      pageWidth: W,
    });
  }
}

function bakeArtPage(
  ctx: CanvasRenderingContext2D,
  pageId: PageId,
  W: number,
  fonts: FontFamilies,
  art: ArtLookup,
): void {
  const page = PAGES[pageId];
  if (!page) return;
  paintPaper(ctx, W, W * PAGE_H, page.side, "cream");
  if (page.art) {
    const a = page.art;
    const img = art(a.panel);
    const dx = a.x * W;
    const dy = a.y * W;
    const dw = a.w * W;
    const cropW = (a.crop[2] - a.crop[0]) * 4;
    const cropH = (a.crop[3] - a.crop[1]) * 3;
    const dh = (dw * cropH) / cropW;
    if (img) {
      drawRoundedImage(ctx, img, a.crop, dx, dy, dw, dh, Math.min(dw, dh) * 0.035, true);
    } else {
      roundRectPath(ctx, dx, dy, dw, dh, dw * 0.03);
      const g = ctx.createLinearGradient(dx, dy, dx, dy + dh);
      g.addColorStop(0, "#28455A");
      g.addColorStop(1, "#112736");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.fillStyle = "rgba(255,247,233,0.75)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = fontStr(500, 0.03 * W, fonts.mono);
      ctx.fillText("Đang in tranh…", dx + dw / 2, dy + dh / 2);
    }
  }
  drawProps(ctx, page.props, W, fonts);
  drawBubblesAndCaption(ctx, pageId, W, fonts);
  if (page.folio) drawFolio(ctx, page.side, page.folio, W, fonts);
}

/* ---------------------------------- trang tiêu đề p1 ---------------------------------- */

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function bakeTitlePage(ctx: CanvasRenderingContext2D, W: number, fonts: FontFamilies, art: ArtLookup): void {
  const H = W * PAGE_H;
  paintPaper(ctx, W, H, "right", "cream");
  ctx.save();
  // Dải màu trên đỉnh trang.
  const topBand = ctx.createLinearGradient(0, 0, 0, H * 0.36);
  topBand.addColorStop(0, "rgba(178,62,18,0.16)");
  topBand.addColorStop(1, "rgba(178,62,18,0)");
  ctx.fillStyle = topBand;
  ctx.fillRect(0, 0, W, H * 0.36);

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // Kicker.
  ctx.fillStyle = C.accentDeep;
  ctx.font = fontStr(500, 0.023 * W, fonts.mono);
  ctx.fillText("VIẾT LÊN ƯỚC MƠ · TRUYỆN TRANH 3D", W / 2, 0.13 * W);

  // Tiêu đề lớn.
  ctx.fillStyle = INK;
  ctx.font = fontStr(400, 0.168 * W, fonts.display);
  ctx.fillText("Hộp mẫu", W / 2, 0.295 * W);
  ctx.fillStyle = C.accent;
  ctx.font = fontStr(400, 0.178 * W, fonts.display);
  ctx.fillText("biến mất", W / 2, 0.445 * W);

  // Họa tiết ngăn cách.
  ctx.strokeStyle = "rgba(28,25,23,0.35)";
  ctx.lineWidth = Math.max(1.5, W * 0.0028);
  ctx.beginPath();
  ctx.moveTo(W * 0.2, H * 0.475);
  ctx.lineTo(W * 0.44, H * 0.475);
  ctx.moveTo(W * 0.56, H * 0.475);
  ctx.lineTo(W * 0.8, H * 0.475);
  ctx.stroke();
  drawStar(ctx, W / 2, H * 0.475, W * 0.022, C.accent);

  // Nhãn tập.
  const pillW = W * 0.56;
  const pillH = 0.062 * W;
  const pillX = (W - pillW) / 2;
  const pillY = 0.505 * W;
  roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = "rgba(31,92,107,0.12)";
  ctx.fill();
  ctx.strokeStyle = "rgba(31,92,107,0.45)";
  ctx.lineWidth = Math.max(1.5, W * 0.0025);
  ctx.stroke();
  ctx.fillStyle = C.teal;
  ctx.font = fontStr(500, 0.024 * W, fonts.mono);
  ctx.fillText("TẬP 1 · KHÁM PHÁ NGHỀ ĐẦU BẾP", W / 2, pillY + pillH * 0.66);

  // Ba chân dung nhân vật.
  const cast = STORY.cast;
  const centers = [0.25, 0.5, 0.75];
  const radius = 0.098 * W;
  const cy = 0.72 * W;
  cast.forEach((member, i) => {
    const cx = centers[i] * W;
    const img = art(member.panel);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#EFE1C6";
    ctx.fill();
    ctx.clip();
    if (img) {
      const [x0, y0, x1, y1] = member.crop;
      const sw = (x1 - x0) * img.width;
      const sh = (y1 - y0) * img.height;
      const scale = Math.max((radius * 2) / sw, (radius * 2) / sh);
      const cw = sw * scale;
      const ch = sh * scale;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img.source, x0 * img.width, y0 * img.height, sw, sh, cx - cw / 2, cy - ch / 2, cw, ch);
    }
    ctx.restore();
    // Viền tròn kem + mực.
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "#FFF7E9";
    ctx.lineWidth = 0.014 * W;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 0.007 * W, 0, Math.PI * 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.0035 * W;
    ctx.stroke();
    // Tên + vai trò.
    ctx.fillStyle = INK;
    ctx.font = fontStr(400, 0.062 * W, fonts.display);
    ctx.fillText(member.name, cx, 0.895 * W);
    ctx.fillStyle = C.accentDeep;
    ctx.font = fontStr(500, 0.02 * W, fonts.mono);
    ctx.fillText(member.role.toUpperCase(), cx, 0.935 * W);
  });

  // Lời giới thiệu ngắn cuối trang.
  ctx.strokeStyle = "rgba(28,25,23,0.22)";
  ctx.lineWidth = Math.max(1, W * 0.002);
  ctx.beginPath();
  ctx.moveTo(W * 0.18, 1.025 * W);
  ctx.lineTo(W * 0.82, 1.025 * W);
  ctx.stroke();
  ctx.fillStyle = C.inkSoft;
  ctx.font = fontStr(500, 0.028 * W, fonts.sans);
  ctx.fillText("Một đêm trong bếp, ba hộp mẫu lưu,", W / 2, 1.09 * W);
  ctx.fillText("và một câu trả lời thật bất ngờ.", W / 2, 1.135 * W);

  // Dấu nhà xuất bản.
  ctx.fillStyle = "rgba(28,25,23,0.55)";
  ctx.font = fontStr(500, 0.02 * W, fonts.mono);
  ctx.fillText(STORY.publisher.toUpperCase(), W / 2, 1.265 * W);
  ctx.restore();
}

/* ---------------------------------- trang 3 điều p13 ---------------------------------- */

function bakeRulesPage(ctx: CanvasRenderingContext2D, W: number, fonts: FontFamilies): void {
  const H = W * PAGE_H;
  paintPaper(ctx, W, H, "right", "cream");
  ctx.save();
  // Nền trang trí nhẹ.
  const glow = ctx.createRadialGradient(W * 0.82, H * 0.12, 0, W * 0.82, H * 0.12, W * 0.6);
  glow.addColorStop(0, "rgba(233,180,76,0.24)");
  glow.addColorStop(1, "rgba(233,180,76,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = C.accentDeep;
  ctx.font = fontStr(500, 0.023 * W, fonts.mono);
  ctx.fillText("BA ĐIỀU CẦN NHỚ", 0.09 * W, 0.13 * W);

  ctx.fillStyle = INK;
  ctx.font = fontStr(400, 0.112 * W, fonts.display);
  ctx.fillText("Ba điều", 0.09 * W, 0.255 * W);
  ctx.fillStyle = C.accent;
  ctx.fillText("Sóc Dẻ dặn", 0.09 * W, 0.365 * W);

  ctx.fillStyle = C.inkSoft;
  ctx.font = fontStr(500, 0.029 * W, fonts.sans);
  ctx.fillText("Trước khi rời bếp, nhớ nằm lòng:", 0.09 * W, 0.43 * W);

  const cardX = 0.085 * W;
  const cardW = 0.83 * W;
  const cardH = 0.205 * W;
  const gap = 0.034 * W;
  const startY = 0.48 * W;
  const tints = [
    { bg: "#FFF4DA", border: "#D39A2E", badge: "#F2B84B" },
    { bg: "#E6F5FA", border: "#3F8DA8", badge: "#5CA9C4" },
    { bg: "#FCE6DB", border: "#C2410C", badge: "#E06A36" },
  ];
  const spans: RichSpan[][] = [
    [{ text: "Giữ mẫu lưu đủ " }, { text: "24 giờ.", weight: 800, color: C.accent }],
    [{ text: "Bảo quản trong tủ mát " }, { text: "2–8°C.", weight: 800, color: C.accent }],
    [{ text: "Mất mẫu phải báo ngay, " }, { text: "không giấu.", weight: 800, color: C.accent }],
  ];
  const tags = ["24 GIỜ", "2–8°C", "BÁO NGAY"];
  for (let i = 0; i < 3; i++) {
    const y = startY + i * (cardH + gap);
    const tint = tints[i];
    // Bóng cứng.
    roundRectPath(ctx, cardX + 0.006 * W, y + 0.008 * W, cardW, cardH, 0.03 * W);
    ctx.fillStyle = "rgba(28,25,23,0.2)";
    ctx.fill();
    roundRectPath(ctx, cardX, y, cardW, cardH, 0.03 * W);
    ctx.fillStyle = tint.bg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.004 * W;
    ctx.stroke();
    // Vạch màu bên trái.
    ctx.save();
    roundRectPath(ctx, cardX, y, cardW, cardH, 0.03 * W);
    ctx.clip();
    ctx.fillStyle = tint.border;
    ctx.fillRect(cardX, y, 0.022 * W, cardH);
    ctx.restore();
    // Huy hiệu số.
    const bx = cardX + 0.115 * W;
    const by = y + cardH / 2;
    ctx.beginPath();
    ctx.arc(bx, by, 0.055 * W, 0, Math.PI * 2);
    ctx.fillStyle = tint.badge;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.0035 * W;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = fontStr(400, 0.075 * W, fonts.display);
    ctx.fillText(String(i + 1), bx, by + 0.004 * W);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    // Nhãn nhỏ + câu điều luật.
    ctx.fillStyle = C.accentDeep;
    ctx.font = fontStr(500, 0.0185 * W, fonts.mono);
    ctx.fillText(`ĐIỀU ${i + 1} · ${tags[i]}`, cardX + 0.2 * W, y + 0.068 * W);
    drawRichParagraph(
      ctx,
      spans[i],
      cardX + 0.2 * W,
      y + 0.095 * W,
      cardW - 0.24 * W,
      0.037 * W,
      0.048 * W,
      fonts.sans,
      500,
      INK,
    );
  }

  // Chân trang: lời nhắc + ngôi sao.
  const footY = startY + 3 * cardH + 2 * gap + 0.06 * W;
  ctx.strokeStyle = "rgba(28,25,23,0.25)";
  ctx.lineWidth = Math.max(1, W * 0.002);
  ctx.setLineDash([0.008 * W, 0.008 * W]);
  ctx.beginPath();
  ctx.moveTo(0.09 * W, footY);
  ctx.lineTo(0.91 * W, footY);
  ctx.stroke();
  ctx.setLineDash([]);
  drawStar(ctx, 0.12 * W, footY + 0.062 * W, 0.019 * W, C.accent);
  ctx.fillStyle = C.inkSoft;
  ctx.font = fontStr(500, 0.027 * W, fonts.sans);
  ctx.fillText("Lưu mẫu đúng cách — an toàn cho mọi bữa ăn.", 0.16 * W, footY + 0.071 * W);

  drawFolio(ctx, "right", 13, W, fonts);
  ctx.restore();
}

/* ---------------------------------- trang kết p14 ---------------------------------- */

function bakeEndPage(ctx: CanvasRenderingContext2D, W: number, fonts: FontFamilies): void {
  const H = W * PAGE_H;
  paintPaper(ctx, W, H, "left", "cream");
  ctx.save();
  const glow = ctx.createRadialGradient(W * 0.25, H * 0.08, 0, W * 0.25, H * 0.08, W * 0.75);
  glow.addColorStop(0, "rgba(223,242,255,0.7)");
  glow.addColorStop(1, "rgba(223,242,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = C.accentDeep;
  ctx.font = fontStr(500, 0.023 * W, fonts.mono);
  ctx.fillText("HẾT TRUYỆN", 0.09 * W, 0.14 * W);
  ctx.fillStyle = INK;
  ctx.font = fontStr(400, 0.108 * W, fonts.display);
  ctx.fillText("Nhớ 3 điều", 0.09 * W, 0.27 * W);
  ctx.fillStyle = C.accent;
  ctx.fillText("trước khi rời bếp", 0.09 * W, 0.378 * W);

  ctx.fillStyle = C.inkSoft;
  ctx.font = fontStr(500, 0.028 * W, fonts.sans);
  ctx.fillText("Mang theo ba điều này vào bếp mỗi ngày:", 0.09 * W, 0.44 * W);

  // Danh sách 3 điều.
  const listX = 0.09 * W;
  const listW = 0.82 * W;
  const rowH = 0.098 * W;
  const startY = 0.5 * W;
  END_RULES.forEach((rule, i) => {
    const y = startY + i * (rowH + 0.024 * W);
    roundRectPath(ctx, listX, y, listW, rowH, 0.022 * W);
    ctx.fillStyle = i === 0 ? "rgba(255,243,214,0.9)" : i === 1 ? "rgba(230,245,250,0.9)" : "rgba(252,230,219,0.9)";
    ctx.fill();
    ctx.strokeStyle = "rgba(28,25,23,0.2)";
    ctx.lineWidth = Math.max(1.5, W * 0.0025);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(listX + 0.06 * W, y + rowH / 2, 0.026 * W, 0, Math.PI * 2);
    ctx.fillStyle = C.herb;
    ctx.fill();
    ctx.strokeStyle = "#FFFDF8";
    ctx.lineWidth = Math.max(2, W * 0.0055);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(listX + 0.047 * W, y + rowH / 2);
    ctx.lineTo(listX + 0.057 * W, y + rowH / 2 + 0.011 * W);
    ctx.lineTo(listX + 0.075 * W, y + rowH / 2 - 0.011 * W);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = fontStr(600, 0.034 * W, fonts.sans);
    ctx.fillText(rule, listX + 0.105 * W, y + rowH / 2 + 0.012 * W);
  });

  // Hộp mời hành động — nút DOM thật sẽ nổi ngay dưới sách.
  const inviteY = startY + 3 * (rowH + 0.024 * W) + 0.07 * W;
  roundRectPath(ctx, 0.09 * W, inviteY, 0.82 * W, 0.2 * W, 0.03 * W);
  ctx.strokeStyle = "rgba(178,62,18,0.55)";
  ctx.lineWidth = 0.003 * W;
  ctx.setLineDash([0.012 * W, 0.009 * W]);
  ctx.stroke();
  ctx.setLineDash([]);
  drawStar(ctx, W / 2, inviteY + 0.05 * W, 0.022 * W, C.accent);
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = fontStr(400, 0.062 * W, fonts.display);
  ctx.fillText("Sẵn sàng vào bếp chưa?", W / 2, inviteY + 0.12 * W);
  ctx.fillStyle = C.inkSoft;
  ctx.font = fontStr(500, 0.024 * W, fonts.mono);
  ctx.fillText("LÀM THỬ THÁCH TRẠM KIỂM DUYỆT", W / 2, inviteY + 0.165 * W);
  ctx.textAlign = "left";

  drawFolio(ctx, "left", 14, W, fonts);
  ctx.restore();
}

/* ---------------------------------- colophon p15 ---------------------------------- */

function bakeColophonPage(ctx: CanvasRenderingContext2D, W: number, fonts: FontFamilies): void {
  const H = W * PAGE_H;
  paintPaper(ctx, W, H, "right", "white");
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  // Biểu tượng nhỏ: cuốn sách mở.
  const ix = W / 2;
  const iy = 0.2 * W;
  ctx.strokeStyle = C.accent;
  ctx.lineWidth = 0.007 * W;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(ix, iy + 0.03 * W);
  ctx.quadraticCurveTo(ix - 0.05 * W, iy - 0.005 * W, ix - 0.095 * W, iy + 0.01 * W);
  ctx.lineTo(ix - 0.095 * W, iy + 0.085 * W);
  ctx.quadraticCurveTo(ix - 0.05 * W, iy + 0.07 * W, ix, iy + 0.105 * W);
  ctx.quadraticCurveTo(ix + 0.05 * W, iy + 0.07 * W, ix + 0.095 * W, iy + 0.085 * W);
  ctx.lineTo(ix + 0.095 * W, iy + 0.01 * W);
  ctx.quadraticCurveTo(ix + 0.05 * W, iy - 0.005 * W, ix, iy + 0.03 * W);
  ctx.moveTo(ix, iy + 0.03 * W);
  ctx.lineTo(ix, iy + 0.105 * W);
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.font = fontStr(400, 0.078 * W, fonts.display);
  ctx.fillText(STORY.title, W / 2, 0.375 * W);
  ctx.fillStyle = C.accentDeep;
  ctx.font = fontStr(500, 0.022 * W, fonts.mono);
  ctx.fillText("TRUYỆN TRANH 3D · TẬP 1", W / 2, 0.42 * W);

  ctx.strokeStyle = "rgba(28,25,23,0.25)";
  ctx.lineWidth = Math.max(1, W * 0.002);
  ctx.beginPath();
  ctx.moveTo(W * 0.22, 0.46 * W);
  ctx.lineTo(W * 0.78, 0.46 * W);
  ctx.stroke();

  // Các dòng colophon.
  ctx.fillStyle = C.inkSoft;
  ctx.font = fontStr(500, 0.029 * W, fonts.sans);
  const lines: string[] = [STORY.colophon[1], STORY.colophon[2]];
  let y = 0.53 * W;
  for (const line of lines) {
    ctx.fillText(line, W / 2, y);
    y += 0.049 * W;
  }

  // Hộp kiến thức cốt lõi.
  const boxW = 0.76 * W;
  const boxH = 0.29 * W;
  const boxX = (W - boxW) / 2;
  const boxY = 0.665 * W;
  roundRectPath(ctx, boxX, boxY, boxW, boxH, 0.03 * W);
  ctx.fillStyle = "rgba(255,243,214,0.7)";
  ctx.fill();
  ctx.strokeStyle = "rgba(28,25,23,0.22)";
  ctx.lineWidth = Math.max(1.5, W * 0.0025);
  ctx.stroke();
  ctx.fillStyle = C.accentDeep;
  ctx.font = fontStr(500, 0.0195 * W, fonts.mono);
  ctx.fillText("KIẾN THỨC TRONG TRUYỆN", W / 2, boxY + 0.055 * W);
  ctx.fillStyle = INK;
  ctx.font = fontStr(500, 0.0285 * W, fonts.sans);
  const facts = ["Giữ mẫu lưu thức ăn đủ 24 giờ.", "Bảo quản trong tủ mát 2–8°C.", "Mất mẫu phải báo ngay, không giấu."];
  facts.forEach((fact, i) => {
    ctx.fillText(fact, W / 2, boxY + 0.115 * W + i * 0.055 * W);
  });

  // Nhà xuất bản + năm.
  ctx.fillStyle = INK;
  ctx.font = fontStr(400, 0.07 * W, fonts.display);
  ctx.fillText(STORY.publisher, W / 2, 1.075 * W);
  ctx.fillStyle = C.inkSoft;
  ctx.font = fontStr(500, 0.021 * W, fonts.mono);
  ctx.fillText("ẤN PHẨM NỘI BỘ · KHÔNG BÁN", W / 2, 1.125 * W);

  // Trang trí góc.
  drawStar(ctx, 0.14 * W, 1.2 * W, 0.024 * W, "rgba(194,65,12,0.55)");
  drawStar(ctx, 0.86 * W, 1.2 * W, 0.024 * W, "rgba(31,92,107,0.55)");

  drawFolio(ctx, "right", 15, W, fonts);
  ctx.restore();
}

/* ---------------------------------- ghi chú p16 ---------------------------------- */

function bakeNotesPage(ctx: CanvasRenderingContext2D, W: number, fonts: FontFamilies): void {
  const H = W * PAGE_H;
  paintPaper(ctx, W, H, "left", "white");
  ctx.save();
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = C.accentDeep;
  ctx.font = fontStr(500, 0.023 * W, fonts.mono);
  ctx.fillText("TRANG CỦA EM", 0.09 * W, 0.13 * W);
  ctx.fillStyle = INK;
  ctx.font = fontStr(400, 0.1 * W, fonts.display);
  ctx.fillText("Ghi chú của em", 0.09 * W, 0.245 * W);
  ctx.fillStyle = C.inkSoft;
  ctx.font = fontStr(500, 0.028 * W, fonts.sans);
  ctx.fillText("Ba dòng kẻ để em ghi lại điều mình nhớ nhất.", 0.09 * W, 0.305 * W);

  const startY = 0.4 * W;
  const blockH = 0.235 * W;
  const lineGap = 0.062 * W;
  STORY.notesPrompts.forEach((prompt, i) => {
    const y = startY + i * blockH;
    // Số thứ tự trong vòng tròn.
    ctx.beginPath();
    ctx.arc(0.12 * W, y - 0.008 * W, 0.028 * W, 0, Math.PI * 2);
    ctx.fillStyle = i === 0 ? "#F2B84B" : i === 1 ? "#5CA9C4" : "#E06A36";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.003 * W;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = fontStr(400, 0.038 * W, fonts.display);
    ctx.fillText(String(i + 1), 0.12 * W, y - 0.004 * W);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    // Câu hỏi.
    ctx.fillStyle = INK;
    ctx.font = fontStr(600, 0.033 * W, fonts.sans);
    const lines = wrapText(prompt, fontStr(600, 0.033 * W, fonts.sans), 0.76 * W, makeMeasure(ctx));
    lines.forEach((ln, li) => ctx.fillText(ln, 0.17 * W, y + li * 0.044 * W));
    const linesBottom = y + (lines.length - 1) * 0.044 * W + 0.035 * W;
    // Hai dòng kẻ.
    ctx.strokeStyle = "rgba(120,98,70,0.45)";
    ctx.lineWidth = Math.max(1.5, W * 0.002);
    ctx.setLineDash([]);
    for (let k = 0; k < 2; k++) {
      const ly = linesBottom + 0.02 * W + k * lineGap;
      ctx.beginPath();
      ctx.moveTo(0.17 * W, ly);
      ctx.lineTo(0.9 * W, ly);
      ctx.stroke();
    }
  });

  // Góc trang trí nhỏ.
  drawStar(ctx, 0.87 * W, 1.14 * W, 0.022 * W, "rgba(194,65,12,0.5)");
  drawFolio(ctx, "left", 16, W, fonts);
  ctx.restore();
}

/* ---------------------------------- endpaper e1/e2 ---------------------------------- */

function drawKitchenMotif(ctx: CanvasRenderingContext2D, kind: number, x: number, y: number, s: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, s * 0.09);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  switch (kind % 5) {
    case 0: {
      // Nồi.
      ctx.beginPath();
      ctx.roundRect(-s * 0.42, -s * 0.15, s * 0.84, s * 0.58, s * 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, -s * 0.02);
      ctx.lineTo(-s * 0.3, -s * 0.02);
      ctx.moveTo(s * 0.3, -s * 0.02);
      ctx.lineTo(s * 0.5, -s * 0.02);
      ctx.moveTo(-s * 0.24, -s * 0.15);
      ctx.quadraticCurveTo(0, -s * 0.32, s * 0.24, -s * 0.15);
      ctx.stroke();
      break;
    }
    case 1: {
      // Thìa.
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.32, s * 0.2, s * 0.27, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.05);
      ctx.lineTo(0, s * 0.55);
      ctx.stroke();
      break;
    }
    case 2: {
      // Lá.
      ctx.beginPath();
      ctx.moveTo(0, s * 0.5);
      ctx.quadraticCurveTo(-s * 0.5, s * 0.05, 0, -s * 0.5);
      ctx.quadraticCurveTo(s * 0.5, s * 0.05, 0, s * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, s * 0.5);
      ctx.lineTo(0, -s * 0.35);
      ctx.stroke();
      break;
    }
    case 3: {
      // Sao.
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? s * 0.46 : s * 0.2;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    default: {
      // Chảo.
      ctx.beginPath();
      ctx.arc(-s * 0.08, 0, s * 0.36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.25, -s * 0.06);
      ctx.lineTo(s * 0.62, -s * 0.22);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

function bakeEndpaper(ctx: CanvasRenderingContext2D, id: "e1" | "e2", W: number, fonts: FontFamilies): void {
  const H = W * PAGE_H;
  const side = id === "e1" ? "left" : "right";
  paintPaper(ctx, W, H, side, "dark");
  ctx.save();
  // Hoa văn lặp: lưới nghiêng dụng cụ bếp + chấm nhỏ.
  const step = W * 0.17;
  const cols = Math.ceil(W / step) + 2;
  const rows = Math.ceil(H / (step * 0.92)) + 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = (c + (r % 2 ? 0.5 : 0)) * step - step * 0.2;
      const py = (r + 0.35) * step * 0.92;
      const kind = (r * 3 + c * 2 + (r % 2)) % 5;
      ctx.globalAlpha = 0.24;
      drawKitchenMotif(ctx, kind, px, py, step * 0.24, r % 3 === 0 ? "#F2C879" : "#EBD9B8");
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = "#F2C879";
      ctx.beginPath();
      ctx.arc(px + step * 0.46, py + step * 0.33, W * 0.0045, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Khung viền mảnh.
  const frame = 0.055 * W;
  ctx.strokeStyle = "rgba(242,200,121,0.55)";
  ctx.lineWidth = Math.max(2, W * 0.003);
  ctx.strokeRect(frame, frame, W - frame * 2, H - frame * 2);
  ctx.strokeStyle = "rgba(242,200,121,0.25)";
  ctx.lineWidth = Math.max(1, W * 0.0015);
  ctx.strokeRect(frame + 0.014 * W, frame + 0.014 * W, W - (frame + 0.014 * W) * 2, H - (frame + 0.014 * W) * 2);

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  if (id === "e1") {
    // Nhãn sách "Cuốn truyện của:".
    const w = 0.64 * W;
    const h = 0.3 * W;
    const x = (W - w) / 2;
    const y = 0.34 * W;
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = W * 0.04;
    ctx.shadowOffsetY = W * 0.014;
    roundRectPath(ctx, x, y, w, h, 0.022 * W);
    ctx.fillStyle = "#FBF3E2";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = "#C99A45";
    ctx.lineWidth = 0.004 * W;
    ctx.stroke();
    roundRectPath(ctx, x + 0.016 * W, y + 0.016 * W, w - 0.032 * W, h - 0.032 * W, 0.015 * W);
    ctx.strokeStyle = "rgba(178,62,18,0.45)";
    ctx.lineWidth = 0.002 * W;
    ctx.stroke();
    ctx.fillStyle = C.accentDeep;
    ctx.font = fontStr(500, 0.024 * W, fonts.mono);
    ctx.fillText("CUỐN TRUYỆN CỦA", W / 2, y + 0.078 * W);
    ctx.fillStyle = INK;
    ctx.font = fontStr(400, 0.078 * W, fonts.display);
    ctx.fillText("Em", W / 2, y + 0.155 * W);
    ctx.strokeStyle = "rgba(28,25,23,0.5)";
    ctx.lineWidth = 0.003 * W;
    ctx.beginPath();
    ctx.moveTo(x + 0.09 * W, y + 0.222 * W);
    ctx.lineTo(x + w - 0.09 * W, y + 0.222 * W);
    ctx.stroke();
    ctx.fillStyle = C.inkSoft;
    ctx.font = fontStr(500, 0.021 * W, fonts.mono);
    ctx.fillText("LỚP · NGÀY ĐỌC", W / 2, y + 0.268 * W);

    ctx.fillStyle = "#F2C879";
    ctx.font = fontStr(400, 0.055 * W, fonts.display);
    ctx.fillText("Hộp mẫu biến mất", W / 2, 0.95 * W);
    ctx.fillStyle = "rgba(235,217,184,0.8)";
    ctx.font = fontStr(500, 0.022 * W, fonts.mono);
    ctx.fillText("TRUYỆN TRANH 3D · TẬP 1", W / 2, 1.0 * W);
  } else {
    const w = 0.7 * W;
    const h = 0.36 * W;
    const x = (W - w) / 2;
    const y = 0.44 * W;
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = W * 0.04;
    ctx.shadowOffsetY = W * 0.014;
    roundRectPath(ctx, x, y, w, h, 0.025 * W);
    ctx.fillStyle = "rgba(13,41,57,0.72)";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = "rgba(242,200,121,0.7)";
    ctx.lineWidth = 0.003 * W;
    ctx.stroke();
    ctx.fillStyle = "#F2C879";
    ctx.font = fontStr(500, 0.022 * W, fonts.mono);
    ctx.fillText("CÒN ĐIỀU GÌ EM MUỐN KỂ?", W / 2, y + 0.09 * W);
    ctx.fillStyle = "#FFF7E9";
    ctx.font = fontStr(400, 0.082 * W, fonts.display);
    ctx.fillText("Lật lại từ đầu", W / 2, y + 0.185 * W);
    ctx.fillStyle = "rgba(235,217,184,0.85)";
    ctx.font = fontStr(500, 0.023 * W, fonts.mono);
    ctx.fillText("và kể cho bạn cùng lớp nghe nhé!", W / 2, y + 0.26 * W);
    ctx.fillStyle = "#F2C879";
    ctx.font = fontStr(400, 0.052 * W, fonts.display);
    ctx.fillText("Viết lên ước mơ", W / 2, 1.08 * W);
  }
  ctx.restore();
}

/* ---------------------------------- API công khai ---------------------------------- */

/** Danh sách panel cần có ảnh để bake trang này. */
export function panelsForPage(pageId: PageId): PanelId[] {
  if (pageId === "cover" || pageId === "e1" || pageId === "p1" || pageId === "p13" || pageId === "p14" || pageId === "p15" || pageId === "p16" || pageId === "e2") {
    if (pageId === "p1") return STORY.cast.map((c) => c.panel);
    if (pageId === "cover") return [6];
    if (pageId === "e1" || pageId === "e2") return [];
    return [];
  }
  const page = PAGES[pageId];
  return page?.art ? [page.art.panel] : [];
}

export function pageCanvasSize(width: number): { width: number; height: number } {
  return { width, height: Math.round(width * PAGE_H) };
}

/** Bake một trang in / endpaper / bìa trong (trang tiêu đề, 3 điều, kết, colophon, ghi chú). */
export function bakePage(pageId: PageId, opts: BakeOptions): HTMLCanvasElement {
  if (pageId === "cover") return bakeCoverBase(opts);
  const { width: W, height: H } = pageCanvasSize(opts.width);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const fonts = opts.fonts;
  switch (pageId) {
    case "e1":
    case "e2":
      bakeEndpaper(ctx, pageId, W, fonts);
      break;
    case "p1":
      bakeTitlePage(ctx, W, fonts, opts.art);
      break;
    case "p13":
      bakeRulesPage(ctx, W, fonts);
      break;
    case "p14":
      bakeEndPage(ctx, W, fonts);
      break;
    case "p15":
      bakeColophonPage(ctx, W, fonts);
      break;
    case "p16":
      bakeNotesPage(ctx, W, fonts);
      break;
    default:
      bakeArtPage(ctx, pageId, W, fonts, opts.art);
      break;
  }
  return canvas;
}

/* ---------------------------------- bìa trước / sau ---------------------------------- */

function paintCloth(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#BE4515");
  g.addColorStop(0.45, "#B23E12");
  g.addColorStop(1, "#8E2F0C");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Vân dệt chéo kiểu vải bookcloth.
  ctx.globalAlpha = 0.13;
  ctx.lineWidth = Math.max(1, W * 0.0012);
  for (let i = -H; i < W + H; i += W * 0.012) {
    ctx.strokeStyle = i % 2 === 0 ? "#FFD9A0" : "#4A1404";
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + H * 0.45, H);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, H);
    ctx.lineTo(i + H * 0.45, 0);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tile = getGrainTile();
  if (tile) {
    const pat = ctx.createPattern(tile, "repeat");
    if (pat) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
  }
  // Vignette mép bìa.
  const edge = ctx.createLinearGradient(0, 0, 0, H);
  edge.addColorStop(0, "rgba(0,0,0,0.22)");
  edge.addColorStop(0.08, "rgba(0,0,0,0)");
  edge.addColorStop(0.92, "rgba(0,0,0,0)");
  edge.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, W, H);
  // Rãnh gáy (French groove) dọc bên trái bìa.
  ctx.fillStyle = "rgba(40,10,2,0.5)";
  ctx.fillRect(W * 0.052, 0, W * 0.007, H);
  ctx.fillStyle = "rgba(255,215,170,0.24)";
  ctx.fillRect(W * 0.059, 0, W * 0.004, H);
  ctx.restore();
}

function drawGoldFrame(ctx: CanvasRenderingContext2D, W: number, H: number, color: string | CanvasGradient, lw: number): void {
  const m = 0.06 * W;
  const r = 0.022 * W;
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  roundRectPath(ctx, m, m, W - m * 2, H - m * 2, r);
  ctx.stroke();
  const m2 = m + 0.018 * W;
  ctx.lineWidth = lw * 0.45;
  roundRectPath(ctx, m2, m2, W - m2 * 2, H - m2 * 2, r * 0.7);
  ctx.stroke();
  // Hoa văn góc.
  const c = 0.055 * W;
  for (const [cx, cy] of [
    [m2 + c, m2 + c],
    [W - m2 - c, m2 + c],
    [m2 + c, H - m2 - c],
    [W - m2 - c, H - m2 - c],
  ] as Array<[number, number]>) {
    ctx.beginPath();
    ctx.arc(cx, cy, lw * 2.2, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

/** Bìa trước — lớp vải + tranh in chìm + tiêu đề dập nổi (chưa có nhũ vàng). */
export function bakeCoverBase(opts: BakeOptions): HTMLCanvasElement {
  const W = opts.width;
  const H = Math.round(W * PAGE_H);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const fonts = opts.fonts;
  paintCloth(ctx, W, H);
  drawGoldFrame(ctx, W, H, "rgba(233,180,76,0.45)", 0.006 * W);

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  // Bóng chìm cho tiêu đề (khớp vị trí với lớp nhũ).
  ctx.fillStyle = "rgba(60,18,4,0.55)";
  ctx.font = fontStr(400, 0.165 * W, fonts.display);
  ctx.fillText("Hộp mẫu", W / 2 + 0.005 * W, 0.238 * W + 0.006 * W);
  ctx.font = fontStr(400, 0.178 * W, fonts.display);
  ctx.fillText("biến mất", W / 2 + 0.005 * W, 0.4 * W + 0.006 * W);

  // Tấm tranh bìa in nổi, có viền nhũ.
  const ax = 0.115 * W;
  const ay = 0.445 * W;
  const aw = 0.77 * W;
  const ah = 0.61 * W;
  const img = opts.art(6);
  // Bóng tấm tranh.
  ctx.shadowColor = "rgba(20,6,0,0.5)";
  ctx.shadowBlur = W * 0.035;
  ctx.shadowOffsetY = W * 0.016;
  roundRectPath(ctx, ax, ay, aw, ah, 0.032 * W);
  ctx.fillStyle = "#5B1F08";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.save();
  roundRectPath(ctx, ax, ay, aw, ah, 0.032 * W);
  ctx.clip();
  if (img) {
    // Ảnh Sóc Dẻ (panel 6) phủ kín khung, hơi lệch xuống để lộ mũ.
    const crop: [number, number, number, number] = [0.14, 0.12, 0.92, 0.98];
    const sx = crop[0] * img.width;
    const sy = crop[1] * img.height;
    const sw = (crop[2] - crop[0]) * img.width;
    const sh = (crop[3] - crop[1]) * img.height;
    const scale = Math.max(aw / sw, ah / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img.source, sx, sy, sw, sh, ax + (aw - dw) / 2, ay + (ah - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = "#F6D88C";
    ctx.fillRect(ax, ay, aw, ah);
  }
  // Ánh sáng + vignette trong tấm tranh.
  const sheen = ctx.createLinearGradient(ax, ay, ax + aw, ay + ah);
  sheen.addColorStop(0, "rgba(255,240,200,0.22)");
  sheen.addColorStop(0.35, "rgba(255,255,255,0)");
  sheen.addColorStop(1, "rgba(30,8,0,0.28)");
  ctx.fillStyle = sheen;
  ctx.fillRect(ax, ay, aw, ah);
  ctx.restore();
  // Viền tranh: kem + nhũ mờ.
  roundRectPath(ctx, ax, ay, aw, ah, 0.032 * W);
  ctx.strokeStyle = "#F7E7C4";
  ctx.lineWidth = 0.014 * W;
  ctx.stroke();
  roundRectPath(ctx, ax + 0.012 * W, ay + 0.012 * W, aw - 0.024 * W, ah - 0.024 * W, 0.024 * W);
  ctx.strokeStyle = "rgba(233,180,76,0.85)";
  ctx.lineWidth = 0.004 * W;
  ctx.stroke();

  // Băng chân bìa kem.
  const bandY = 1.108 * W;
  const bandH = 0.17 * W;
  const bandX = 0.115 * W;
  const bandW = 0.77 * W;
  roundRectPath(ctx, bandX, bandY, bandW, bandH, 0.02 * W);
  ctx.fillStyle = "#FBF1DC";
  ctx.fill();
  ctx.strokeStyle = "rgba(233,180,76,0.8)";
  ctx.lineWidth = 0.004 * W;
  ctx.stroke();
  ctx.fillStyle = "#8E2F0C";
  ctx.font = fontStr(500, 0.0215 * W, fonts.mono);
  ctx.fillText("TRUYỆN TRANH AN TOÀN THỰC PHẨM", W / 2, bandY + 0.06 * W);
  ctx.fillStyle = INK;
  ctx.font = fontStr(500, 0.029 * W, fonts.sans);
  ctx.fillText("Khám phá nghề đầu bếp cùng Sóc Dẻ", W / 2, bandY + 0.105 * W);
  ctx.fillStyle = "rgba(28,25,23,0.6)";
  ctx.font = fontStr(500, 0.0185 * W, fonts.mono);
  ctx.fillText("VIẾT LÊN ƯỚC MƠ", W / 2, bandY + 0.14 * W);
  ctx.restore();
  return canvas;
}

/** Lớp nhũ vàng bìa trước — nền trong suốt, chỉ chứa chữ và họa tiết dập nhũ. */
export function bakeCoverFoil(opts: Pick<BakeOptions, "width" | "fonts">): HTMLCanvasElement {
  const W = opts.width;
  const H = Math.round(W * PAGE_H);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const fonts = opts.fonts;
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const foil = ctx.createLinearGradient(0, 0.05 * W, W, 0.45 * W);
  foil.addColorStop(0, "#F8DE9A");
  foil.addColorStop(0.35, "#E9B44C");
  foil.addColorStop(0.62, "#FFE9AE");
  foil.addColorStop(1, "#C78F2E");
  // Đường viền + góc.
  drawGoldFrame(ctx, W, H, foil, 0.007 * W);
  drawGoldFrame(ctx, W, H, "rgba(233,180,76,0.55)", 0.003 * W);
  // Kicker trên.
  ctx.fillStyle = foil;
  ctx.font = fontStr(500, 0.0245 * W, fonts.mono);
  ctx.fillText("TRUYỆN TRANH 3D · TẬP 1", W / 2, 0.118 * W);
  // Hai dòng tiêu đề nhũ.
  ctx.font = fontStr(400, 0.165 * W, fonts.display);
  ctx.fillText("Hộp mẫu", W / 2, 0.238 * W);
  ctx.font = fontStr(400, 0.178 * W, fonts.display);
  ctx.fillText("biến mất", W / 2, 0.4 * W);
  // Hai ngôi sao nhỏ hai bên tiêu đề.
  drawStar(ctx, 0.175 * W, 0.295 * W, 0.02 * W, "#E9B44C");
  drawStar(ctx, 0.825 * W, 0.295 * W, 0.02 * W, "#E9B44C");
  ctx.restore();
  return canvas;
}

/** Bìa sau — vải + nhãn giấy + blurb + 3 chấm kiến thức. */
export function bakeCoverBack(opts: Pick<BakeOptions, "width" | "fonts">): HTMLCanvasElement {
  const W = opts.width;
  const H = Math.round(W * PAGE_H);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const fonts = opts.fonts;
  paintCloth(ctx, W, H);
  // Rãnh gáy ở bên phải bìa sau.
  ctx.save();
  ctx.fillStyle = "rgba(40,10,2,0.5)";
  ctx.fillRect(W - W * 0.059, 0, W * 0.007, H);
  ctx.fillStyle = "rgba(255,215,170,0.24)";
  ctx.fillRect(W - W * 0.063, 0, W * 0.004, H);
  ctx.restore();
  drawGoldFrame(ctx, W, H, "rgba(233,180,76,0.85)", 0.006 * W);

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#F3D28A";
  ctx.font = fontStr(500, 0.023 * W, fonts.mono);
  ctx.fillText("HỘP MẪU BIẾN MẤT · TẬP 1", W / 2, 0.145 * W);

  // Tấm giấy kem chứa lời giới thiệu.
  const x = 0.12 * W;
  const y = 0.2 * W;
  const w = 0.76 * W;
  const h = 0.44 * W;
  ctx.shadowColor = "rgba(20,6,0,0.45)";
  ctx.shadowBlur = W * 0.03;
  ctx.shadowOffsetY = W * 0.014;
  roundRectPath(ctx, x, y, w, h, 0.026 * W);
  ctx.fillStyle = "#FBF1DC";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(233,180,76,0.8)";
  ctx.lineWidth = 0.004 * W;
  ctx.stroke();
  drawStar(ctx, W / 2, y + 0.075 * W, 0.024 * W, C.accent);
  ctx.fillStyle = C.accentDeep;
  ctx.font = fontStr(500, 0.022 * W, fonts.mono);
  ctx.fillText("MỘT ĐÊM TRONG BẾP", W / 2, y + 0.14 * W);
  ctx.fillStyle = INK;
  ctx.font = fontStr(500, 0.034 * W, fonts.sans);
  const lines = wrapText(STORY.blurb, fontStr(500, 0.034 * W, fonts.sans), w - 0.11 * W, makeMeasure(ctx));
  lines.slice(0, 7).forEach((line, i) => {
    ctx.fillText(line, W / 2, y + 0.205 * W + i * 0.05 * W);
  });

  // Ba chấm kiến thức.
  const chips = [
    { label: "24 giờ", sub: "mẫu lưu" },
    { label: "2–8°C", sub: "tủ mát" },
    { label: "báo ngay", sub: "mất mẫu" },
  ];
  const gap = 0.025 * W;
  const chipW = (0.76 * W - gap * 2) / 3;
  const chipY = 0.7 * W;
  chips.forEach((chip, i) => {
    const cx = 0.12 * W + i * (chipW + gap);
    roundRectPath(ctx, cx, chipY, chipW, 0.12 * W, 0.02 * W);
    ctx.fillStyle = "rgba(251,241,220,0.12)";
    ctx.fill();
    ctx.strokeStyle = "rgba(243,210,138,0.75)";
    ctx.lineWidth = 0.003 * W;
    ctx.stroke();
    ctx.fillStyle = "#F8DE9A";
    ctx.font = fontStr(400, 0.056 * W, fonts.display);
    ctx.fillText(chip.label, cx + chipW / 2, chipY + 0.058 * W);
    ctx.fillStyle = "rgba(251,241,220,0.8)";
    ctx.font = fontStr(500, 0.0195 * W, fonts.mono);
    ctx.fillText(chip.sub.toUpperCase(), cx + chipW / 2, chipY + 0.094 * W);
  });

  // Nhà xuất bản cuối bìa.
  ctx.fillStyle = "#F8DE9A";
  ctx.font = fontStr(400, 0.075 * W, fonts.display);
  ctx.fillText("Viết lên ước mơ", W / 2, 1.01 * W);
  ctx.fillStyle = "rgba(251,241,220,0.8)";
  ctx.font = fontStr(500, 0.021 * W, fonts.mono);
  ctx.fillText("TRUYỆN TRANH 3D · KHÁM PHÁ NGHỀ ĐẦU BẾP", W / 2, 1.06 * W);
  ctx.fillStyle = "rgba(251,241,220,0.55)";
  ctx.font = fontStr(500, 0.019 * W, fonts.mono);
  ctx.fillText("ẤN PHẨM NỘI BỘ PHỤC VỤ HỌC SINH", W / 2, 1.2 * W);
  ctx.restore();
  return canvas;
}
