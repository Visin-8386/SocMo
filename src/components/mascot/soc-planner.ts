/**
 * Bộ lập kế hoạch chỗ đứng cho Sóc Mơ đồng hành — thuần, không DOM, không React.
 * Toạ độ đầu vào là toạ độ viewport (đã trừ scrollY khi lập kế hoạch).
 * rects: [l, t, r, b, weight]; weight 3 = bấm được (nút/link/ô nhập/iframe),
 * 2 = h1–h3, 1 = chữ khác, 0.5 = ảnh/svg/canvas >= 48px.
 */

/** Ngưỡng độ dời ròng (đơn vị màn hình) để đổi bên zigzag — dễ chỉnh ở một chỗ. */
export const ZIG = 0.35;

export interface PlannerConfig {
  header: number;
  margin: number;
  stepX: number;
  stepY: number;
  sizes: number[];
  settleMs: number;
  zig: number;
  zigSameDir: boolean;
  cooldownMs: number;
  textOk: number;
  textBad: number;
  band: number;
  longScroll: number;
  longGapMs: number;
}

export const CFG: PlannerConfig = {
  header: 72,
  margin: 8,
  stepX: 32,
  stepY: 24,
  sizes: [140, 116, 96],
  settleMs: 140,
  zig: ZIG,
  zigSameDir: true,
  cooldownMs: 350,
  textOk: 0.01,
  textBad: 0.08,
  band: 0.34,
  longScroll: 1.2,
  longGapMs: 900,
};

export type Rect = readonly [number, number, number, number, number];
export type Side = "L" | "R";

export interface Viewport {
  w: number;
  h: number;
}

export interface Spot {
  x: number;
  y: number;
  s: number;
  k?: number;
  hit?: number;
  text?: number;
  side?: Side;
  faded?: boolean;
  why?: "zig" | "dodge" | "zig-fallback" | "wide" | "park";
}

export interface CurrentSpot {
  x: number;
  y: number;
  s: number;
  hidden?: boolean;
}

/** Hình học đã lọc theo viewport, tách nút/chữ và đệm sẵn khe thở để quét lưới nhanh (<2ms). */
interface Prepared {
  /** [l, t, r, b] */
  hit: number[][];
  /** [l-8, t-6, r+8, b+6, weight] */
  text: number[][];
}

function prepare(rects: readonly Rect[], view: Viewport): Prepared {
  const hit: number[][] = [];
  const text: number[][] = [];
  for (const r of rects) {
    if (r[3] <= 0 || r[1] >= view.h || r[2] <= 0 || r[0] >= view.w) continue;
    // Chừa 4px dự phòng cho nút/liên kết đang animation hoặc đổi kích thước nhẹ.
    if (r[4] === 3) hit.push([r[0] - 4, r[1] - 4, r[2] + 4, r[3] + 4]);
    else text.push([r[0] - 8, r[1] - 6, r[2] + 8, r[3] + 6, r[4]]);
  }
  // Sắp xếp theo top để tìm nhanh đoạn chữ/nút nằm trong dải y của ứng viên.
  hit.sort((a, b) => a[1] - b[1]);
  text.sort((a, b) => a[1] - b[1]);
  return { hit, text };
}

/** Chỉ số đầu tiên có top >= limit (mảng đã sort theo top). */
function lowerBound(rows: number[][], limit: number): number {
  let lo = 0;
  let hi = rows.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (rows[mid][1] < limit) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function measurePrepared(
  x: number,
  y: number,
  s: number,
  prep: Prepared,
  bestK = Infinity,
  iHit = lowerBound(prep.hit, y + s),
  iText = lowerBound(prep.text, y + s),
) {
  const x1 = x + s;
  const y1 = y + s;
  const bx0 = x + s * 0.04;
  const bx1 = x + s * 0.96;
  const by0 = y + s * 0.04;
  const hitLimit = 0.02 * s * s;
  let hit = 0;
  const hitRows = prep.hit;
  for (let i = iHit; i > 0; i--) {
    const r = hitRows[i - 1];
    if (r[3] <= y) continue;
    const w = Math.min(x1, r[2]) - Math.max(x, r[0]);
    if (w <= 0) continue;
    const h = Math.min(y1, r[3]) - Math.max(y, r[1]);
    if (h > 0) {
      hit += w * h;
      if (hit > hitLimit) return { hit: 1, text: 0 }; // loại ngay chỗ đè nút
    }
  }
  let text = 0;
  const textRows = prep.text;
  const textLimit = (bestK * s * s * 0.7) / 100;
  for (let i = iText; i > 0; i--) {
    const r = textRows[i - 1];
    if (r[3] <= by0) continue;
    const w = Math.min(bx1, r[2]) - Math.max(bx0, r[0]);
    if (w <= 0) continue;
    const h = Math.min(y1, r[3]) - Math.max(by0, r[1]);
    if (h > 0) {
      text += w * h * r[4];
      // cost >= text * 100: vượt điểm tốt nhất hiện tại thì bỏ ứng viên ngay.
      if (text > textLimit) return { hit: 0, text: Infinity };
    }
  }
  return { hit: hit / (s * s), text: text / (s * s * 0.7) };
}

export function measure(x: number, y: number, s: number, rects: readonly Rect[]) {
  return measurePrepared(x, y, s, prepare(rects, { w: Infinity, h: Infinity }));
}

export const sideOf = (p: { x: number; s: number }, vw: number): Side =>
  p.x + p.s / 2 < vw / 2 ? "L" : "R";

function cost(
  c: { x: number; y: number; s: number },
  m: { hit: number; text: number },
  view: Viewport,
  cur: CurrentSpot | null,
  sizes: number[],
  textOk: number,
): number {
  const cx = c.x + c.s / 2;
  const cy = c.y + c.s / 2;
  const edge = Math.min(cx, view.w - cx) - c.s / 2; // càng sát mép càng gọn mắt
  return (
    m.text * 100 +
    (m.text > textOk ? 60 : 0) +
    m.hit * 4000 + // chỗ sạch chữ luôn được ưu tiên
    Math.max(0, sizes.indexOf(c.s)) * 7 +
    (Math.abs(cy - view.h * 0.66) / view.h) * 14 + // quanh tầm mắt, hơi thấp
    (edge / view.w) * 30 +
    (cur ? (Math.abs(c.y - cur.y) / view.h) * 3 : 0)
  );
}

function bestSpotPrepared(
  side: Side,
  view: Viewport,
  prep: Prepared,
  cur: CurrentSpot | null,
  cfg: PlannerConfig,
): Spot | null {
  let best: Spot | null = null;
  for (const s of cfg.sizes) {
    const reach = Math.max(0, view.w * cfg.band - s);
    for (let y = cfg.header; y <= view.h - s - cfg.margin; y += cfg.stepY) {
      // Giới hạn dải y tính một lần cho mọi x cùng hàng.
      const iHit = lowerBound(prep.hit, y + s);
      const iText = lowerBound(prep.text, y + s);
      for (let dx = 0; dx <= reach; dx += cfg.stepX) {
        const x = side === "L" ? cfg.margin + dx : view.w - cfg.margin - s - dx - 16; // 16: chừa thanh cuộn
        if (x < 0 || x + s > view.w) continue;
        const m = measurePrepared(x, y, s, prep, best?.k ?? Infinity, iHit, iText);
        if (m.hit > 0.02) continue; // không bao giờ đè nút
        const k = cost({ x, y, s }, m, view, cur, cfg.sizes, cfg.textOk);
        if (!best || k < (best.k ?? Infinity)) best = { x, y, s, k, ...m, side };
      }
    }
  }
  return best;
}

export function bestSpot(
  side: Side,
  view: Viewport,
  rects: readonly Rect[],
  cur: CurrentSpot | null,
  cfg: PlannerConfig = CFG,
): Spot | null {
  return bestSpotPrepared(side, view, prepare(rects, view), cur, cfg);
}

/** Quyết định khi cuộn đã lắng. Trả null = đứng yên. */
export function decide({
  view,
  rects,
  cur,
  moved,
  cfg = CFG,
}: {
  view: Viewport;
  rects: readonly Rect[];
  cur: CurrentSpot;
  moved: number;
  cfg?: PlannerConfig;
}): Spot | null {
  const prep = prepare(rects, view);
  const now = cur.hidden ? { hit: 1, text: 1 } : measurePrepared(cur.x, cur.y, cur.s, prep);
  const bad = now.hit > 0.02 || now.text > cfg.textBad;
  const zig = Math.abs(moved) >= cfg.zig * view.h;
  if (!zig && !bad) return null;

  const mySide = sideOf(cur, view.w);
  const other: Side = mySide === "L" ? "R" : "L";
  const first = bestSpotPrepared(zig ? other : mySide, view, prep, zig ? null : cur, cfg);
  if (first && (first.text ?? 0) <= cfg.textOk) return { ...first, why: zig ? "zig" : "dodge" };
  const second = bestSpotPrepared(zig ? mySide : other, view, prep, cur, cfg);
  const pick = [first, second].filter(Boolean).sort((a, b) => (a!.k ?? Infinity) - (b!.k ?? Infinity))[0];

  if (!pick) {
    // Hai dải bên kín: nới ra nửa màn với cỡ nhỏ hơn.
    const wideCfg = { ...cfg, band: 0.5, sizes: [96, 80] };
    const wide = ["L", "R"]
      .map((sd) => bestSpotPrepared(sd as Side, view, prep, cur, wideCfg))
      .filter(Boolean)
      .sort((a, b) => (a!.k ?? Infinity) - (b!.k ?? Infinity))[0];
    if (wide) return { ...wide, faded: wide.text! > cfg.textBad, why: "wide" };
  }
  if (!pick) {
    return {
      x: view.w - 88 - 24,
      y: view.h - 88 - 8,
      s: 88,
      faded: true,
      why: "park",
    };
  }
  if (!bad && pick.text! > now.text + 0.02) return null; // chỗ mới tệ hơn: ở yên
  // Né chỉ khi thực sự cải thiện rõ rệt; tránh nhảy liên tục giữa các chỗ đều hơi che chữ.
  if (!zig && now.hit <= 0.02 && pick.text! >= now.text - 0.04) return null;
  return { ...pick, faded: pick.text! > cfg.textBad, why: zig ? "zig-fallback" : "dodge" };
}

/** Thời lượng một cung nhảy duy nhất: 400–650ms. */
export const hopMs = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
  Math.round(Math.min(650, Math.max(400, 380 + Math.hypot(a.x - b.x, a.y - b.y) / 4.5)));
