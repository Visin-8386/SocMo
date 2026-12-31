import { describe, expect, it } from "vitest";
import { chefBlueprint } from "@/data/careers/chef";
import { createEmptyJourneyState } from "@/types/career";
import type { SkillLevel } from "@/types/career";
import {
  computeArchetype,
  computeRadarScores,
  countRatedSkills,
  getChapterStatuses,
  getPrioritySkills,
  scoreInspectionDish,
} from "./scoring";
import { hasMeaningfulProgress, parseSavedJourney } from "@/hooks/useJourneyProgress";
import { safeGetItem, safeSetItem } from "./storage";

describe("Quiz 8 câu — phân phối 4 hình mẫu trên toàn bộ 3^8 tổ hợp", () => {
  it("duyệt đủ 6561 tổ hợp: cả 4 hình mẫu đều đạt được và mỗi hình mẫu chiếm 15–35%", () => {
    const counts = new Map<string, number>();
    const total = 3 ** chefBlueprint.quiz.length;
    expect(total).toBe(6561);

    for (let combo = 0; combo < total; combo += 1) {
      let n = combo;
      const answers: Record<string, number> = {};
      for (const question of chefBlueprint.quiz) {
        answers[question.id] = n % 3;
        n = Math.floor(n / 3);
      }
      const archetype = computeArchetype(chefBlueprint, answers);
      expect(archetype).not.toBeNull();
      if (archetype) counts.set(archetype.id, (counts.get(archetype.id) ?? 0) + 1);
    }

    for (const archetype of chefBlueprint.archetypes) {
      const count = counts.get(archetype.id) ?? 0;
      const share = count / total;
      expect(
        share,
        `${archetype.id} chiếm ${(share * 100).toFixed(1)}% (${count}/${total}) — ngoài khoảng 15–35%`,
      ).toBeGreaterThanOrEqual(0.15);
      expect(share).toBeLessThanOrEqual(0.35);
    }
  });

  it("trả lời đủ 8 câu luôn cho radar trong khoảng 12–100 và xác định (deterministic)", () => {
    const answers: Record<string, number> = {};
    chefBlueprint.quiz.forEach((q, i) => {
      answers[q.id] = i % 3;
    });
    const first = computeRadarScores(chefBlueprint, answers);
    const second = computeRadarScores(chefBlueprint, answers);
    expect(first).toEqual(second);
    for (const trait of chefBlueprint.traits) {
      expect(first[trait.id]).toBeGreaterThanOrEqual(12);
      expect(first[trait.id]).toBeLessThanOrEqual(100);
    }
  });
});

describe("scoreInspectionDish — luật chấm sao", () => {
  it("đĩa lỗi: tìm đủ lỗi + trả lại = 5★, mỗi chạm sai −1★, sàn 3★", () => {
    expect(
      scoreInspectionDish({ outcome: "faulty", totalFaults: 1, foundFaultCount: 1, falseTaps: 0, decision: "return" }),
    ).toEqual({ stars: 5, stamp: "return", passed: true });
    expect(
      scoreInspectionDish({ outcome: "faulty", totalFaults: 2, foundFaultCount: 2, falseTaps: 1, decision: "return" }).stars,
    ).toBe(4);
    expect(
      scoreInspectionDish({ outcome: "faulty", totalFaults: 1, foundFaultCount: 1, falseTaps: 9, decision: "return" }).stars,
    ).toBe(3);
  });

  it("đĩa lỗi: trả lại khi chưa tìm đủ lỗi = 3★; cho ra món = 1★", () => {
    expect(
      scoreInspectionDish({ outcome: "faulty", totalFaults: 2, foundFaultCount: 1, falseTaps: 0, decision: "return" }),
    ).toEqual({ stars: 3, stamp: "return", passed: true });
    expect(
      scoreInspectionDish({ outcome: "faulty", totalFaults: 1, foundFaultCount: 1, falseTaps: 0, decision: "pass" }),
    ).toEqual({ stars: 1, stamp: "pass", passed: false });
  });

  it("đĩa đạt: cho ra món = 5★ (sàn 3★ khi chạm sai nhiều); trả lại = 2★", () => {
    expect(
      scoreInspectionDish({ outcome: "good", totalFaults: 0, foundFaultCount: 0, falseTaps: 0, decision: "pass" }),
    ).toEqual({ stars: 5, stamp: "pass", passed: true });
    expect(
      scoreInspectionDish({ outcome: "good", totalFaults: 0, foundFaultCount: 0, falseTaps: 4, decision: "pass" }).stars,
    ).toBe(3);
    expect(
      scoreInspectionDish({ outcome: "good", totalFaults: 0, foundFaultCount: 0, falseTaps: 0, decision: "return" }),
    ).toEqual({ stars: 2, stamp: "return", passed: false });
  });

  it("hết giờ: 1★, không đóng dấu, không tính pass", () => {
    expect(
      scoreInspectionDish({ outcome: "faulty", totalFaults: 1, foundFaultCount: 1, falseTaps: 0, decision: "timeout" }),
    ).toEqual({ stars: 1, stamp: null, passed: false });
    expect(
      scoreInspectionDish({ outcome: "good", totalFaults: 0, foundFaultCount: 0, falseTaps: 0, decision: "timeout" }),
    ).toEqual({ stars: 1, stamp: null, passed: false });
  });
});

describe("getPrioritySkills — ưu tiên theo mức và trường priority", () => {
  it("chưa xếp mức nào: an toàn vệ sinh và cầm dao đứng đầu theo priority trong data", () => {
    const priorities = getPrioritySkills(chefBlueprint, {});
    expect(priorities.map((p) => p.skillId)).toEqual(["sk-food-safety", "sk-knife"]);
  });

  it("mức thấp nhất thắng priority; hòa mức thì priority quyết định", () => {
    const skills: Record<string, SkillLevel> = {};
    for (const skill of chefBlueprint.skills) skills[skill.id] = 3;
    skills["sk-discipline"] = 1; // discipline không có priority nhỏ nhưng mức 1
    const priorities = getPrioritySkills(chefBlueprint, skills);
    expect(priorities[0]?.skillId).toBe("sk-discipline");
    expect(priorities[1]?.skillId).toBe("sk-food-safety");
  });

  it("cả 12 đều mức 3: gợi ý nâng cao vẫn theo priority", () => {
    const skills: Record<string, SkillLevel> = {};
    for (const skill of chefBlueprint.skills) skills[skill.id] = 3;
    const priorities = getPrioritySkills(chefBlueprint, skills);
    expect(priorities.map((p) => p.skillId)).toEqual(["sk-food-safety", "sk-knife"]);
  });

  it("countRatedSkills chỉ đếm kỹ năng đã chấm (dùng để ẩn ưu tiên khi chưa làm Mục 04)", () => {
    expect(countRatedSkills(chefBlueprint, {})).toBe(0);
    expect(countRatedSkills(chefBlueprint, { [chefBlueprint.skills[0].id]: 1 })).toBe(1);
  });
});

describe("getChapterStatuses — định nghĩa hoàn thành X/5", () => {
  it("Mục 02 cần đủ: >=3 mốc giờ + >=1 môi trường + >=1 đĩa đã chấm", () => {
    const base = createEmptyJourneyState();
    const partial = getChapterStatuses(chefBlueprint, {
      ...base,
      timelineViewed: ["t-0630", "t-1100", "t-1400"],
      favoriteEnvironments: ["env-bakery"],
      kitchen: {},
    });
    expect(partial.find((c) => c.id === "chapter-2")?.done).toBe(false);

    const full = getChapterStatuses(chefBlueprint, {
      ...base,
      timelineViewed: ["t-0630", "t-1100", "t-1400"],
      favoriteEnvironments: ["env-bakery"],
      kitchen: { "pho-bo-tai": { stars: 5, passed: true } },
    });
    expect(full.find((c) => c.id === "chapter-2")?.done).toBe(true);
  });

  it("Mục 04 cần đủ 12/12 kỹ năng VÀ đã bấm xác nhận", () => {
    const base = createEmptyJourneyState();
    const skills: Record<string, SkillLevel> = {};
    for (const skill of chefBlueprint.skills) skills[skill.id] = 3;

    const unconfirmed = getChapterStatuses(chefBlueprint, { ...base, skills, skillsConfirmed: false });
    expect(unconfirmed.find((c) => c.id === "chapter-3")?.done).toBe(false);

    const confirmed = getChapterStatuses(chefBlueprint, { ...base, skills, skillsConfirmed: true });
    expect(confirmed.find((c) => c.id === "chapter-3")?.done).toBe(true);
  });

  it("Mục 05 chỉ tính đủ 3 ô kế hoạch (thử thách 7 ngày không cộng vào X/5)", () => {
    const base = createEmptyJourneyState();
    const withSevenOnly = getChapterStatuses(chefBlueprint, {
      ...base,
      sevenDays: { d1: { done: true, note: "" } },
    });
    expect(withSevenOnly.find((c) => c.id === "chapter-5")?.done).toBe(false);
  });
});

describe("Storage hỏng — không crash", () => {
  it("JSON hỏng, sai version, thiếu data đều bị bỏ qua an toàn", () => {
    expect(parseSavedJourney("{không phải json")).toBeNull();
    expect(parseSavedJourney(null)).toBeNull();
    expect(parseSavedJourney(JSON.stringify({ version: 99, data: {} }))).toBeNull();
    expect(parseSavedJourney(JSON.stringify({ version: 1, data: { quizAnswers: "hỏng" } }))).not.toBeNull();
  });

  it("envelope đúng shape được nạp với mặc định an toàn cho trường mới", () => {
    const parsed = parseSavedJourney(
      JSON.stringify({
        version: 1,
        updatedAt: "2026-12-26T00:00:00.000Z",
        data: { strengths: ["s-good-taste"] },
      }),
    );
    expect(parsed?.strengths).toEqual(["s-good-taste"]);
    expect(parsed?.timelineViewed).toEqual([]);
    expect(parsed?.skillsConfirmed).toBe(false);
  });

  it("state trống mặc định không bị hiểu nhầm là hồ sơ phiên trước (banner dùng chung máy)", () => {
    expect(hasMeaningfulProgress(createEmptyJourneyState())).toBe(false);
    expect(
      hasMeaningfulProgress({ ...createEmptyJourneyState(), strengths: ["s-good-taste"] }),
    ).toBe(true);
    expect(
      hasMeaningfulProgress({
        ...createEmptyJourneyState(),
        plan: { nameClass: "An · 9A2", goal3Months: "", smallStep: "", shareWith: "" },
      }),
    ).toBe(true);
  });

  it("safe storage ghi/đọc được khi không có localStorage thật (memory fallback)", () => {
    safeSetItem("career:test:v1", "giá-trị-thử");
    expect(safeGetItem("career:test:v1")).toBe("giá-trị-thử");
  });
});
