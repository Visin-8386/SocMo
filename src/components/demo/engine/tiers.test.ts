import { describe, expect, it } from "vitest";
import { chooseAutoMode, chooseInitial, chooseTier } from "./tiers";
import type { TierEnv } from "./types";

const base: TierEnv = {
  reducedMotion: false,
  saveData: false,
  effectiveType: "4g",
  coarsePointer: false,
  viewportWidth: 1366,
  deviceScaleFactor: 1,
};

describe("chooseTier", () => {
  it("laptop DPR 1 ≥ 1360 px thiết bị → hd (không phóng to làm mờ)", () => {
    expect(chooseTier(base)).toBe("hd");
    expect(chooseTier({ ...base, viewportWidth: 1440 })).toBe("hd");
    expect(chooseTier({ ...base, viewportWidth: 1920 })).toBe("hd");
    expect(chooseTier({ ...base, viewportWidth: 1440, deviceScaleFactor: 2 })).toBe("hd");
    expect(chooseTier({ ...base, viewportWidth: 1280, deviceScaleFactor: 1.5 })).toBe("hd");
  });
  it("màn < 1360 px thiết bị → md", () => {
    expect(chooseTier({ ...base, viewportWidth: 768 })).toBe("md");
    expect(chooseTier({ ...base, viewportWidth: 1280 })).toBe("md");
    expect(chooseTier({ ...base, viewportWidth: 1359 })).toBe("md");
  });
  it("con trỏ cảm ứng → sm dù màn rộng", () => {
    expect(chooseTier({ ...base, coarsePointer: true })).toBe("sm");
  });
  it("màn hẹp < 768 → sm dù con trỏ tinh", () => {
    expect(chooseTier({ ...base, viewportWidth: 700 })).toBe("sm");
    expect(chooseTier({ ...base, viewportWidth: 767 })).toBe("sm");
  });
  it("mạng 3G/2G → sm (tiết kiệm byte); 4G/không rõ → theo màn hình", () => {
    expect(chooseTier({ ...base, effectiveType: "3g" })).toBe("sm");
    expect(chooseTier({ ...base, effectiveType: "2g", viewportWidth: 1920 })).toBe("sm");
    expect(chooseTier({ ...base, effectiveType: "4g", viewportWidth: 1920 })).toBe("hd");
    expect(chooseTier({ ...base, effectiveType: undefined, viewportWidth: 1920 })).toBe("hd");
  });
});

describe("chooseAutoMode", () => {
  it("mặc định → cinema", () => {
    expect(chooseAutoMode(base)).toBe("cinema");
  });
  it("reduced-motion → article", () => {
    expect(chooseAutoMode({ ...base, reducedMotion: true })).toBe("article");
  });
  it("saveData → article", () => {
    expect(chooseAutoMode({ ...base, saveData: true })).toBe("article");
  });
  it("mạng 2g/slow-2g → article; 3g/4g → cinema", () => {
    expect(chooseAutoMode({ ...base, effectiveType: "slow-2g" })).toBe("article");
    expect(chooseAutoMode({ ...base, effectiveType: "2g" })).toBe("article");
    expect(chooseAutoMode({ ...base, effectiveType: "3g" })).toBe("cinema");
    expect(chooseAutoMode({ ...base, effectiveType: "4g" })).toBe("cinema");
    expect(chooseAutoMode({ ...base, effectiveType: undefined })).toBe("cinema");
  });
});

describe("chooseInitial", () => {
  it("không có lựa chọn lưu → theo môi trường", () => {
    expect(chooseInitial(base, null)).toEqual({ mode: "cinema", tier: "hd" });
    expect(chooseInitial({ ...base, reducedMotion: true }, null)).toEqual({ mode: "article", tier: "hd" });
    expect(chooseInitial({ ...base, coarsePointer: true, viewportWidth: 390 }, null)).toEqual({
      mode: "cinema",
      tier: "sm",
    });
  });

  it("lựa chọn thủ công trong phiên thắng môi trường (kể cả reduced-motion)", () => {
    expect(chooseInitial({ ...base, reducedMotion: true }, "cinema")).toEqual({ mode: "cinema", tier: "hd" });
    expect(chooseInitial(base, "article")).toEqual({ mode: "article", tier: "hd" });
    expect(chooseInitial({ ...base, saveData: true }, "cinema")).toEqual({ mode: "cinema", tier: "hd" });
  });

  it("giá trị lưu lạ bị bỏ qua", () => {
    expect(chooseInitial(base, "lung-tung")).toEqual({ mode: "cinema", tier: "hd" });
  });

  it("tier ép từ ?debug=1&tier=… được ưu tiên", () => {
    expect(chooseInitial(base, null, "sm")).toEqual({ mode: "cinema", tier: "sm" });
    expect(chooseInitial({ ...base, reducedMotion: true }, "cinema", "sm")).toEqual({ mode: "cinema", tier: "sm" });
    expect(chooseInitial({ ...base, viewportWidth: 1920 }, null, "md")).toEqual({ mode: "cinema", tier: "md" });
  });
});
