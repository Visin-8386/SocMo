/**
 * Toán học thuần cho trang demo /demo-cuon (không phụ thuộc DOM) — có test Vitest.
 * Mọi hàm ở đây đều tất định và không đọc trạng thái toàn cục.
 */
import type { CinemaSeam } from "./types";

export function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  if (v < 0) return 0;
  if (v > 1) return 1;
  return v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Một đoạn ánh xạ tuyến tính giữa tiến độ cuộn và khung hình. */
export interface ProgressSegment {
  fromP: number;
  toP: number;
  fromFrame: number;
  toFrame: number;
}

/**
 * Tiến độ p ∈ [0,1] → chỉ số khung nguyên trong [0, frameCount - 1].
 * Không truyền `segments`: ánh xạ tuyến tính p × (frameCount - 1).
 * Có `segments` (đã sắp theo fromP): ánh xạ tuyến tính từng đoạn — mỗi cảnh có
 * thời lượng đọc riêng trên runway thay vì ăn theo số khung của clip.
 */
export function progressToFrame(
  p: number,
  frameCount: number,
  segments?: readonly ProgressSegment[],
): number {
  if (frameCount <= 1) return 0;
  const x = clamp01(p);
  const maxFrame = frameCount - 1;
  if (!segments || segments.length === 0) return Math.round(x * maxFrame);

  const clampFrame = (f: number) => Math.max(0, Math.min(maxFrame, Math.round(f)));
  for (const s of segments) {
    if (x >= s.fromP && x < s.toP) {
      const span = s.toP - s.fromP;
      const t = span > 0 ? (x - s.fromP) / span : 1;
      return clampFrame(s.fromFrame + (s.toFrame - s.fromFrame) * t);
    }
  }
  // p nằm ngoài mọi đoạn (p = 1 hoặc lỗ hổng): lấy đoạn gần nhất về phía trước
  let prev = segments[0];
  for (const s of segments) {
    if (s.fromP <= x) prev = s;
  }
  return clampFrame(prev.toFrame);
}

/** Chỉ số khung → tiến độ p ∈ [0,1] (nghịch đảo của progressToFrame). */
export function frameToProgress(
  frame: number,
  frameCount: number,
  segments?: readonly ProgressSegment[],
): number {
  if (frameCount <= 1) return 0;
  const f = Math.max(0, Math.min(frameCount - 1, frame));
  if (!segments || segments.length === 0) return clamp01(f / (frameCount - 1));

  // Bỏ các đoạn giữ nguyên một khung (title card) khi tìm nghịch đảo
  const moving = segments.filter((s) => s.toFrame > s.fromFrame);
  for (let i = 0; i < moving.length; i += 1) {
    const s = moving[i];
    const isLast = i === moving.length - 1;
    if (f >= s.fromFrame && (f < s.toFrame || (isLast && f === s.toFrame))) {
      const t = (f - s.fromFrame) / (s.toFrame - s.fromFrame);
      return clamp01(s.fromP + t * (s.toP - s.fromP));
    }
  }
  return 0;
}

/** Damping độc lập tần số quét: cur tiến về target với hằng số thời gian tau (giây). */
export function damp(cur: number, target: number, dt: number, tau: number): number {
  if (!(dt > 0) || !(tau > 0)) return cur;
  const step = Math.min(dt, 0.05);
  const alpha = 1 - Math.exp(-step / tau);
  return cur + (target - cur) * alpha;
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInCubic(t: number): number {
  const x = clamp01(t);
  return x * x * x;
}

export interface BeatSpan {
  index: number;
  id: string;
  fromP: number;
  toP: number;
}

/**
 * Cảnh đang chứa tiến độ p (nửa khoảng [fromP, toP)). Trả về null ở title card,
 * dải seam, vùng thẻ kết hoặc trước cảnh đầu.
 */
export function beatAt(p: number, spans: readonly BeatSpan[]): BeatSpan | null {
  for (const span of spans) {
    if (p >= span.fromP && p < span.toP) return span;
  }
  return null;
}

export interface EnvelopeOptions {
  /** Tỉ lệ đầu cảnh dùng cho pha vào (0..1). */
  enter: number;
  /** Tỉ lệ đầu cảnh bắt đầu pha ra (0..1). */
  exit: number;
  isFirst?: boolean;
  isLast?: boolean;
}

export interface BeatMotion {
  opacity: number;
  /** Độ lệch dọc (px): +22 khi bắt đầu vào, 0 khi giữ, −14 khi ra. */
  y: number;
}

/** q ∈ [0,1] là tiến độ cục bộ trong cảnh. Trả opacity + translateY cho lớp chữ. */
export function beatMotion(q: number, opts: EnvelopeOptions): BeatMotion {
  const x = clamp01(q);
  const enterEnd = Math.max(0.0001, Math.min(0.9999, opts.enter));
  const exitStart = Math.max(0, Math.min(0.9999, opts.exit));
  if (!opts.isFirst && x < enterEnd) {
    const t = easeOutCubic(x / enterEnd);
    return { opacity: t, y: (1 - t) * 22 };
  }
  if (!opts.isLast && x > exitStart) {
    const span = Math.max(0.0001, 1 - exitStart);
    const t = easeInCubic((x - exitStart) / span);
    return { opacity: 1 - t, y: -t * 14 };
  }
  return { opacity: 1, y: 0 };
}

/** Độ mờ lớp phủ tối che cú cắt cứng ở giữa phim. */
export function seamOpacity(p: number, seam: Pick<CinemaSeam, "fromP" | "toP" | "peakOpacity">): number {
  if (p <= seam.fromP || p >= seam.toP) return 0;
  const t = (p - seam.fromP) / (seam.toP - seam.fromP);
  const s = Math.sin(Math.PI * t);
  return seam.peakOpacity * s * s;
}

/** Độ mờ title card: 1 trước fadeFromP, giảm tuyến tính tới 0 tại fadeToP, sau đó 0. */
export function windowFadeOut(p: number, fadeFromP: number, fadeToP: number): number {
  if (fadeToP <= fadeFromP) return p < fadeToP ? 1 : 0;
  return 1 - clamp01((p - fadeFromP) / (fadeToP - fadeFromP));
}

/** Độ mờ gợi ý cuộn: giữ 1 tới holdUntilP rồi tắt dần tới 0 tại goneByP. */
export function hintOpacity(p: number, holdUntilP: number, goneByP: number): number {
  if (p < holdUntilP) return 1;
  return windowFadeOut(p, holdUntilP, goneByP);
}

/** Độ mờ thẻ kết: vào dần trong `enter` đầu vùng của nó, sau đó giữ 1. */
export function endCardOpacity(p: number, fromP: number, enter = 0.35): number {
  if (p <= fromP) return 0;
  const q = (p - fromP) / Math.max(0.0001, 1 - fromP);
  return easeOutCubic(q / enter);
}

/** Tỉ lệ lấp đầy của một đốt trên ray tiến độ (0..1). */
export function railFill(p: number, fromP: number, toP: number): number {
  if (toP <= fromP) return p >= toP ? 1 : 0;
  return clamp01((p - fromP) / (toP - fromP));
}
