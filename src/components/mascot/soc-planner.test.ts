import { describe, expect, it } from "vitest";
import { CFG, ZIG, bestSpot, decide, hopMs, measure, sideOf, type Rect } from "./soc-planner";

const view = { w: 1366, h: 768 };
const empty: Rect[] = [];

function makeRects(layout: {
  buttons?: [number, number, number, number][];
  headings?: [number, number, number, number][];
  text?: [number, number, number, number][];
}): Rect[] {
  return [
    ...(layout.buttons ?? []).map(([l, t, r, b]): Rect => [l, t, r, b, 3]),
    ...(layout.headings ?? []).map(([l, t, r, b]): Rect => [l, t, r, b, 2]),
    ...(layout.text ?? []).map(([l, t, r, b]): Rect => [l, t, r, b, 1]),
  ];
}

describe("soc-planner — hằng số và đo độ phủ", () => {
  it("ZIG là hằng số dễ chỉnh và khớp CFG", () => {
    expect(ZIG).toBe(0.35);
    expect(CFG.zig).toBe(ZIG);
    expect(CFG.cooldownMs).toBe(350);
    expect(CFG.settleMs).toBe(140);
  });

  it("measure phân biệt nút (weight 3) và chữ, có chừa khe thở quanh chữ", () => {
    const rects = makeRects({ buttons: [[200, 200, 300, 240]], text: [[500, 200, 600, 240]] });
    const overButton = measure(250, 210, 140, rects);
    expect(overButton.hit).toBeGreaterThan(0);
    expect(overButton.text).toBe(0);
    const overText = measure(520, 210, 140, rects);
    expect(overText.hit).toBe(0);
    expect(overText.text).toBeGreaterThan(0);
    // Cách chữ 2px vẫn nằm trong khe thở (8px ngang, 6px dọc) → vẫn tính che
    expect(measure(600 + 2, 210, 140, rects).text).toBeGreaterThan(0);
  });

  it("sideOf xác định bên dựa trên tâm sóc", () => {
    expect(sideOf({ x: 40, s: 140 }, 1366)).toBe("L");
    expect(sideOf({ x: 1200, s: 140 }, 1366)).toBe("R");
  });
});

describe("soc-planner — chọn chỗ", () => {
  it("không bao giờ chọn chỗ đè nút", () => {
    const rects = makeRects({ buttons: [[0, 72, 400, 700]] });
    const spots = (["L", "R"] as const).map((sd) => bestSpot(sd, view, rects, null));
    for (const spot of spots) {
      if (spot) expect(measure(spot.x, spot.y, spot.s, rects).hit).toBeLessThanOrEqual(0.02);
    }
  });

  it("ưu tiên dải sạch chữ và cỡ lớn", () => {
    const leftDirty = makeRects({ text: [[8, 72, 460, 700]] });
    const rightDirty = makeRects({ text: [[900, 72, 1350, 700]] });
    expect(bestSpot("L", view, leftDirty, null)!.text!).toBeGreaterThan(bestSpot("R", view, leftDirty, null)!.text!);
    expect(bestSpot("R", view, rightDirty, null)!.text!).toBeGreaterThan(bestSpot("L", view, rightDirty, null)!.text!);
    expect(bestSpot("R", view, empty, null)!.s).toBe(140);
  });
});

describe("soc-planner — quyết định khi cuộn lắng", () => {
  const cur = { x: 1100, y: 400, s: 140 };

  it("dưới ngưỡng zig và chỗ hiện tại sạch thì đứng yên", () => {
    expect(decide({ view, rects: empty, cur, moved: 0.2 * view.h })).toBeNull();
    expect(decide({ view, rects: empty, cur, moved: -0.34 * view.h })).toBeNull();
  });

  it("độ dời ròng từ ngưỡng 0,35 màn trở lên thì nhảy sang bên kia", () => {
    const down = decide({ view, rects: empty, cur, moved: 0.35 * view.h });
    const up = decide({ view, rects: empty, cur, moved: -0.6 * view.h });
    expect(down?.why).toBe("zig");
    expect(down?.side).toBe("L");
    expect(up?.why).toBe("zig");
    expect(up?.side).toBe("L");
    // Lắc lên xuống triệt tiêu nhau
    expect(decide({ view, rects: empty, cur, moved: 0 })).toBeNull();
  });

  it("bên kia có nút chặn hết thì chọn chỗ tốt nhất bên này, không che nút", () => {
    const rects = makeRects({ buttons: [[0, 72, 465, 760], [466, 72, 960, 760]] });
    const spot = decide({ view, rects, cur, moved: 0.5 * view.h });
    expect(spot).not.toBeNull();
    expect(sideOf(spot!, view.w)).toBe("R");
    expect(measure(spot!.x, spot!.y, spot!.s, rects).hit).toBeLessThanOrEqual(0.02);
  });

  it("chỗ đang đứng bắt đầu che nút/chữ thì né dù độ dời nhỏ", () => {
    const rects = makeRects({ buttons: [[1100, 400, 1240, 540]] });
    const spot = decide({ view, rects, cur, moved: 0.05 * view.h });
    expect(spot).not.toBeNull();
    expect(spot?.why).toBe("dodge");
    expect(measure(spot!.x, spot!.y, spot!.s, rects).hit).toBeLessThanOrEqual(0.02);
  });

  it("hai dải kín thì nới ra nửa màn; vẫn kín thì đậu góc dưới phải và mờ", () => {
    const dense = Array.from({ length: 15 }, (_, i): Rect => [40 + i * 90, 72, 100 + i * 90, 750, 3]);
    const spot = decide({ view, rects: dense, cur, moved: 0.6 * view.h });
    expect(spot).not.toBeNull();
    expect(spot?.faded).toBe(true);
    expect(spot!.y + spot!.s).toBeLessThanOrEqual(view.h);
    expect(spot?.s).toBeLessThanOrEqual(140);
  });

  it("không né liên tục khi chỗ mới không cải thiện rõ rệt", () => {
    // Cả hai dải đều có chữ dày như nhau, chỗ hiện tại không đè nút.
    const rects = makeRects({ text: [[0, 72, 1366, 760]] });
    expect(decide({ view, rects, cur, moved: 0.1 * view.h })).toBeNull();
  });

  it("cur.hidden luôn buộc chọn chỗ mới", () => {
    expect(decide({ view, rects: empty, cur: { ...cur, hidden: true }, moved: 0 })).not.toBeNull();
  });
});

describe("soc-planner — thời lượng nhảy & hiệu năng", () => {
  it("hopMs luôn nằm trong 400–650ms", () => {
    expect(hopMs({ x: 0, y: 0 }, { x: 0, y: 0 })).toBe(400);
    expect(hopMs({ x: 0, y: 0 }, { x: 1366, y: 768 })).toBe(650);
  });

  it("lập kế hoạch trên hình học dày (<2ms trung vị)", () => {
    const rects: Rect[] = [];
    for (let i = 0; i < 180; i++) {
      const x = (i * 61) % 1300;
      const y = 80 + (i * 37) % 640;
      rects.push([x, y, x + 40 + (i % 90), y + 14 + (i % 20), i % 7 === 0 ? 3 : 1]);
    }
    // Làm nóng JIT rồi đo trung vị nhiều lượt để tránh nhiễu của GC.
    for (let i = 0; i < 5; i++) {
      decide({ view, rects, cur: { x: 1100, y: 400, s: 140 }, moved: 0.4 * view.h });
    }
    const times: number[] = [];
    for (let i = 0; i < 15; i++) {
      const t0 = performance.now();
      decide({ view, rects, cur: { x: 1100, y: 400, s: 140 }, moved: 0.4 * view.h });
      times.push(performance.now() - t0);
    }
    times.sort((a, b) => a - b);
    expect(times[Math.floor(times.length / 2)]).toBeLessThan(2);
  });
});
