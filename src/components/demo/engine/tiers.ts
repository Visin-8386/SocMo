/**
 * Quy tắc chọn chế độ + tier ảnh. Thuần, có test.
 *
 * Thứ tự ưu tiên:
 *  1. Người dùng đã chủ động chọn (sessionStorage) → tôn trọng tuyệt đối.
 *  2. reduced-motion / Save-Data / mạng 2G → chế độ đọc tĩnh (article).
 *  3. Màn nhỏ / con trỏ cảm ứng → tier "sm"; mạng 3G → "sm" (tiết kiệm byte).
 *  4. Còn lại chọn theo số pixel thiết bị (viewport × DPR):
 *       ≥ 1360 px thiết bị → "hd" (1920×1080, laptop/1080p/Retina — không phóng to làm mờ);
 *       ngược lại → "md" (1280×720, màn nhỏ hơn).
 */
import type { CinemaMode, CinemaTierName, TierEnv } from "./types";

export type InitialChoice = { mode: CinemaMode; tier: CinemaTierName };

const SLOW_NETWORKS = new Set(["slow-2g", "2g"]);

export function chooseTier(
  env: Pick<TierEnv, "coarsePointer" | "viewportWidth" | "deviceScaleFactor" | "effectiveType">,
): CinemaTierName {
  if (env.coarsePointer || env.viewportWidth < 768) return "sm";
  if (env.effectiveType && env.effectiveType !== "4g") return "sm";
  const dpr = Number.isFinite(env.deviceScaleFactor) && env.deviceScaleFactor > 0 ? env.deviceScaleFactor : 1;
  const devicePixels = env.viewportWidth * Math.min(dpr, 2);
  return devicePixels >= 1360 ? "hd" : "md";
}

export function chooseAutoMode(env: TierEnv): CinemaMode {
  if (env.reducedMotion || env.saveData) return "article";
  if (env.effectiveType && SLOW_NETWORKS.has(env.effectiveType)) return "article";
  return "cinema";
}

export function chooseInitial(
  env: TierEnv,
  stored: string | null,
  forcedTier?: CinemaTierName | null,
): InitialChoice {
  const tier = forcedTier ?? chooseTier(env);
  // Lựa chọn thủ công trong phiên thắng cả prefers-reduced-motion (người dùng chủ động bấm "Bản chiếu phim").
  if (stored === "cinema") return { mode: "cinema", tier };
  if (stored === "article") return { mode: "article", tier };
  return { mode: chooseAutoMode(env), tier };
}
