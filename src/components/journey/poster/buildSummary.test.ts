import { describe, expect, it } from "vitest";
import { chefBlueprint } from "@/data/careers/chef";
import { createEmptyJourneyState } from "@/types/career";
import type { SkillLevel } from "@/types/career";
import { buildPosterLines } from "./buildSummary";

describe("buildPosterLines — gọn như một tấm chứng chỉ", () => {
  it("chưa chấm kỹ năng nào thì hiện fallback, không hiện 'Ưu tiên rèn'", () => {
    const lines = buildPosterLines(chefBlueprint, createEmptyJourneyState());
    const line4 = lines.find((line) => line.no === "04");
    expect(line4?.value).toBe("Chưa khám phá — quay lại Mục 04");
    expect(line4?.value).not.toContain("Ưu tiên rèn");
  });

  it("đã chấm ít nhất một kỹ năng chỉ ghi mức sẵn sàng, không liệt kê ưu tiên", () => {
    const skills: Record<string, SkillLevel> = { [chefBlueprint.skills[0].id]: 1 };
    const lines = buildPosterLines(chefBlueprint, {
      ...createEmptyJourneyState(),
      skills,
    });
    const line4 = lines.find((line) => line.no === "04");
    expect(line4?.value).toContain("Sẵn sàng");
    expect(line4?.value).not.toContain("Ưu tiên rèn trước:");
  });

  it("mục 05 chỉ ghi mục tiêu 3 tháng, không kèm bước nhỏ hay chia sẻ", () => {
    const base = createEmptyJourneyState();
    const lines = buildPosterLines(chefBlueprint, {
      ...base,
      plan: {
        ...base.plan,
        goal3Months: "Nấu được 3 món chín hoàn toàn cùng người lớn",
        smallStep: "Mỗi tối thứ 7 phụ nấu một món với mẹ",
        shareWith: "Mẹ và cô giáo chủ nhiệm",
      },
    });
    const line5 = lines.find((line) => line.no === "05");
    expect(line5?.value).toBe("Nấu được 3 món chín hoàn toàn cùng người lớn");
  });
});
