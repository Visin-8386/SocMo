/**
 * Toán học lật tờ giấy + máy trạng thái lật (thuần, không phụ thuộc Three.js).
 *
 * Hệ toạ độ tờ giấy: gốc tại gáy (x = 0, y = bề mặt nghỉ), u ∈ [0, 1] chạy từ gáy
 * ra mép rời. Tiến độ p = 0: tờ nằm bên phải; p = 1: tờ nằm bên trái.
 * Góc tiếp tuyến α(u) = p·π + dir·c(p)·(2u − 1), với c(p) = A·sin(πp) ẩn theo vận tốc.
 * Tích phân α theo u cho đường tâm tờ giấy cong hình chữ C — không phải tấm phẳng xoay.
 */

export const TURN_COMMIT = 0.22;
export const FLICK_VELOCITY = 0.6;
export const CURL_BASE = 1.45;
export const CURL_SPEED = 0.5;
export const CURL_MAX = 2.05;

export interface SheetSample {
  x: number;
  y: number;
}

export interface SheetCurveOptions {
  /** +1: lật tới (phải → trái); −1: lật lui (trái → phải). */
  direction?: 1 | -1;
  /** Vận tốc chuẩn hoá (trang/giây), dùng để tăng độ cong khi vuốt nhanh. */
  velocity?: number;
  /** Số đoạn tích phân. */
  steps?: number;
}

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function curlAmplitude(progress: number, velocity = 0): number {
  const p = clamp01(progress);
  const boost = 1 + (CURL_SPEED / CURL_BASE) * Math.min(1, Math.abs(velocity));
  return Math.min(CURL_MAX, CURL_BASE * boost) * Math.sin(Math.PI * p);
}

/**
 * Lấy mẫu đường tâm tờ giấy (đơn vị: bề rộng trang = 1).
 * Trả về `steps + 1` điểm từ gáy (u = 0) tới mép rời (u = 1).
 */
export function sampleSheetCurve(
  progress: number,
  { direction = 1, velocity = 0, steps = 40 }: SheetCurveOptions = {},
): SheetSample[] {
  const p = clamp01(progress);
  const n = Math.max(4, Math.floor(steps));
  const phi = p * Math.PI;
  const c = direction * curlAmplitude(p, velocity);
  const out: SheetSample[] = [{ x: 0, y: 0 }];
  const du = 1 / n;
  let x = 0;
  let y = 0;
  for (let i = 0; i < n; i++) {
    const uMid = (i + 0.5) * du;
    const alpha = phi + c * (2 * uMid - 1);
    x += Math.cos(alpha) * du;
    y += Math.sin(alpha) * du;
    out.push({ x, y });
  }
  // Khử sai số tích phân tại hai đầu mút để trạng thái nghỉ nằm đúng mặt phẳng.
  if (p === 0) return out.map((_, i) => ({ x: i / n, y: 0 }));
  if (p === 1) return out.map((_, i) => ({ x: i === 0 ? 0 : -(i / n), y: 0 }));
  return out;
}

/** Nội suy đường tâm tại u bất kỳ từ mẫu đã tính. */
export function pointOnCurve(samples: SheetSample[], u: number): SheetSample {
  const t = clamp01(u) * (samples.length - 1);
  const i = Math.min(samples.length - 2, Math.floor(t));
  const f = t - i;
  const a = samples[i];
  const b = samples[i + 1];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/** Quyết định có lật hết hay trả về khi thả tay. */
export function shouldCommitRelease(progress: number, velocity = 0): boolean {
  if (velocity <= -FLICK_VELOCITY) return false;
  if (velocity >= FLICK_VELOCITY) return true;
  return progress >= TURN_COMMIT;
}

export interface SpringState {
  value: number;
  velocity: number;
  target: number;
}

export interface SpringOptions {
  stiffness: number;
  damping: number;
  mass?: number;
}

export const SPRING_COVER: SpringOptions = { stiffness: 110, damping: 19, mass: 1 };
export const SPRING_PAPER: SpringOptions = { stiffness: 170, damping: 21, mass: 1 };

/** Một bước tích phân semi-implicit Euler của lò xo giảm chấn. */
export function stepSpring(state: SpringState, dt: number, options: SpringOptions): SpringState {
  const h = Math.min(0.05, Math.max(0.001, dt));
  const mass = options.mass ?? 1;
  const force = -options.stiffness * (state.value - state.target) - options.damping * state.velocity;
  const velocity = state.velocity + (force / mass) * h;
  const value = state.value + velocity * h;
  return { value, velocity, target: state.target };
}

export function isSpringSettled(state: SpringState, epsilon = 0.002): boolean {
  return Math.abs(state.value - state.target) < epsilon && Math.abs(state.velocity) < 0.05;
}

/**
 * Mô phỏng lò xo tới khi ổn định, trả về mốc thời gian (ms) và giá trị cuối.
 * Dùng trong test để kiểm tra thời lượng lật 620–700 ms và bìa ~900 ms.
 */
export function simulateSpring(
  from: number,
  target: number,
  initialVelocity: number,
  options: SpringOptions,
  maxMs = 2000,
): { durationMs: number; overshoot: number } {
  let state: SpringState = { value: from, velocity: initialVelocity, target };
  const dt = 1 / 240;
  let t = 0;
  let overshoot = 0;
  for (let i = 0; i < (maxMs / 1000) * 240; i++) {
    state = stepSpring(state, dt, options);
    t += dt * 1000;
    const past = target > from ? state.value - target : target - state.value;
    if (past > 0) overshoot = Math.max(overshoot, Math.abs(state.value - target));
    if (isSpringSettled(state, 0.0015)) break;
  }
  return { durationMs: Math.round(t), overshoot };
}

/** Chia đều tiến độ 0..1 thành các mốc thời gian cho hiệu ứng lật tự động (không dùng spring). */
export function autoTurnProgress(elapsedMs: number, durationMs: number): number {
  const t = clamp01(elapsedMs / durationMs);
  // easeOutCubic hơi chậm dần ở cuối, không vọt quá 1.
  return 1 - Math.pow(1 - t, 3);
}
