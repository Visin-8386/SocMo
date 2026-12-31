import { describe, expect, it } from "vitest";
import { chefBlueprint } from "@/data/careers/chef";
import { createEmptyJourneyState } from "@/types/career";
import type { SkillLevel } from "@/types/career";
import { buildPosterLines } from "./buildSummary";

describe("buildPosterLines — dòng Mục 04 (hành trang)", () => {
  it("chưa chấm kỹ năng nào thì hiện fallback, không hiện 'Ưu tiên rèn'", () => {
    const lines = buildPosterLines(chefBlueprint, createEmptyJourneyState());
    const line4 = lines.find((line) => line.no === "04");
    expect(line4?.value).toBe("Chưa khám phá — quay lại Mục 04");
    expect(line4?.value).not.toContain("Ưu tiên rèn");
  });

  it("đã chấm ít nhất một kỹ năng thì hiện phần trăm và ưu tiên rèn", () => {
    const skills: Record<string, SkillLevel> = { [chefBlueprint.skills[0].id]: 1 };
    const lines = buildPosterLines(chefBlueprint, {
      ...createEmptyJourneyState(),
      skills,
    });
    const line4 = lines.find((line) => line.no === "04");
    expect(line4?.value).toContain("Sẵn sàng");
    expect(line4?.value).toContain("Ưu tiên rèn trước:");
  });
});
