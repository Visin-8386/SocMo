/**
 * Hình học & vẽ bong bóng thoại kiểu truyện tranh (thuần, đo bằng px canvas).
 * Tách khỏi DOM/Three để unit test kiểm tra tràn vùng an toàn bằng bộ đo xấp xỉ.
 */

export type TextMeasure = (text: string, font: string) => number;

export interface BubbleLayoutInput {
  name?: string;
  text: string;
  /** Chiều rộng tối đa của bong bóng (px). */
  maxWidth: number;
  fontSize: number;
  nameFontSize: number;
  lineHeight: number;
  padX: number;
  padY: number;
  minWidth?: number;
  fontFamily?: string;
  textWeight?: number;
  nameWeight?: number;
}

export interface BubbleLayout {
  /** Chiều rộng thực của bong bóng (px), đã co theo dòng dài nhất. */
  width: number;
  height: number;
  lines: string[];
  name: string | null;
  nameFont: string;
  textFont: string;
  nameHeight: number;
  nameGap: number;
  lineHeight: number;
  padX: number;
  padY: number;
}

export interface BubbleBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SafeArea {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export function fontString(weight: number, sizePx: number, family: string): string {
  return `${weight} ${sizePx}px ${family}`;
}

function pxFromFont(font: string): number {
  const m = /(\d+(?:\.\d+)?)px/.exec(font);
  return m ? parseFloat(m[1]) : 16;
}

/** Bộ đo xấp xỉ (không cần canvas) — thiên về rộng hơn thực tế để test an toàn. */
export const approxMeasure: TextMeasure = (text, font) => {
  const size = pxFromFont(font);
  let units = 0;
  for (const ch of text) {
    if (ch === " ") units += 0.3;
    else if ("ilI.,;:'!|".includes(ch)) units += 0.29;
    else if ("mwMW@%&".includes(ch)) units += 0.86;
    else if (ch >= "A" && ch <= "Z") units += 0.68;
    else if (ch >= "0" && ch <= "9") units += 0.58;
    else units += 0.55;
  }
  return units * size * 1.02;
};

/** Ngắt dòng theo từ; từ quá dài bị cắt theo ký tự để không tràn hộp. */
export function wrapText(text: string, font: string, maxWidth: number, measure: TextMeasure): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  const pushLine = () => {
    if (current) lines.push(current);
    current = "";
  };
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measure(candidate, font) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) pushLine();
    if (measure(word, font) <= maxWidth) {
      current = word;
      continue;
    }
    let part = "";
    for (const ch of word) {
      if (part && measure(part + ch, font) > maxWidth) {
        lines.push(part);
        part = ch;
      } else {
        part += ch;
      }
    }
    current = part;
  }
  pushLine();
  return lines.length ? lines : [""];
}

/**
 * Tính kích thước bong bóng: rộng theo dòng dài nhất (trong khoảng min..maxWidth),
 * cao theo số dòng + tên người nói.
 */
export function layoutBubble(input: BubbleLayoutInput, measure: TextMeasure): BubbleLayout {
  const family = input.fontFamily ?? "sans-serif";
  const textFont = fontString(input.textWeight ?? 600, input.fontSize, family);
  const nameFont = fontString(input.nameWeight ?? 800, input.nameFontSize, family);
  const padX = input.padX;
  const padY = input.padY;
  const name = input.name?.trim() ? input.name.trim() : null;
  const innerMax = Math.max(40, input.maxWidth - padX * 2);
  const lines = wrapText(input.text, textFont, innerMax, measure);
  let widest = 0;
  for (const line of lines) widest = Math.max(widest, measure(line, textFont));
  if (name) widest = Math.max(widest, measure(name, nameFont));
  const minWidth = input.minWidth ?? Math.min(input.maxWidth, 120);
  const width = Math.max(minWidth, Math.min(input.maxWidth, Math.ceil(widest + padX * 2)));
  const nameHeight = name ? input.nameFontSize * 1.12 : 0;
  const nameGap = name ? input.nameFontSize * 0.22 : 0;
  const height = Math.ceil(padY * 2 + nameHeight + nameGap + lines.length * input.lineHeight);
  return {
    width,
    height,
    lines,
    name,
    nameFont,
    textFont,
    nameHeight,
    nameGap,
    lineHeight: input.lineHeight,
    padX,
    padY,
  };
}

/** Kẹp hộp bong bóng vào vùng an toàn của trang (px). */
export function placeBubbleBox(
  layout: Pick<BubbleLayout, "width" | "height">,
  anchorX: number,
  anchorY: number,
  margin: number | SafeArea,
  pageW: number,
  pageH: number,
): BubbleBox {
  const safe: SafeArea =
    typeof margin === "number"
      ? { left: margin, right: margin, top: margin, bottom: margin }
      : margin;
  const w = Math.min(layout.width, pageW - safe.left - safe.right);
  const h = layout.height;
  const x = Math.max(safe.left, Math.min(pageW - safe.right - w, anchorX));
  const y = Math.max(safe.top, Math.min(pageH - safe.bottom - h, anchorY));
  return { x, y, w, h };
}

export function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export interface DrawBubbleOptions {
  layout: BubbleLayout;
  box: BubbleBox;
  /** Điểm đầu đuôi (px, toạ độ trang); null = bong bóng nối tiếp không có đuôi. */
  tailTip: { x: number; y: number } | null;
  /** Vị trí gốc đuôi trên cạnh bong bóng (0..1 theo chiều rộng), mặc định 0.5. */
  tailAt?: number;
  /** Bề rộng chân đuôi (px). */
  tailWidth: number;
  ink?: string;
  fill?: string;
  accent?: string;
  strokeWidth?: number;
}

/**
 * Vẽ bong bóng + đuôi cong + tên người nói + lời thoại.
 * Đuôi tự bám cạnh trên nếu điểm chỉ nằm trên bong bóng, ngược lại bám cạnh dưới.
 */
export function drawSpeechBubble(ctx: CanvasRenderingContext2D, opts: DrawBubbleOptions): void {
  const { layout, box, tailTip } = opts;
  const ink = opts.ink ?? "#1C1917";
  const fill = opts.fill ?? "#FFFDF8";
  const accent = opts.accent ?? "#B93C0B";
  const lw = opts.strokeWidth ?? Math.max(2, box.w * 0.008);
  const r = Math.min(box.w, box.h) * 0.22;
  const half = Math.min(opts.tailWidth / 2, box.w * 0.18);

  const at = Math.max(0.12, Math.min(0.88, opts.tailAt ?? 0.5));
  let traceTail: (() => void) | null = null;
  if (tailTip) {
    const attachTop = tailTip.y < box.y + box.h / 2;
    const edgeY = attachTop ? box.y + lw * 0.4 : box.y + box.h - lw * 0.4;
    let bx = box.x + box.w * at;
    // Không để chân đuôi trượt ra ngoài góc bo.
    const cornerSafe = Math.max(r + half * 0.4, half + 2);
    bx = Math.max(box.x + cornerSafe, Math.min(box.x + box.w - cornerSafe, bx));
    const baseL = { x: bx - half, y: edgeY };
    const baseR = { x: bx + half, y: edgeY };
    const tip = { ...tailTip };
    if (attachTop && tip.y > edgeY - 2) tip.y = edgeY - 2;
    if (!attachTop && tip.y < edgeY + 2) tip.y = edgeY + 2;
    const c1 = { x: baseL.x + (tip.x - baseL.x) * 0.35, y: edgeY + (tip.y - edgeY) * 0.78 };
    const c2 = { x: baseR.x + (tip.x - baseR.x) * 0.35, y: edgeY + (tip.y - edgeY) * 0.78 };
    traceTail = () => {
      ctx.beginPath();
      ctx.moveTo(baseL.x, baseL.y);
      ctx.quadraticCurveTo(c1.x, c1.y, tip.x, tip.y);
      ctx.quadraticCurveTo(c2.x, c2.y, baseR.x, baseR.y);
      ctx.closePath();
    };
  }

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // 1) Đuôi: nền + viền.
  if (traceTail) {
    traceTail();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.stroke();
  }

  // 2) Thân bong bóng.
  roundRectPath(ctx, box.x, box.y, box.w, box.h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw;
  ctx.stroke();

  // 3) Xoá đoạn viền thân nằm trong lòng đuôi để đuôi liền mạch.
  if (traceTail) {
    traceTail();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  // 4) Chữ.
  const left = box.x + layout.padX;
  const centerX = box.x + box.w / 2;
  let cursorY = box.y + layout.padY;
  if (layout.name) {
    ctx.font = layout.nameFont;
    ctx.fillStyle = accent;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    // Tên canh giữa theo chiều ngang bong bóng để cân với lời thoại.
    const nameW = ctx.measureText(layout.name).width;
    ctx.fillText(layout.name, Math.max(left, centerX - nameW / 2), cursorY + layout.nameHeight * 0.86);
    cursorY += layout.nameHeight + layout.nameGap;
  }
  ctx.font = layout.textFont;
  ctx.fillStyle = ink;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const baseline = cursorY + layout.lineHeight * 0.5 + layout.lineHeight * 0.32;
  layout.lines.forEach((line, i) => {
    ctx.fillText(line, left, baseline + i * layout.lineHeight);
  });
  ctx.restore();
}

/** Vẽ hộp lời kể (caption) kiểu giấy vàng, viền mực, bóng cứng lệch. */
export function drawCaption(
  ctx: CanvasRenderingContext2D,
  opts: {
    text: string;
    x: number;
    y: number;
    w: number;
    fontSize: number;
    lineHeight: number;
    padX: number;
    padY: number;
    fontFamily: string;
    measure: TextMeasure;
    ink?: string;
    fill?: string;
    strokeWidth?: number;
  },
): { x: number; y: number; w: number; h: number } {
  const ink = opts.ink ?? "#1C1917";
  const fill = opts.fill ?? "#FFF3D6";
  const font = fontString(600, opts.fontSize, opts.fontFamily);
  const lines = wrapText(opts.text, font, opts.w - opts.padX * 2, opts.measure);
  const h = Math.ceil(opts.padY * 2 + lines.length * opts.lineHeight);
  const lw = opts.strokeWidth ?? Math.max(2, opts.fontSize * 0.075);
  ctx.save();
  // Bóng cứng lệch nhẹ.
  roundRectPath(ctx, opts.x + lw * 0.9, opts.y + lw * 0.9, opts.w, h, lw * 1.4);
  ctx.fillStyle = "rgba(28,25,23,0.28)";
  ctx.fill();
  roundRectPath(ctx, opts.x, opts.y, opts.w, h, lw * 1.4);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.font = font;
  ctx.fillStyle = ink;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  lines.forEach((line, i) => {
    ctx.fillText(line, opts.x + opts.padX, opts.y + opts.padY + opts.lineHeight * 0.5 + opts.lineHeight * 0.32 + i * opts.lineHeight);
  });
  ctx.restore();
  return { x: opts.x, y: opts.y, w: opts.w, h };
}
