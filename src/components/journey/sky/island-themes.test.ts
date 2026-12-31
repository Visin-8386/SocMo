import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chefBlueprint } from "@/data/careers/chef";
import { ISLAND_THEME_BY_ROUTE, islandThemeClass } from "./island-themes";

describe("ISLAND_THEME_BY_ROUTE", () => {
  it("ánh xạ đúng đảo cho từng chặng theo route, kể cả khi chapter.id không khớp số chặng", () => {
    expect(chefBlueprint.chapters.map((c) => c.id)).toEqual([
      "chapter-1",
      "chapter-2",
      "chapter-4",
      "chapter-3",
      "chapter-5",
    ]);
    expect(chefBlueprint.chapters.map((c) => ISLAND_THEME_BY_ROUTE[c.route])).toEqual([
      "anh-dao",
      "mua-dong",
      "sa-mac",
      "khung-long",
      "keo-ngot",
    ]);
  });

  it("mọi đảo được dùng đều có ảnh WebP tương ứng", () => {
    for (const theme of new Set(Object.values(ISLAND_THEME_BY_ROUTE))) {
      expect(existsSync(join(process.cwd(), "public", "islands", `${theme}.webp`))).toBe(true);
    }
  });

  it("islandThemeClass trả về class chủ đạo theo route và bỏ qua route lạ", () => {
    expect(islandThemeClass("/muc-02-kham-pha")).toBe("island-theme-mua-dong");
    expect(islandThemeClass("/muc-04-hanh-trang/")).toBe("island-theme-khung-long");
    expect(islandThemeClass("/truyen-tranh")).toBeUndefined();
  });
});
