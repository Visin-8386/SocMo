import { describe, expect, it } from "vitest";
import { PAGE_H } from "@/data/comic/hop-mau-bien-mat";
import { pageCanvasSize } from "../lettering/bakePage";
import { TIERS, TIER_ORDER, artUrl, downgradeTier, isSoftwareRenderer, readStoredTier, resolveInitialTier, storeTier } from "./tiers";

describe("tiers", () => {
  it("hạ dần cấu hình từ high → mid → low và giữ tỉ lệ trang 20:27", () => {
    const high = TIERS.high;
    const mid = TIERS.mid;
    const low = TIERS.low;
    expect(high.bakeWidth).toBeGreaterThan(mid.bakeWidth);
    expect(mid.bakeWidth).toBeGreaterThan(low.bakeWidth);
    expect(high.dprCap).toBeGreaterThanOrEqual(mid.dprCap);
    expect(mid.dprCap).toBeGreaterThanOrEqual(low.dprCap);
    expect(high.shadowMapSize).toBeGreaterThan(mid.shadowMapSize);
    expect(high.residentPages).toBeGreaterThanOrEqual(low.residentPages);
    expect(high.sheetSegU).toBeGreaterThan(low.sheetSegU);
    expect(high.dustCount).toBeGreaterThan(0);
    expect(low.artWidth).toBe(900);
    for (const t of TIER_ORDER) {
      const cfg = TIERS[t];
      const canvas = pageCanvasSize(cfg.bakeWidth);
      expect(canvas.width).toBe(cfg.bakeWidth);
      expect(canvas.height).toBe(Math.round(cfg.bakeWidth * PAGE_H));
      expect(cfg.bakeHeight).toBe(canvas.height);
    }
  });

  it("downgradeTier đi một bậc, low không hạ nữa", () => {
    expect(downgradeTier("high")).toBe("mid");
    expect(downgradeTier("mid")).toBe("low");
    expect(downgradeTier("low")).toBeNull();
  });

  it("nhận diện GPU phần mềm", () => {
    expect(isSoftwareRenderer("Google SwiftShader")).toBe(true);
    expect(isSoftwareRenderer("llvmpipe (LLVM 15)")).toBe(true);
    expect(isSoftwareRenderer("ANGLE (NVIDIA GeForce RTX 3060)")).toBe(false);
    expect(isSoftwareRenderer(undefined)).toBe(false);
  });

  it("chọn tier ban đầu theo máy", () => {
    expect(resolveInitialTier({ mobile: true, hardwareConcurrency: 8, deviceMemory: 8 })).toBe("low");
    expect(resolveInitialTier({ hardwareConcurrency: 4, deviceMemory: 8 })).toBe("low");
    expect(resolveInitialTier({ hardwareConcurrency: 8, deviceMemory: 2 })).toBe("low");
    expect(resolveInitialTier({ hardwareConcurrency: 8, deviceMemory: 8, gpuRenderer: "SwiftShader" })).toBe("low");
    expect(resolveInitialTier({ hardwareConcurrency: 8, deviceMemory: 8, gpuRenderer: "NVIDIA GeForce GTX 1650" })).toBe("high");
    expect(resolveInitialTier({ hardwareConcurrency: 8, deviceMemory: 8, gpuRenderer: "Intel(R) UHD Graphics 620" })).toBe("mid");
    expect(resolveInitialTier({ hardwareConcurrency: 6, deviceMemory: 8 })).toBe("mid");
  });

  it("đọc/ghi sessionStorage an toàn kể cả khi bị chặn", () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };
    expect(readStoredTier(storage)).toBeNull();
    storeTier(storage, "mid");
    expect(readStoredTier(storage)).toBe("mid");
    map.set("viet-len-uoc-mo:comic-tier", "ultra");
    expect(readStoredTier(storage)).toBeNull();

    const locked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readStoredTier(locked)).toBeNull();
    expect(() => storeTier(locked, "high")).not.toThrow();
    expect(readStoredTier(null)).toBeNull();
  });

  it("artUrl trỏ đúng ảnh theo tier", () => {
    expect(artUrl(1, "high")).toBe("/comic/art/panel-1-1600.webp");
    expect(artUrl(3, "mid", "/SocMo")).toBe("/SocMo/comic/art/panel-3-1600.webp");
    expect(artUrl(6, "low", "/SocMo/")).toBe("/SocMo/comic/art/panel-6-900.webp");
  });
});
