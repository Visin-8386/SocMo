export const ISLAND_THEME_IDS: string[];

export interface MountIslandOptions {
  reducedMotion?: boolean;
  enableZoom?: boolean;
  coarsePointer?: boolean;
  seed?: number;
  /** Hệ số khoảng cách camera (< 1 = đảo to hơn, lấp đầy khung hơn). */
  zoom?: number;
  /** Tốc độ tự xoay (mặc định 0.55). */
  spin?: number;
}

export interface IslandEngine {
  /** Dựng hòn đảo 3D tương tác trên canvas; trả về hàm dọn dẹp. */
  mountIsland(canvas: HTMLCanvasElement, themeId?: string, options?: MountIslandOptions): () => void;
  THEMES: Array<{ id: string; name: string; sky: string[] }>;
}

/** Mỗi canvas dùng một engine riêng (RNG / X / MATS không chia sẻ). */
export function createIslandEngine(): IslandEngine;
