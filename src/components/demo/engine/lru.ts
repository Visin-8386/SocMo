/**
 * Bộ đệm bitmap LRU theo "độ xa vị trí hiện tại": khi đầy, đuổi khung xa `focus`
 * nhất (không phải khung ít dùng nhất) để cửa sổ quanh tay người dùng luôn sẵn sàng.
 * Không phụ thuộc DOM — có test Vitest.
 */
export class FrameLRU<T> {
  private map = new Map<number, T>();

  constructor(
    private readonly capacity: number,
    private readonly closer?: (value: T) => void,
  ) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new Error("FrameLRU: capacity phải là số nguyên dương");
    }
  }

  get size(): number {
    return this.map.size;
  }

  has(key: number): boolean {
    return this.map.has(key);
  }

  get(key: number): T | undefined {
    return this.map.get(key);
  }

  keys(): IterableIterator<number> {
    return this.map.keys();
  }

  /** Đặt bitmap mới; nếu đã có thì trả về giá trị cũ và đóng giá trị mới (không ghi đè). */
  set(key: number, value: T, focus: number): T | undefined {
    const existing = this.map.get(key);
    if (existing !== undefined) {
      this.closer?.(value);
      return existing;
    }
    while (this.map.size >= this.capacity) {
      const victim = this.farthestKey(key, focus);
      if (victim === undefined) break;
      const old = this.map.get(victim);
      this.map.delete(victim);
      if (old !== undefined) this.closer?.(old);
    }
    this.map.set(key, value);
    return undefined;
  }

  private farthestKey(excludeKey: number, focus: number): number | undefined {
    let victim: number | undefined;
    let bestDist = -1;
    for (const k of this.map.keys()) {
      if (k === excludeKey) continue;
      const dist = Math.abs(k - focus);
      if (dist > bestDist) {
        bestDist = dist;
        victim = k;
      }
    }
    return victim;
  }

  clear(): void {
    for (const value of this.map.values()) this.closer?.(value);
    this.map.clear();
  }
}
