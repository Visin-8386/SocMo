import type { IslandTheme } from "./Island";

/**
 * Đảo đại diện của từng tuyến — nguồn sự thật duy nhất cho màu và đảo 3D.
 * Khóa theo route (không phải chapter.id): dữ liệu chương trong chef.ts có
 * chapter-4 = mục 03 và chapter-3 = mục 04, dễ gây nhầm khi khóa theo id.
 */
export const ISLAND_THEME_BY_ROUTE: Record<string, IslandTheme> = {
  "/": "quan-an",
  "/hanh-trinh": "quan-an",
  "/muc-01-hieu-minh": "anh-dao",
  "/muc-02-kham-pha": "mua-dong",
  "/muc-03-ban-do-tuong-lai": "sa-mac",
  "/muc-04-hanh-trang": "khung-long",
  "/muc-05-hanh-dong": "keo-ngot",
  "/ho-so-uoc-mo": "phep-thuat",
};

/** Class màu chủ đạo áp lên Header/Footer/Shell theo tuyến hiện tại. */
export function islandThemeClass(route: string | null | undefined): string | undefined {
  const theme = route ? ISLAND_THEME_BY_ROUTE[route.replace(/\/$/, "") || "/"] : undefined;
  return theme ? `island-theme-${theme}` : undefined;
}
