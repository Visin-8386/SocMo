import { describe, expect, it } from "vitest";
import {
  beatAt,
  beatMotion,
  clamp01,
  damp,
  endCardOpacity,
  frameToProgress,
  hintOpacity,
  progressToFrame,
  railFill,
  seamOpacity,
  windowFadeOut,
  type BeatSpan,
} from "./cinemaMath";
import {
  CINEMA_BEATS,
  CINEMA_END,
  CINEMA_HINT,
  CINEMA_INTRO,
  CINEMA_SEAM,
  CINEMA_SEGMENTS,
  CINEMA_SOURCE,
  CINEMA_TUNING,
} from "@/data/demo-cuon";

const FRAME_COUNT = CINEMA_SOURCE.frameCount;
const LAST_FRAME = FRAME_COUNT - 1;

const spans: BeatSpan[] = CINEMA_BEATS.map((b, index) => ({
  index,
  id: b.id,
  fromP: b.fromP,
  toP: b.toP,
}));

describe("progressToFrame / frameToProgress (tuyến tính)", () => {
  it("ánh xạ hai đầu và giữa đúng", () => {
    expect(FRAME_COUNT).toBe(216);
    expect(LAST_FRAME).toBe(215);
    expect(progressToFrame(0, FRAME_COUNT)).toBe(0);
    expect(progressToFrame(1, FRAME_COUNT)).toBe(LAST_FRAME);
    expect(progressToFrame(0.5, FRAME_COUNT)).toBe(108);
  });

  it("kẹp giá trị ngoài [0,1] và chịu được NaN", () => {
    expect(progressToFrame(-3, FRAME_COUNT)).toBe(0);
    expect(progressToFrame(9, FRAME_COUNT)).toBe(LAST_FRAME);
    expect(progressToFrame(Number.NaN, FRAME_COUNT)).toBe(0);
    expect(clamp01(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it("tăng tiến độ đều không nhảy quá 1 khung mỗi bước nhỏ", () => {
    let prev = progressToFrame(0, FRAME_COUNT);
    for (let i = 1; i <= 1000; i += 1) {
      const cur = progressToFrame(i / 1000, FRAME_COUNT);
      expect(cur - prev).toBeLessThanOrEqual(1);
      expect(cur).toBeGreaterThanOrEqual(prev);
      prev = cur;
    }
  });

  it("frameToProgress là nghịch đảo của progressToFrame trên lưới khung", () => {
    for (const f of [0, 1, 30, 104, 136, 162, 186, 192, 204, LAST_FRAME]) {
      expect(progressToFrame(frameToProgress(f, FRAME_COUNT), FRAME_COUNT)).toBe(f);
    }
    expect(frameToProgress(0, FRAME_COUNT)).toBe(0);
    expect(frameToProgress(LAST_FRAME, LAST_FRAME)).toBe(1);
  });
});

describe("ánh xạ theo đoạn CINEMA_SEGMENTS (thời lượng đọc tách khỏi số khung)", () => {
  it("mọi cảnh có ít nhất 12% runway; tổng các đoạn phủ kín [0,1] không chồng lấn", () => {
    for (const b of CINEMA_BEATS) {
      expect(b.toP - b.fromP).toBeGreaterThanOrEqual(0.12 - 1e-9);
      expect(b.toP).toBeGreaterThan(b.fromP);
    }
    expect(CINEMA_SEGMENTS[0].fromP).toBe(0);
    expect(CINEMA_SEGMENTS[CINEMA_SEGMENTS.length - 1].toP).toBe(1);
    for (let i = 1; i < CINEMA_SEGMENTS.length; i += 1) {
      expect(CINEMA_SEGMENTS[i].fromP).toBeCloseTo(CINEMA_SEGMENTS[i - 1].toP, 10);
    }
    for (let i = 1; i < CINEMA_SEGMENTS.length; i += 1) {
      expect(CINEMA_SEGMENTS[i].fromP).toBeGreaterThan(CINEMA_SEGMENTS[i - 1].fromP);
      expect(CINEMA_SEGMENTS[i].toFrame).toBeGreaterThanOrEqual(CINEMA_SEGMENTS[i - 1].toFrame);
    }
  });

  it("các mốc chính: title card giữ khung 0, biên cảnh, seam, thẻ kết", () => {
    expect(progressToFrame(0, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(0);
    expect(progressToFrame(0.04, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(0);
    expect(progressToFrame(CINEMA_BEATS[0].fromP, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(0);
    expect(progressToFrame(CINEMA_BEATS[1].fromP, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(30);
    expect(progressToFrame(CINEMA_BEATS[2].fromP, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(104);
    expect(progressToFrame(CINEMA_BEATS[5].fromP, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(192);
    expect(progressToFrame((CINEMA_BEATS[4].fromP + CINEMA_BEATS[4].toP) / 2, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(174);
    expect(progressToFrame(CINEMA_END.fromP, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(204);
    expect(progressToFrame(1, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(215);
  });

  it("đơn điệu không giảm và không nhảy quá 1 khung mỗi bước nhỏ", () => {
    let prev = progressToFrame(0, FRAME_COUNT, CINEMA_SEGMENTS);
    for (let i = 1; i <= 2000; i += 1) {
      const cur = progressToFrame(i / 2000, FRAME_COUNT, CINEMA_SEGMENTS);
      expect(cur).toBeGreaterThanOrEqual(prev);
      expect(cur - prev).toBeLessThanOrEqual(1);
      prev = cur;
    }
  });

  it("frameToProgress là nghịch đảo của progressToFrame với mọi khung có chuyển động", () => {
    for (let f = 0; f <= LAST_FRAME; f += 1) {
      expect(progressToFrame(frameToProgress(f, FRAME_COUNT, CINEMA_SEGMENTS), FRAME_COUNT, CINEMA_SEGMENTS)).toBe(f);
    }
    expect(frameToProgress(0, FRAME_COUNT, CINEMA_SEGMENTS)).toBeCloseTo(CINEMA_BEATS[0].fromP, 10);
    expect(frameToProgress(LAST_FRAME, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(1);
  });
});

describe("beatAt", () => {
  it("biên dưới thuộc cảnh mới, biên trên (toP) thuộc cảnh sau hoặc khoảng trống", () => {
    const b1 = CINEMA_BEATS[0];
    const b2 = CINEMA_BEATS[1];
    expect(beatAt(b1.fromP, spans)?.id).toBe("01");
    expect(beatAt(b1.toP - 1e-9, spans)?.id).toBe("01");
    expect(beatAt(b1.toP, spans)?.id).toBe("02");
    expect(beatAt(b2.fromP, spans)?.id).toBe("02");
  });

  it("trả null trong title card và dải seam giữa cảnh 05 và 06", () => {
    expect(beatAt(0, spans)).toBeNull();
    expect(beatAt(CINEMA_BEATS[0].fromP - 1e-6, spans)).toBeNull();
    const mid = (CINEMA_SEAM.fromP + CINEMA_SEAM.toP) / 2;
    expect(beatAt(mid, spans)).toBeNull();
    expect(beatAt(CINEMA_BEATS[4].toP + 0.001, spans)).toBeNull();
    expect(beatAt(CINEMA_BEATS[5].fromP - 0.0005, spans)).toBeNull();
  });

  it("trả null ở vùng thẻ kết và tại p = 1", () => {
    expect(beatAt(CINEMA_END.fromP, spans)).toBeNull();
    expect(beatAt(0.99, spans)).toBeNull();
    expect(beatAt(1, spans)).toBeNull();
  });

  it("các cảnh không chồng lấn; chỉ hở đúng title card và dải seam; cảnh 06 khép vào thẻ kết", () => {
    for (let i = 1; i < CINEMA_BEATS.length; i += 1) {
      const prev = CINEMA_BEATS[i - 1];
      const cur = CINEMA_BEATS[i];
      expect(cur.fromP).toBeGreaterThanOrEqual(prev.toP);
    }
    const gaps = CINEMA_BEATS.slice(1).map((b, i) => [CINEMA_BEATS[i].toP, b.fromP]);
    const realGaps = gaps.filter(([a, b]) => b - a > 1e-9);
    expect(realGaps).toHaveLength(1);
    expect(realGaps[0][0]).toBeCloseTo(CINEMA_BEATS[4].toP, 10);
    expect(realGaps[0][1]).toBeCloseTo(CINEMA_BEATS[5].fromP, 10);
    expect(CINEMA_BEATS[5].toP).toBeCloseTo(CINEMA_END.fromP, 10);
    expect(CINEMA_BEATS[0].fromP).toBeCloseTo(CINEMA_INTRO.fadeToP, 10);
  });
});

describe("beatMotion", () => {
  const base = { enter: CINEMA_TUNING.enter, exit: CINEMA_TUNING.exit };

  it("cảnh giữa: bắt đầu ở 0, lên 1, giữ 1, ra về 0", () => {
    const start = beatMotion(0, base);
    expect(start.opacity).toBeCloseTo(0, 6);
    expect(start.y).toBeCloseTo(22, 6);
    expect(beatMotion(CINEMA_TUNING.enter, base)).toEqual({ opacity: 1, y: 0 });
    expect(beatMotion(0.5, base)).toEqual({ opacity: 1, y: 0 });
    expect(beatMotion(CINEMA_TUNING.exit, base)).toEqual({ opacity: 1, y: 0 });
    const end = beatMotion(1, base);
    expect(end.opacity).toBeCloseTo(0, 6);
    expect(end.y).toBeCloseTo(-14, 6);
  });

  it("isFirst/isLast bỏ pha vào/ra tương ứng", () => {
    expect(beatMotion(0, { ...base, isFirst: true })).toEqual({ opacity: 1, y: 0 });
    expect(beatMotion(1, { ...base, isLast: true })).toEqual({ opacity: 1, y: 0 });
  });

  it("pha vào đơn điệu tăng, pha ra đơn điệu giảm, mọi giá trị trong [0,1]", () => {
    let prev = -1;
    for (let i = 0; i <= 20; i += 1) {
      const m = beatMotion((i / 20) * CINEMA_TUNING.enter, base);
      expect(m.opacity).toBeGreaterThanOrEqual(prev);
      expect(m.opacity).toBeGreaterThanOrEqual(0);
      expect(m.opacity).toBeLessThanOrEqual(1);
      prev = m.opacity;
    }
    prev = 2;
    for (let i = 0; i <= 20; i += 1) {
      const q = CINEMA_TUNING.exit + ((1 - CINEMA_TUNING.exit) * i) / 20;
      const m = beatMotion(q, base);
      expect(m.opacity).toBeLessThanOrEqual(prev + 1e-12);
      expect(m.opacity).toBeGreaterThanOrEqual(0);
      prev = m.opacity;
    }
  });

  it("kẹp q ngoài [0,1]", () => {
    expect(beatMotion(-1, base).opacity).toBe(0);
    expect(beatMotion(5, base).opacity).toBe(0);
  });
});

describe("seamOpacity", () => {
  it("bằng 0 ngoài khoảng và tại biên, đạt đỉnh ở giữa, đối xứng", () => {
    expect(seamOpacity(0, CINEMA_SEAM)).toBe(0);
    expect(seamOpacity(CINEMA_SEAM.fromP, CINEMA_SEAM)).toBe(0);
    expect(seamOpacity(CINEMA_SEAM.toP, CINEMA_SEAM)).toBe(0);
    expect(seamOpacity(0.99, CINEMA_SEAM)).toBe(0);
    const mid = (CINEMA_SEAM.fromP + CINEMA_SEAM.toP) / 2;
    expect(seamOpacity(mid, CINEMA_SEAM)).toBeCloseTo(CINEMA_SEAM.peakOpacity, 6);
    expect(CINEMA_SEAM.peakOpacity).toBe(1);
    const d = 0.004;
    expect(seamOpacity(mid - d, CINEMA_SEAM)).toBeCloseTo(seamOpacity(mid + d, CINEMA_SEAM), 10);
    for (let i = 0; i <= 100; i += 1) {
      const v = seamOpacity(CINEMA_SEAM.fromP + ((CINEMA_SEAM.toP - CINEMA_SEAM.fromP) * i) / 100, CINEMA_SEAM);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(CINEMA_SEAM.peakOpacity + 1e-12);
    }
  });
});

describe("windowFadeOut / hintOpacity / endCardOpacity / railFill", () => {
  it("title card mờ dần đúng cửa sổ", () => {
    expect(windowFadeOut(0, CINEMA_INTRO.fadeFromP, CINEMA_INTRO.fadeToP)).toBe(1);
    expect(windowFadeOut(CINEMA_INTRO.fadeFromP, CINEMA_INTRO.fadeFromP, CINEMA_INTRO.fadeToP)).toBe(1);
    expect(windowFadeOut(CINEMA_INTRO.fadeToP, CINEMA_INTRO.fadeFromP, CINEMA_INTRO.fadeToP)).toBe(0);
    const mid = (CINEMA_INTRO.fadeFromP + CINEMA_INTRO.fadeToP) / 2;
    expect(windowFadeOut(mid, CINEMA_INTRO.fadeFromP, CINEMA_INTRO.fadeToP)).toBeCloseTo(0.5, 6);
    expect(windowFadeOut(0.2, CINEMA_INTRO.fadeFromP, CINEMA_INTRO.fadeToP)).toBe(0);
  });

  it("gợi ý cuộn giữ hết title card rồi tắt dần hết cảnh 01", () => {
    expect(hintOpacity(0, CINEMA_HINT.holdUntilP, CINEMA_HINT.goneByP)).toBe(1);
    expect(hintOpacity(CINEMA_HINT.holdUntilP, CINEMA_HINT.holdUntilP, CINEMA_HINT.goneByP)).toBe(1);
    expect(hintOpacity(CINEMA_HINT.goneByP, CINEMA_HINT.holdUntilP, CINEMA_HINT.goneByP)).toBe(0);
    expect(hintOpacity(0.03, CINEMA_HINT.holdUntilP, CINEMA_HINT.goneByP)).toBe(1);
    expect(hintOpacity(0.7, CINEMA_HINT.holdUntilP, CINEMA_HINT.goneByP)).toBe(0);
    expect(CINEMA_HINT.holdUntilP).toBeGreaterThan(CINEMA_INTRO.fadeToP);
    expect(CINEMA_HINT.goneByP).toBeLessThanOrEqual(CINEMA_BEATS[0].toP);
  });

  it("thẻ kết mờ dần vào rồi giữ 1, không đè lên cảnh cuối", () => {
    expect(endCardOpacity(0.8, CINEMA_END.fromP)).toBe(0);
    expect(endCardOpacity(CINEMA_END.fromP, CINEMA_END.fromP)).toBe(0);
    expect(endCardOpacity(1, CINEMA_END.fromP)).toBe(1);
    const a = endCardOpacity(CINEMA_END.fromP + 0.02, CINEMA_END.fromP);
    const b = endCardOpacity(CINEMA_END.fromP + 0.05, CINEMA_END.fromP);
    expect(b).toBeGreaterThan(a);
    expect(CINEMA_BEATS[5].toP).toBeLessThanOrEqual(CINEMA_END.fromP);
  });

  it("railFill kẹp 0..1 và đúng hai đầu", () => {
    expect(railFill(0.5, 0.2, 0.6)).toBeCloseTo(0.75, 10);
    expect(railFill(0.1, 0.2, 0.6)).toBe(0);
    expect(railFill(0.9, 0.2, 0.6)).toBe(1);
    expect(railFill(0.3, 0.5, 0.5)).toBe(0);
    for (const b of CINEMA_BEATS) {
      expect(railFill(b.fromP, b.fromP, b.toP)).toBe(0);
      expect(railFill(b.toP, b.fromP, b.toP)).toBe(1);
    }
  });
});

describe("damp", () => {
  it("hội tụ về đích", () => {
    let cur = 0;
    for (let i = 0; i < 400; i += 1) cur = damp(cur, 1, 1 / 60, CINEMA_TUNING.tau);
    expect(cur).toBeGreaterThan(0.999);
    expect(cur).toBeLessThanOrEqual(1);
  });

  it("độc lập bước thời gian: 3 bước 1/60s ≈ 1 bước 0.05s; bước lớn bị kẹp 0.05s", () => {
    let small = 0;
    for (let i = 0; i < 3; i += 1) small = damp(small, 1, 0.05 / 3, 0.085);
    const single = damp(0, 1, 0.05, 0.085);
    expect(small).toBeCloseTo(single, 10);
    let big = 0;
    for (let i = 0; i < 6; i += 1) big = damp(big, 1, 1 / 60, 0.085);
    expect(big).toBeGreaterThan(single);
  });

  it("dt = 0 hoặc âm thì không đổi; dt lớn bị kẹp 0.05", () => {
    expect(damp(0.3, 1, 0, 0.085)).toBe(0.3);
    expect(damp(0.3, 1, -1, 0.085)).toBe(0.3);
    expect(damp(0.3, 1, 10, 0.085)).toBeCloseTo(damp(0.3, 1, 0.05, 0.085), 12);
  });

  it("giảm về đích khi target < cur", () => {
    let cur = 1;
    for (let i = 0; i < 400; i += 1) cur = damp(cur, 0, 1 / 60, 0.085);
    expect(cur).toBeLessThan(0.001);
    expect(cur).toBeGreaterThanOrEqual(0);
  });
});

describe("dữ liệu cảnh khớp nguồn", () => {
  it("mọi mốc khung nằm trong [0, frameCount] và tăng dần", () => {
    let prev = 0;
    for (const b of CINEMA_BEATS) {
      expect(b.fromFrame).toBeGreaterThanOrEqual(prev);
      expect(b.toFrame).toBeGreaterThan(b.fromFrame);
      expect(b.toFrame).toBeLessThanOrEqual(CINEMA_SOURCE.frameCount);
      prev = b.toFrame;
    }
    expect(prev).toBe(CINEMA_END.fromFrame);
  });
});
