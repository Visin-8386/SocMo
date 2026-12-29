/**
 * Toán học thuần cho trang demo /demo-cuon (không phụ thuộc DOM) — có test Vitest.
 * Mọi hàm ở đây đều tất định và không đọc trạng thái toàn cục.
 */
export function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  if (v < 0) return 0;
  if (v > 1) return 1;
  return v;
}

/** Một đoạn ánh xạ tuyến tính giữa tiến độ cuộn và khung hình. */
export interface ProgressSegment {
  fromP: number;
  toP: number;
  fromFrame: number;
  toFrame: number;
}

/**
 * Tiến độ p ∈ [0,1] → vị trí khung dạng thực (float) trong [0, frameCount - 1].
 * Không truyền `segments`: ánh xạ tuyến tính p × (frameCount - 1).
 * Có `segments` (đã sắp theo fromP): ánh xạ tuyến tính từng đoạn.
 * Dùng cho hòa khung phân số (fractional blending) khi cuộn chậm;
 * `progressToFrame` bên dưới là bản nguyên làm tròn của hàm này.
 */
export function progressToFrameFloat(
  p: number,
  frameCount: number,
  segments?: readonly ProgressSegment[],
): number {
  if (frameCount <= 1) return 0;
  const x = clamp01(p);
  const maxFrame = frameCount - 1;
  const clampFrame = (f: number) => Math.max(0, Math.min(maxFrame, f));
  if (!segments || segments.length === 0) return clampFrame(x * maxFrame);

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

export function progressToFrame(
  p: number,
  frameCount: number,
  segments?: readonly ProgressSegment[],
): number {
  return Math.round(progressToFrameFloat(p, frameCount, segments));
}

export interface SpringState {
  cur: number;
  vel: number;
}

/**
 * Một bước lò xo tới hạn (critically damped) bám theo đích đang di chuyển:
 *  gia tốc = ω²·(target − cur) + 2ω·(ffGain·targetVel − vel).
 * Khác damping mũ bậc nhất (vọt–rê–dừng theo từng nấc bánh xe), lò xo cho vận tốc
 * liên tục: tăng tốc dần, giữ vận tốc theo đích, hãm dần — không overshoot khi
 * xuất phát từ trạng thái nghỉ. `targetVel` (feedforward) giúp bám đích đang trượt
 * với trễ ~0 ở tốc độ không đổi. Tích phân semi-implicit, chia nhỏ bước ≤ 8ms.
 *
 * `ffGain` < 1 đánh đổi một trễ hằng định nhỏ (~35ms) khi đang cuộn để triệt overshoot
 * khi dừng: với ffGain=1, cur luôn ở phía trước đích một nhịp và khi tay dừng, đà thừa
 * vọt quá đích ~4–12 khung rồi quay lại (giật khi dừng); ffGain≈0,65 cho cur tiếp cận
 * đích từ phía sau nên dừng êm mà trễ tăng thêm không đáng kể.
 */
export function springStep(
  state: SpringState,
  target: number,
  targetVel: number,
  dt: number,
  omega: number,
  ffGain = 1,
): SpringState {
  if (!(dt > 0) || !(omega > 0)) return state;
  const total = Math.min(dt, 0.05);
  const steps = Math.max(1, Math.min(16, Math.ceil(total / 0.008)));
  const h = total / steps;
  let { cur, vel } = state;
  for (let i = 0; i < steps; i += 1) {
    const acc = omega * omega * (target - cur) + 2 * omega * (ffGain * targetVel - vel);
    vel += acc * h;
    cur += vel * h;
  }
  return { cur, vel };
}

export interface TargetVelEstimate {
  vel: number;
  /** Đích đang dừng lại hoặc đảo chiều so với vận tốc trước đó. */
  releasing: boolean;
}

/**
 * Ước lượng vận tốc đích từ vận tốc tức thời (đạo hàm tiến độ cuộn) bằng EMA bất đối xứng:
 * bắt chậm (τ=90ms) khi tăng tốc để không vọt theo từng nấc bánh xe, nhưng nhả nhanh
 * (τ=30ms) khi đích dừng/đảo chiều để lò xo hãm kịp — EMA đối xứng gây overshoot
 * ~12 khung khi dừng đột ngột và ~21 khung khi đảo chiều ở vận tốc 0,5 p/s.
 */
export function estimateTargetVel(prevVel: number, instVel: number, dt: number): TargetVelEstimate {
  if (!(dt > 0)) return { vel: prevVel, releasing: false };
  const clamped = Math.max(-2.5, Math.min(2.5, instVel));
  const releasing =
    (clamped === 0 && prevVel !== 0) || clamped * prevVel < 0 || Math.abs(clamped) < Math.abs(prevVel) * 0.8;
  const tau = releasing ? 0.03 : 0.09;
  const a = 1 - Math.exp(-dt / tau);
  return { vel: prevVel + (clamped - prevVel) * a, releasing };
}

export interface BeatSpan {
  index: number;
  id: string;
  fromP: number;
  toP: number;
}

/**
 * Cảnh đang chứa tiến độ p (nửa khoảng [fromP, toP)). Trả về null ở dải seam,
 * dải seam, vùng thẻ kết hoặc trước cảnh đầu.
 */
export function beatAt(p: number, spans: readonly BeatSpan[]): BeatSpan | null {
  for (const span of spans) {
    if (p >= span.fromP && p < span.toP) return span;
  }
  return null;
}

/** Hàm cửa sổ tuyến tính dùng cho gợi ý cuộn: 1 trước fadeFromP, 0 sau fadeToP. */
export function windowFadeOut(p: number, fadeFromP: number, fadeToP: number): number {
  if (fadeToP <= fadeFromP) return p < fadeToP ? 1 : 0;
  return 1 - clamp01((p - fadeFromP) / (fadeToP - fadeFromP));
}

/** Độ mờ gợi ý cuộn: giữ 1 tới holdUntilP rồi tắt dần tới 0 tại goneByP. */
export function hintOpacity(p: number, holdUntilP: number, goneByP: number): number {
  if (p < holdUntilP) return 1;
  return windowFadeOut(p, holdUntilP, goneByP);
}

/** Tỉ lệ lấp đầy của một đốt trên ray tiến độ (0..1). */
export function railFill(p: number, fromP: number, toP: number): number {
  if (toP <= fromP) return p >= toP ? 1 : 0;
  return clamp01((p - fromP) / (toP - fromP));
}
