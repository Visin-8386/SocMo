/**
 * Phát hiện hạng máy (tier) và cấu hình tài nguyên tương ứng cho sách 3D.
 * Hàm thuần, không đụng DOM — dùng được cả trong unit test lẫn engine.
 */

export type Tier = "high" | "mid" | "low";

export interface TierEnv {
  /** Thiết bị di động / tablet (UA hoặc pointer thô). */
  mobile?: boolean;
  hardwareConcurrency?: number;
  deviceMemory?: number;
  /** Renderer WebGL (nếu đã dò được) — chuỗi có "swiftshader"/"llvmpipe" là GPU phần mềm. */
  gpuRenderer?: string;
  /** Tỉ lệ màn hình / khung rộng. */
  viewportRatio?: number;
  reducedMotion?: boolean;
}

export interface TierConfig {
  id: Tier;
  /** Kích thước canvas bake cho mỗi trang in (giữ đúng tỉ lệ 1 : 1.35). */
  bakeWidth: number;
  bakeHeight: number;
  /** Hệ số nhân pixel ratio tối đa của renderer. */
  dprCap: number;
  maxAnisotropy: number;
  shadowMapSize: number;
  dustCount: number;
  bloom: boolean;
  /** Số trang in (mặt giấy) giữ trong bộ nhớ đệm texture. */
  residentPages: number;
  /** Ngưỡng p95 frame (ms) khi đang lật. */
  targetFrameMs: number;
  /** Ảnh nguồn tải về: bản 1600 hay 900. */
  artWidth: 1600 | 900;
  /** Số đoạn chia lưới tờ giấy đang lật. */
  sheetSegU: number;
  sheetSegV: number;
}

export const TIERS: Record<Tier, TierConfig> = {
  high: {
    id: "high",
    bakeWidth: 1536,
    bakeHeight: 2074,
    dprCap: 2,
    maxAnisotropy: 8,
    shadowMapSize: 2048,
    dustCount: 80,
    bloom: false,
    residentPages: 6,
    targetFrameMs: 16.7,
    artWidth: 1600,
    sheetSegU: 40,
    sheetSegV: 12,
  },
  mid: {
    id: "mid",
    bakeWidth: 1152,
    bakeHeight: 1555,
    dprCap: 1.5,
    maxAnisotropy: 4,
    shadowMapSize: 1024,
    dustCount: 32,
    bloom: false,
    residentPages: 4,
    targetFrameMs: 22,
    artWidth: 1600,
    sheetSegU: 28,
    sheetSegV: 8,
  },
  low: {
    id: "low",
    bakeWidth: 960,
    bakeHeight: 1296,
    dprCap: 1.25,
    maxAnisotropy: 2,
    shadowMapSize: 512,
    dustCount: 0,
    bloom: false,
    residentPages: 4,
    targetFrameMs: 33,
    artWidth: 900,
    sheetSegU: 20,
    sheetSegV: 6,
  },
};

export const TIER_ORDER: Tier[] = ["high", "mid", "low"];

export function isSoftwareRenderer(gpuRenderer?: string): boolean {
  if (!gpuRenderer) return false;
  return /swiftshader|llvmpipe|software|basic render|microsoft basic|mesa offscreen/i.test(gpuRenderer);
}

/** Xếp hạng ban đầu từ thông số máy (chưa cần WebGL). */
export function resolveInitialTier(env: TierEnv): Tier {
  const cores = env.hardwareConcurrency ?? 8;
  const mem = env.deviceMemory ?? 8;
  const gpu = env.gpuRenderer ?? "";
  const software = isSoftwareRenderer(gpu);
  if (software || env.mobile || cores <= 4 || mem <= 3) return "low";
  if (cores >= 8 && mem >= 8 && !/intel.*(hd|uhd) graphics/i.test(gpu)) return "high";
  return "mid";
}

/** Hạ một bậc tier (dùng khi đo thấy chậm). */
export function downgradeTier(tier: Tier): Tier | null {
  const i = TIER_ORDER.indexOf(tier);
  return i >= 0 && i < TIER_ORDER.length - 1 ? TIER_ORDER[i + 1] : null;
}

/** Đọc/ghi tier đã học vào sessionStorage, bọc try/catch vì có thể bị khoá. */
export function readStoredTier(storage: Pick<Storage, "getItem"> | null | undefined): Tier | null {
  try {
    const raw = storage?.getItem("viet-len-uoc-mo:comic-tier");
    return raw === "high" || raw === "mid" || raw === "low" ? raw : null;
  } catch {
    return null;
  }
}

export function storeTier(storage: Pick<Storage, "setItem"> | null | undefined, tier: Tier): void {
  try {
    storage?.setItem("viet-len-uoc-mo:comic-tier", tier);
  } catch {
    /* localStorage/sessionStorage bị khoá — bỏ qua */
  }
}

/** Cấu hình vận chuyển ảnh theo tier. */
export function artUrl(panel: number, tier: Tier, base = ""): string {
  const prefix = base.replace(/\/+$/, "");
  return `${prefix}/comic/art/panel-${panel}-${TIERS[tier].artWidth}.webp`;
}
