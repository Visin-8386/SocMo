import { describe, expect, it, vi } from "vitest";
import { FrameLRU } from "./lru";

function make(capacity: number) {
  const closed: number[] = [];
  const lru = new FrameLRU<{ id: number }>(capacity, (v) => closed.push(v.id));
  return { lru, closed };
}

describe("FrameLRU", () => {
  it("giữ tối đa capacity phần tử", () => {
    const { lru } = make(4);
    for (let i = 0; i < 10; i += 1) lru.set(i, { id: i }, i);
    expect(lru.size).toBe(4);
  });

  it("đuổi khung xa focus nhất chứ không phải khung cũ nhất", () => {
    const { lru, closed } = make(3);
    lru.set(0, { id: 0 }, 0);
    lru.set(10, { id: 10 }, 0);
    lru.set(20, { id: 20 }, 0);
    // chạm khung 0 (mới dùng) rồi thêm khung 21 với focus = 20 → đuổi 0 (xa 20 nhất), vẫn đuổi 0 vì xa nhất
    lru.set(21, { id: 21 }, 20);
    expect(lru.has(21)).toBe(true);
    expect(lru.has(20)).toBe(true);
    expect(lru.has(10)).toBe(true);
    expect(lru.has(0)).toBe(false);
    expect(closed).toEqual([0]);
  });

  it("không đuổi khung vừa đưa vào; đuổi đúng khung xa nhất khi focus ở giữa", () => {
    const { lru, closed } = make(3);
    lru.set(0, { id: 0 }, 100);
    lru.set(50, { id: 50 }, 100);
    lru.set(100, { id: 100 }, 100);
    lru.set(99, { id: 99 }, 100);
    expect(lru.has(99)).toBe(true);
    expect(lru.has(100)).toBe(true);
    expect(lru.has(50)).toBe(true);
    expect(lru.has(0)).toBe(false);
    expect(closed).toEqual([0]);
  });

  it("đặt trùng khóa: giữ giá trị cũ, đóng giá trị mới, không tăng size", () => {
    const { lru, closed } = make(2);
    lru.set(5, { id: 5 }, 5);
    const returned = lru.set(5, { id: 55 }, 5);
    expect(returned).toEqual({ id: 5 });
    expect(lru.get(5)).toEqual({ id: 5 });
    expect(lru.size).toBe(1);
    expect(closed).toEqual([55]);
  });

  it("clear đóng toàn bộ bitmap", () => {
    const { lru, closed } = make(3);
    lru.set(1, { id: 1 }, 1);
    lru.set(2, { id: 2 }, 1);
    lru.clear();
    expect(lru.size).toBe(0);
    expect(closed.sort()).toEqual([1, 2]);
  });

  it("keys duyệt đúng các khóa đang giữ", () => {
    const { lru } = make(3);
    lru.set(7, { id: 7 }, 0);
    lru.set(3, { id: 3 }, 0);
    expect([...lru.keys()].sort((a, b) => a - b)).toEqual([3, 7]);
  });

  it("capacity không hợp lệ thì ném lỗi", () => {
    expect(() => new FrameLRU(0)).toThrow();
    expect(() => new FrameLRU(-1)).toThrow();
    expect(() => new FrameLRU(1.5)).toThrow();
  });

  it("closer là tùy chọn", () => {
    const lru = new FrameLRU<number>(1);
    lru.set(1, 1, 0);
    expect(() => lru.set(2, 2, 0)).not.toThrow();
    expect(lru.size).toBe(1);
    const spy = vi.fn();
    const lru2 = new FrameLRU<number>(1, spy);
    lru2.set(1, 1, 0);
    lru2.set(2, 2, 0);
    expect(spy).toHaveBeenCalledWith(1);
  });
});
