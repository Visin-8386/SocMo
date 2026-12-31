import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  beatAt,
  clamp01,
  estimateTargetVel,
  hintOpacity,
  progressToFrame,
  progressToFrameFloat,
  railFill,
  springStep,
  windowFadeOut,
  type BeatSpan,
} from "./cinemaMath";
import {
  CINEMA_BEATS,
  CINEMA_DELIVERY,
  CINEMA_END,
  CINEMA_HINT,
  CINEMA_SEAM,
  CINEMA_SEGMENTS,
  CINEMA_SOURCE,
  CINEMA_TIERS,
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

describe("progressToFrame (tuyến tính)", () => {
  it("ánh xạ hai đầu và giữa đúng", () => {
    expect(FRAME_COUNT).toBe(431);
    expect(LAST_FRAME).toBe(430);
    expect(progressToFrame(0, FRAME_COUNT)).toBe(0);
    expect(progressToFrame(1, FRAME_COUNT)).toBe(LAST_FRAME);
    expect(progressToFrame(0.5, FRAME_COUNT)).toBe(215);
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

});

describe("ánh xạ theo đoạn CINEMA_SEGMENTS (thời lượng đọc tách khỏi số khung)", () => {
  it("mỗi cảnh có runway dương; độ dốc khung/p lệch tối đa ~2 lần; các đoạn phủ kín [0,1] không chồng lấn", () => {
    for (const b of CINEMA_BEATS) {
      expect(b.toP).toBeGreaterThan(b.fromP);
    }
    const slopes = CINEMA_SEGMENTS.map((s) => (s.toFrame - s.fromFrame) / (s.toP - s.fromP));
    expect(Math.max(...slopes) / Math.min(...slopes)).toBeLessThanOrEqual(2.2);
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

  it("các mốc chính: giữ khung 0, biên cảnh, seam, phần cuối", () => {
    // Khung runtime = khung thật (216 khung, 24 fps) — chỉ số asset chẵn / 2.
    expect(progressToFrame(0, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(0);
    expect(progressToFrame(0.04, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(8);
    expect(progressToFrame(CINEMA_BEATS[0].fromP, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(0);
    expect(progressToFrame(CINEMA_BEATS[1].fromP, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(30);
    expect(progressToFrame(CINEMA_BEATS[2].fromP, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(104);
    expect(progressToFrame(CINEMA_BEATS[5].fromP, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(192);
    expect(progressToFrame((CINEMA_BEATS[4].fromP + CINEMA_BEATS[4].toP) / 2, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(174);
    expect(progressToFrame(CINEMA_END.fromP, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(204);
    expect(progressToFrame(1, FRAME_COUNT, CINEMA_SEGMENTS)).toBe(215);
  });

  it("đơn điệu không giảm và không nhảy quá 1 khung mỗi bước nhỏ", () => {
    let prev = progressToFrame(0, CINEMA_DELIVERY.frameCount, CINEMA_SEGMENTS);
    for (let i = 1; i <= 2000; i += 1) {
      const cur = progressToFrame(i / 2000, CINEMA_DELIVERY.frameCount, CINEMA_SEGMENTS);
      expect(cur).toBeGreaterThanOrEqual(prev);
      expect(cur - prev).toBeLessThanOrEqual(1);
      prev = cur;
    }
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

  it("trả null trong dải seam giữa cảnh 05 và 06; cảnh 01 bắt đầu ngay tại p = 0", () => {
    expect(beatAt(0, spans)?.id).toBe("01");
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

  it("các cảnh không chồng lấn; chỉ hở đúng dải seam; cảnh 06 khép vào thẻ kết", () => {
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
    expect(CINEMA_BEATS[0].fromP).toBe(0);
  });
});

describe("windowFadeOut / hintOpacity / railFill", () => {
  it("title card mờ dần đúng cửa sổ", () => {
    expect(windowFadeOut(0, 0.02, 0.1)).toBe(1);
    expect(windowFadeOut(0.02, 0.02, 0.1)).toBe(1);
    expect(windowFadeOut(0.1, 0.02, 0.1)).toBe(0);
    expect(windowFadeOut(0.06, 0.02, 0.1)).toBeCloseTo(0.5, 6);
    expect(windowFadeOut(0.2, 0.02, 0.1)).toBe(0);
  });

  it("gợi ý cuộn giữ một nhịp đầu rồi tắt dần trong cảnh 01", () => {
    expect(hintOpacity(0, CINEMA_HINT.holdUntilP, CINEMA_HINT.goneByP)).toBe(1);
    expect(hintOpacity(CINEMA_HINT.holdUntilP, CINEMA_HINT.holdUntilP, CINEMA_HINT.goneByP)).toBe(1);
    expect(hintOpacity(CINEMA_HINT.goneByP, CINEMA_HINT.holdUntilP, CINEMA_HINT.goneByP)).toBe(0);
    expect(hintOpacity(0.03, CINEMA_HINT.holdUntilP, CINEMA_HINT.goneByP)).toBe(1);
    expect(hintOpacity(0.7, CINEMA_HINT.holdUntilP, CINEMA_HINT.goneByP)).toBe(0);
    expect(CINEMA_HINT.holdUntilP).toBeLessThan(CINEMA_HINT.goneByP);
    expect(CINEMA_HINT.goneByP).toBeLessThanOrEqual(CINEMA_BEATS[0].toP);
  });

  it("railFill kẹp 0..1 và đúng hai đầu", () => {
    expect(railFill(0.5, 0.2, 0.6)).toBeCloseTo(0.75, 10);
    expect(railFill(0.1, 0.2, 0.6)).toBe(0);
    expect(railFill(0.9, 0.2, 0.6)).toBe(1);
    expect(railFill(0.3, 0.5, 0.5)).toBe(0);
    expect(CINEMA_BEATS[5].toP).toBeLessThanOrEqual(CINEMA_END.fromP);
    for (const b of CINEMA_BEATS) {
      expect(railFill(b.fromP, b.fromP, b.toP)).toBe(0);
      expect(railFill(b.toP, b.fromP, b.toP)).toBe(1);
    }
  });
});

describe("progressToFrameFloat", () => {
  it("trả vị trí khung thực, làm tròn khớp progressToFrame", () => {
    expect(progressToFrameFloat(0.5, FRAME_COUNT)).toBe(215);
    const mid = (CINEMA_BEATS[0].fromP + CINEMA_BEATS[0].toP) / 2;
    expect(progressToFrameFloat(mid, FRAME_COUNT, CINEMA_SEGMENTS)).toBeCloseTo(15, 10);
    for (const p of [0, 0.13, 0.37, 0.62, 0.88, 1]) {
      expect(Math.round(progressToFrameFloat(p, FRAME_COUNT, CINEMA_SEGMENTS))).toBe(
        progressToFrame(p, FRAME_COUNT, CINEMA_SEGMENTS),
      );
    }
  });
});

describe("springStep (lò xo tới hạn bám đích)", () => {
  const omega = CINEMA_TUNING.springOmega;

  it("hội tụ về đích mà không vượt quá (overshoot) khi xuất phát từ nghỉ", () => {
    let s = { cur: 0, vel: 0 };
    for (let i = 0; i < 400; i += 1) s = springStep(s, 1, 0, 1 / 60, omega);
    expect(s.cur).toBeGreaterThan(0.999);
    expect(s.cur).toBeLessThanOrEqual(1);
  });

  it("bước đầu tiên tăng tốc dần (khác vọt của damping mũ): đi <10% trong nhịp đầu", () => {
    const s = springStep({ cur: 0, vel: 0 }, 1, 0, 1 / 60, omega);
    expect(s.cur).toBeGreaterThan(0);
    expect(s.cur).toBeLessThan(0.1);
    expect(s.vel).toBeGreaterThan(0);
  });

  it("feedforward: bám đích đang trượt với trễ nhỏ khi đã vào nhịp", () => {
    let s = { cur: 0.5, vel: 0 };
    const v = 0.5;
    let target = 0.5;
    for (let i = 0; i < 180; i += 1) {
      target = 0.5 + v * ((i + 1) / 60);
      s = springStep(s, target, v, 1 / 60, omega);
    }
    expect(Math.abs(target - s.cur)).toBeLessThan(0.01);
    expect(Math.abs(s.vel - v)).toBeLessThan(0.01);
  });

  it("dt = 0 hoặc âm thì không đổi", () => {
    const st = { cur: 0.3, vel: 0.1 };
    expect(springStep(st, 1, 0, 0, omega)).toEqual(st);
    expect(springStep(st, 1, 0, -1, omega)).toEqual(st);
  });

  it("giảm về đích khi target < cur", () => {
    let s = { cur: 1, vel: 0 };
    for (let i = 0; i < 400; i += 1) s = springStep(s, 0, 0, 1 / 60, omega);
    expect(s.cur).toBeLessThan(0.001);
    expect(s.cur).toBeGreaterThanOrEqual(0);
  });

  it("estimateTargetVel: nhả nhanh khi dừng/đảo chiều, bắt chậm khi tăng tốc", () => {
    const dt = 1 / 60;
    // Tăng tốc: sau ~0,5s vận tốc ước lượng mới tiến gần đích nhưng không vọt quá.
    let v = 0;
    for (let i = 0; i < 30; i += 1) v = estimateTargetVel(v, 0.5, dt).vel;
    expect(v).toBeGreaterThan(0.35);
    expect(v).toBeLessThanOrEqual(0.5);
    // Dừng đột ngột: nhả nhanh — sau 6 nhịp còn <25% vận tốc cũ.
    let stopped = v;
    for (let i = 0; i < 6; i += 1) stopped = estimateTargetVel(stopped, 0, dt).vel;
    expect(stopped).toBeLessThan(v * 0.25);
    // Đánh dấu releasing khi dừng và khi đảo dấu.
    expect(estimateTargetVel(0.5, 0, dt).releasing).toBe(true);
    expect(estimateTargetVel(0.5, -0.5, dt).releasing).toBe(true);
    expect(estimateTargetVel(0.1, 0.5, dt).releasing).toBe(false);
  });

  it("closed-loop (estimator + spring + boost khi nhả): dừng/đảo chiều overshoot bị chặn", () => {
    const dt = 1 / 60;
    const run = (mode: "stop" | "reverse") => {
      let s = { cur: 0, vel: 0 };
      let tvel = 0;
      let prev = 0;
      let pos = 0;
      let maxOver = -Infinity;
      const seq: number[] = [];
      for (let i = 0; i < 120; i += 1) {
        pos += 0.5 * dt;
        seq.push(pos);
      }
      if (mode === "stop") {
        for (let i = 0; i < 300; i += 1) seq.push(pos);
      } else {
        for (let i = 0; i < 90; i += 1) {
          pos -= 0.5 * dt;
          seq.push(pos);
        }
        for (let i = 0; i < 210; i += 1) seq.push(pos);
      }
      seq.forEach((tgt, i) => {
        const inst = Math.max(-2.5, Math.min(2.5, (tgt - prev) / dt));
        prev = tgt;
        const est = estimateTargetVel(tvel, inst, dt);
        tvel = est.vel;
        const om = est.releasing ? omega * 1.7 : omega;
        s = springStep(s, tgt, tvel, dt, om, CINEMA_TUNING.feedforwardGain);
        if (inst === 0 && Math.abs(tvel) < 0.35 && s.vel * (tgt - s.cur) < 0) {
          s = { cur: tgt, vel: 0 };
        }
        if ((mode === "stop" && i >= 120) || (mode === "reverse" && i >= 120 && i < 210)) {
          maxOver = Math.max(maxOver, (s.cur - tgt) * 430);
        }
      });
      return maxOver;
    };
    expect(run("stop")).toBeLessThan(1);
    expect(run("reverse")).toBeLessThan(16);
  });
});

describe("dữ liệu cảnh khớp nguồn", () => {
  it("mọi mốc khung nằm trong [0, frameCount] và tăng dần", () => {
    let prev = 0;
    for (const b of CINEMA_BEATS) {
      expect(b.fromFrame).toBeGreaterThanOrEqual(prev);
      expect(b.toFrame).toBeGreaterThan(b.fromFrame);
      expect(b.toFrame).toBeLessThanOrEqual(CINEMA_DELIVERY.frameCount);
      prev = b.toFrame;
    }
    expect(prev).toBe(CINEMA_END.fromFrame);
  });

  it("chỉ tải khung thật chẵn: 216 khung runtime phủ đúng 431 asset (bước 2)", () => {
    expect(CINEMA_DELIVERY.assetStep).toBe(2);
    expect(CINEMA_DELIVERY.frameCount * CINEMA_DELIVERY.assetStep).toBe(CINEMA_SOURCE.frameCount + 1);
    expect(progressToFrame(1, CINEMA_DELIVERY.frameCount, CINEMA_SEGMENTS)).toBe(CINEMA_DELIVERY.frameCount - 1);
  });

  it("frameDivisor từng tier: sm chỉ tải 108 khung thật (bước 4), vẫn phủ hết trục logic 216 khung", () => {
    expect(CINEMA_TIERS.hd.frameDivisor).toBe(1);
    expect(CINEMA_TIERS.md.frameDivisor).toBe(1);
    expect(CINEMA_TIERS.sm.frameDivisor).toBe(2);
    for (const tier of ["hd", "md", "sm"] as const) {
      const divisor = CINEMA_TIERS[tier].frameDivisor;
      const loaded = Math.ceil(CINEMA_DELIVERY.frameCount / divisor);
      expect(loaded, tier).toBe(divisor === 2 ? 108 : 216);
      for (const logical of [0, 1, 107, 214, 215]) {
        const compact = Math.min(loaded - 1, Math.floor(logical / divisor));
        const asset = compact * CINEMA_DELIVERY.assetStep * divisor;
        expect(asset, `${tier}@${logical}`).toBeGreaterThanOrEqual(0);
        expect(asset).toBeLessThanOrEqual(CINEMA_SOURCE.frameCount - 1);
        expect(asset % 2).toBe(0);
      }
    }
  });
});

describe("manifest.json khớp hằng số TS (chống trôi cấu hình)", () => {
  it("frameCount/fps/tier/still trong manifest bằng đúng hằng số runtime", () => {
    const manifest = JSON.parse(
      readFileSync(new URL("../../../../public/media/cuon/manifest.json", import.meta.url), "utf8"),
    ) as {
      source: { frameCount: number; fps: number; width: number; height: number; storedFrameStride: number; storedFramesPerTier: number };
      tiers: Record<string, { width: number; height: number; bytes: number; frames: number; stride: number }>;
      stills: Array<{ file: string }>;
    };
    expect(manifest.source.frameCount).toBe(CINEMA_SOURCE.frameCount);
    expect(manifest.source.fps).toBe(CINEMA_SOURCE.fps);
    expect(manifest.source.width).toBe(CINEMA_SOURCE.width);
    expect(manifest.source.height).toBe(CINEMA_SOURCE.height);
    expect(manifest.source.storedFrameStride).toBe(CINEMA_DELIVERY.assetStep);
    expect(manifest.source.storedFramesPerTier).toBe(CINEMA_DELIVERY.frameCount);
    for (const tier of ["hd", "md", "sm"] as const) {
      expect(manifest.tiers[tier].width, tier).toBe(CINEMA_TIERS[tier].width);
      expect(manifest.tiers[tier].height, tier).toBe(CINEMA_TIERS[tier].height);
      expect(manifest.tiers[tier].bytes, tier).toBe(CINEMA_TIERS[tier].bytes);
      expect(manifest.tiers[tier].frames, tier).toBe(CINEMA_DELIVERY.frameCount);
      expect(manifest.tiers[tier].stride, tier).toBe(CINEMA_DELIVERY.assetStep);
    }
    expect(manifest.stills.map((s) => s.file)).toEqual(CINEMA_BEATS.map((b) => b.still));
  });
});
