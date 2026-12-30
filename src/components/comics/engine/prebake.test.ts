import { describe, expect, it } from "vitest";
import { SHEET_COUNT, TOTAL_TURNS } from "@/data/comic/hop-mau-bien-mat";
import { restPages, turnPages } from "./book";
import { TIERS } from "./tiers";
import { planPrebake } from "./prebake";

function plan(restTurned: number, residentPages: number, cached: string[] = [], activeLeaf: number | null = null) {
  return planPrebake({
    restTurned,
    activeLeaf,
    residentPages,
    totalTurns: TOTAL_TURNS,
    cached: cached as Parameters<typeof planPrebake>[0]["cached"],
    restPages,
    turnPages,
  });
}

function apply(cache: Set<string>, ids: string[], residentPages: number, restTurned: number) {
  const pinned = new Set<string>(restPages(restTurned));
  for (const id of ids) cache.add(id);
  while (cache.size > residentPages) {
    const victim = Array.from(cache).find((id) => !pinned.has(id));
    if (!victim) break;
    cache.delete(victim);
  }
}

describe("planPrebake", () => {
  it("bìa đóng: không bao giờ xếp e1/p1 rồi tự đẩy e1 ra khỏi cache ở tier thấp", () => {
    for (const residentPages of [TIERS.low.residentPages, TIERS.mid.residentPages, TIERS.high.residentPages]) {
      const cache = new Set<string>(["cover"]);
      // Mô phỏng bơm cache theo đúng thứ tự pumpPrebake.
      const queue = plan(0, residentPages, Array.from(cache));
      for (const id of queue) {
        cache.add(id);
        while (cache.size > residentPages) cache.delete(Array.from(cache).find((x) => x !== "cover")!);
      }
      expect(cache.has("e1")).toBe(true);
      expect(cache.has("p1")).toBe(true);
      expect(cache.size).toBeLessThanOrEqual(residentPages);
      if (residentPages === 4) expect(cache.has("p3")).toBe(false);
      if (residentPages >= 6) expect(cache.has("p2")).toBe(true);
    }
  });

  it("giữa sách tier low: chỉ bake 2 trang của lượt tới, không đẩy trang đang ghim", () => {
    const cached = ["e1", "p1", "p2", "cover"];
    expect(plan(1, 4, cached)).toEqual(["p3"]);
    const cached2 = ["e1", "p1"];
    expect(plan(1, 4, cached2)).toEqual(["p2", "p3"]);
    expect(plan(2, 4, ["p2", "p3"])).toEqual(["p4", "p5"]);
    expect(plan(5, 4, ["p8", "p9", "p10"])).toEqual(["p11"]);
    expect(plan(8, 4, ["p14", "p15"])).toEqual(["p16", "e2"]);
  });

  it("tier cao còn chỗ thì bake thêm trang của lượt lùi, nhưng không vượt dung lượng", () => {
    const cached = ["e1", "p1"];
    const ids = plan(1, 6, cached);
    expect(ids).toEqual(["p2", "p3", "cover"]);
    const cache = new Set(cached);
    apply(cache, ids, 6, 1);
    expect(cache.size).toBeLessThanOrEqual(6);
    expect(cache.has("cover")).toBe(true);
  });

  it("không bao giờ trả về trang đã ghim/đã cache hoặc vượt quá residentPages", () => {
    for (let t = 0; t <= TOTAL_TURNS; t++) {
      for (const residentPages of [4, 6]) {
        const pinned = restPages(t);
        const ids = plan(t, residentPages, pinned);
        expect(ids).not.toContain(undefined);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.length).toBeLessThanOrEqual(Math.max(0, residentPages - pinned.length));
        for (const id of ids) expect(pinned).not.toContain(id);
      }
    }
  });

  it("lượt lật đang chạy làm giảm đúng phần dung lượng còn trống", () => {
    // Lá 3 cần p5,p6,p4,p7 (4 trang); cộng 2 trang nghỉ p4,p5 → ghim 4 trang, hết chỗ.
    expect(plan(2, 4, [], 3)).toEqual([]);
    // Tier cao 6 trang, đang lật lá 1: ghim p1,p2,p3 → còn 3 chỗ; lượt tới (p3,p4,p2,p5)
    // đã có sẵn nên chỉ còn e1 của spread phía sau được bake trước.
    const ids = plan(2, 6, ["p1", "p2", "p3", "p4", "p5", "p6"], 1);
    expect(ids).toEqual(["e1"]);
    // Nếu cache đã có e1 thì không còn gì để bake.
    expect(plan(2, 6, ["p1", "p2", "p3", "p4", "p5", "e1"], 1)).toEqual([]);
  });

  it("cuối sách chỉ còn lượt lùi", () => {
    expect(plan(SHEET_COUNT + 1, 4, ["p16", "e2"], null).sort()).toEqual(["p14", "p15"]);
  });
});
