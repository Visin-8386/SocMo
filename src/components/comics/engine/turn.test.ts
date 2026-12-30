import { describe, expect, it } from "vitest";
import {
  CURL_MAX,
  FLICK_VELOCITY,
  SPRING_COVER,
  SPRING_PAPER,
  TURN_COMMIT,
  autoTurnProgress,
  clamp01,
  curlAmplitude,
  isSpringSettled,
  pointOnCurve,
  sampleSheetCurve,
  shouldCommitRelease,
  simulateSpring,
  stepSpring,
} from "./turn";

describe("sampleSheetCurve", () => {
  it("nằm phẳng đúng hai phía ở trạng thái nghỉ p=0 và p=1", () => {
    const right = sampleSheetCurve(0, { steps: 20 });
    expect(right).toHaveLength(21);
    expect(right[0]).toEqual({ x: 0, y: 0 });
    expect(right[20].x).toBeCloseTo(1, 6);
    expect(right[20].y).toBeCloseTo(0, 6);
    for (const pt of right) expect(pt.y).toBe(0);

    const left = sampleSheetCurve(1, { steps: 20 });
    expect(left[0]).toEqual({ x: 0, y: 0 });
    expect(left[20].x).toBeCloseTo(-1, 6);
    expect(left[20].y).toBeCloseTo(0, 6);
    for (const pt of left) expect(pt.y).toBeCloseTo(0, 6);
  });

  it("cong thật ở giữa lượt lật chứ không phải tấm phẳng xoay", () => {
    const mid = sampleSheetCurve(0.5, { steps: 40, velocity: 0 });
    const minGap = Math.min(...mid.map((p) => Math.hypot(p.x, p.y)));
    expect(minGap).toBeLessThan(0.95);
    const maxY = Math.max(...mid.map((p) => Math.abs(p.y)));
    expect(maxY).toBeGreaterThan(0.04);
  });

  it("đổi hình dáng cong theo direction và tăng cong khi vuốt nhanh", () => {
    const fwd = sampleSheetCurve(0.45, { direction: 1, velocity: 0, steps: 30 });
    const back = sampleSheetCurve(0.45, { direction: -1, velocity: 0, steps: 30 });
    // Hai chiều cong cho hai biên dạng khác nhau (đầu cong lệch về hai phía).
    let maxDiff = 0;
    for (let i = 0; i < fwd.length; i++) {
      maxDiff = Math.max(maxDiff, Math.abs(fwd[i].y - back[i].y) + Math.abs(fwd[i].x - back[i].x));
    }
    expect(maxDiff).toBeGreaterThan(0.08);
    const fwdY = fwd.reduce((s, p) => s + p.y, 0);
    expect(fwdY).not.toBeCloseTo(0, 2);

    const slow = sampleSheetCurve(0.4, { velocity: 0, steps: 30 });
    const fast = sampleSheetCurve(0.4, { velocity: 1.2, steps: 30 });
    // Vuốt nhanh làm tờ giấy cong lệch hẳn so với lúc buông chậm.
    const diff = Math.max(...slow.map((p, i) => Math.abs(p.y - fast[i].y) + Math.abs(p.x - fast[i].x)));
    expect(diff).toBeGreaterThan(0.02);
  });

  it("đầu mút trái luôn nằm bên trái ở p>0.5 và bên phải ở p<0.5", () => {
    expect(sampleSheetCurve(0.25).at(-1)!.x).toBeGreaterThan(0);
    expect(sampleSheetCurve(0.75).at(-1)!.x).toBeLessThan(0);
  });

  it("pointOnCurve nội suy đúng hai đầu", () => {
    const pts = sampleSheetCurve(0.5, { steps: 10 });
    expect(pointOnCurve(pts, 0)).toEqual(pts[0]);
    expect(pointOnCurve(pts, 1)).toEqual(pts[pts.length - 1]);
    expect(pointOnCurve(pts, 0.5)).toEqual(pts[5]);
    const quart = pointOnCurve(pts, 0.45);
    expect(quart.x).toBeCloseTo((pts[4].x + pts[5].x) / 2, 8);
    expect(quart.y).toBeCloseTo((pts[4].y + pts[5].y) / 2, 8);
  });
});

describe("curlAmplitude / clamp01", () => {
  it("bằng 0 ở hai đầu, cực đại ở giữa và không vượt CURL_MAX", () => {
    expect(curlAmplitude(0)).toBeCloseTo(0, 6);
    expect(curlAmplitude(1)).toBeCloseTo(0, 6);
    expect(curlAmplitude(0.5)).toBeGreaterThan(0.4);
    expect(curlAmplitude(0.5, 100)).toBeLessThanOrEqual(CURL_MAX + 1e-9);
    expect(clamp01(-2)).toBe(0);
    expect(clamp01(3)).toBe(1);
  });
});

describe("shouldCommitRelease", () => {
  it("ngưỡng tiến độ và vuốt nhanh", () => {
    expect(shouldCommitRelease(TURN_COMMIT - 0.01, 0)).toBe(false);
    expect(shouldCommitRelease(TURN_COMMIT + 0.01, 0)).toBe(true);
    expect(shouldCommitRelease(0.05, FLICK_VELOCITY + 0.1)).toBe(true);
    expect(shouldCommitRelease(0.95, -FLICK_VELOCITY - 0.1)).toBe(false);
    // Vuốt ngược đủ nhanh thắng cả khi đã qua ngưỡng.
    expect(shouldCommitRelease(0.7, -1)).toBe(false);
  });
});

describe("spring", () => {
  it("hội tụ về đích và không nổ số", () => {
    let s = { value: 0, velocity: 0, target: 1 };
    for (let i = 0; i < 600; i++) s = stepSpring(s, 1 / 120, SPRING_PAPER);
    expect(isSpringSettled(s, 0.002)).toBe(true);
    expect(Math.abs(s.value - 1)).toBeLessThan(0.002);
  });

  it("thời lượng lật tờ giấy ~0.62–0.70s, bìa hơi chậm hơn", () => {
    const paper = simulateSpring(0, 1, 0, SPRING_PAPER);
    expect(paper.durationMs).toBeGreaterThanOrEqual(560);
    expect(paper.durationMs).toBeLessThanOrEqual(760);
    const back = simulateSpring(1, 0, 0, SPRING_PAPER);
    expect(Math.abs(back.durationMs - paper.durationMs)).toBeLessThanOrEqual(12);
    const cover = simulateSpring(0, 1, 0, SPRING_COVER);
    expect(cover.durationMs).toBeGreaterThanOrEqual(540);
    expect(cover.durationMs).toBeLessThanOrEqual(820);
    expect(cover.overshoot).toBeLessThan(0.08);
  });

  it("giữ nguyên mục tiêu khi đã ở đích", () => {
    let s = { value: 1, velocity: 0, target: 1 };
    for (let i = 0; i < 30; i++) s = stepSpring(s, 1 / 240, SPRING_COVER);
    expect(s.value).toBe(1);
  });
});

describe("autoTurnProgress", () => {
  it("tăng đơn điệu 0→1 và chậm dần ở cuối", () => {
    expect(autoTurnProgress(0, 660)).toBe(0);
    expect(autoTurnProgress(660, 660)).toBe(1);
    expect(autoTurnProgress(2000, 660)).toBe(1);
    let prev = -1;
    for (let ms = 0; ms <= 660; ms += 60) {
      const v = autoTurnProgress(ms, 660);
      expect(v).toBeGreaterThanOrEqual(prev);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
      prev = v;
    }
    // Nửa đầu đã đi hơn nửa đường (easeOutCubic).
    expect(autoTurnProgress(330, 660)).toBeGreaterThan(0.8);
  });
});
