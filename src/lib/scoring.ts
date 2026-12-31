import type {
  CareerArchetype,
  CareerBlueprint,
  JourneyState,
  SkillLevel,
} from "@/types/career";

/** Chuẩn hóa điểm Radar 0–100 cho từng tố chất từ đáp án quiz. */
export function computeRadarScores(
  blueprint: CareerBlueprint,
  answers: Record<string, number>,
): Record<string, number> {
  const raw: Record<string, number> = {};
  const maxPossible: Record<string, number> = {};

  for (const trait of blueprint.traits) {
    raw[trait.id] = 0;
    maxPossible[trait.id] = 0;
  }

  for (const question of blueprint.quiz) {
    for (const trait of blueprint.traits) {
      const best = Math.max(
        0,
        ...question.options.map((o) => o.scores[trait.id] ?? 0),
      );
      maxPossible[trait.id] += best;
    }
    const chosenIndex = answers[question.id];
    if (chosenIndex === undefined) continue;
    const chosen = question.options[chosenIndex];
    if (!chosen) continue;
    for (const [traitId, points] of Object.entries(chosen.scores)) {
      raw[traitId] = (raw[traitId] ?? 0) + (points ?? 0);
    }
  }

  const result: Record<string, number> = {};
  for (const trait of blueprint.traits) {
    const max = maxPossible[trait.id] ?? 0;
    const ratio = max > 0 ? (raw[trait.id] ?? 0) / max : 0;
    // Sàn 12% để biểu đồ luôn đọc được hình dạng, trần 100%.
    result[trait.id] = Math.round(Math.min(100, Math.max(12, ratio * 100)));
  }
  return result;
}

function cosineSimilarity(
  a: Record<string, number>,
  b: Partial<Record<string, number>>,
  keys: string[],
): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const key of keys) {
    const av = a[key] ?? 0;
    const bv = b[key] ?? 0;
    dot += av * bv;
    normA += av * av;
    normB += bv * bv;
  }
  if (normA === 0 || normB === 0) return -1;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Archetype thắng cuộc bằng cách khớp vector tố chất của học sinh
 * với vector trọng số riêng của từng hình mẫu (cosine similarity).
 * Hòa điểm (sai số epsilon) thì phân xử xác định theo thứ tự blueprint.
 */
export function computeArchetype(
  blueprint: CareerBlueprint,
  answers: Record<string, number>,
): CareerArchetype | null {
  const traitKeys = blueprint.traits.map((t) => t.id);
  const answerVector: Record<string, number> = {};
  for (const key of traitKeys) answerVector[key] = 0;

  let answered = 0;
  for (const question of blueprint.quiz) {
    const chosenIndex = answers[question.id];
    if (chosenIndex === undefined) continue;
    const chosen = question.options[chosenIndex];
    if (!chosen) continue;
    answered += 1;
    for (const [traitId, points] of Object.entries(chosen.scores)) {
      answerVector[traitId] = (answerVector[traitId] ?? 0) + (points ?? 0);
    }
  }
  if (answered === 0) return null;

  let best: CareerArchetype | null = null;
  let bestScore = -Infinity;
  for (const archetype of blueprint.archetypes) {
    const score = cosineSimilarity(answerVector, archetype.vector, traitKeys);
    if (score > bestScore + 1e-9) {
      bestScore = score;
      best = archetype;
    }
  }
  return best;
}

export function isQuizComplete(
  blueprint: CareerBlueprint,
  answers: Record<string, number>,
): boolean {
  return blueprint.quiz.every((q) => answers[q.id] !== undefined);
}

/**
 * Top 2 kỹ năng ưu tiên rèn trước:
 * mức thấp nhất trước (chưa xếp = 0), hòa mức thì theo trường `priority` trong data
 * (an toàn vệ sinh và cầm dao đứng đầu). Nếu cả 12 đều mức 3, thứ tự này trở thành
 * gợi ý hướng nâng cao theo đúng bộ ưu tiên trong data.
 */
export function getPrioritySkills(
  blueprint: CareerBlueprint,
  skills: Record<string, SkillLevel>,
): { skillId: string; label: string; level: SkillLevel | 0 }[] {
  const ranked = blueprint.skills
    .map((skill, index) => ({
      skillId: skill.id,
      label: skill.label,
      level: (skills[skill.id] ?? 0) as SkillLevel | 0,
      priority: skill.priority ?? 100,
      index,
    }))
    .sort((a, b) => a.level - b.level || a.priority - b.priority || a.index - b.index);

  return ranked.slice(0, 2).map(({ skillId, label, level }) => ({
    skillId,
    label,
    level,
  }));
}

/** Số kỹ năng đã được học sinh chấm mức (không tính mức mặc định khi chưa chấm). */
export function countRatedSkills(
  blueprint: CareerBlueprint,
  skills: Record<string, SkillLevel>,
): number {
  return blueprint.skills.filter((s) => skills[s.id] !== undefined).length;
}

export function skillReadinessPercent(
  blueprint: CareerBlueprint,
  skills: Record<string, SkillLevel>,
): number {
  if (blueprint.skills.length === 0) return 0;
  return Math.round((countRatedSkills(blueprint, skills) / blueprint.skills.length) * 100);
}

export type ChapterStatus = {
  id: string;
  no: string;
  label: string;
  anchor: string;
  route: string;
  description: string;
  done: boolean;
};

/** Trạng thái hoàn thành 5 chặng suy ra từ dữ liệu (không lưu cờ tay riêng). */
export function getChapterStatuses(
  blueprint: CareerBlueprint,
  state: JourneyState,
): ChapterStatus[] {
  const quizDone = isQuizComplete(blueprint, state.quizAnswers);
  const strengthsDone = state.strengths.length >= 3;
  // Mục 02: xem >= 3 mốc giờ, chọn >= 1 môi trường, chấm xong >= 1 đĩa.
  const chapter2Done =
    (state.timelineViewed?.length ?? 0) >= 3 &&
    state.favoriteEnvironments.length >= 1 &&
    Object.keys(state.kitchen).length >= 1;
  const skillsRatedAll =
    blueprint.skills.length > 0 &&
    blueprint.skills.every((s) => state.skills[s.id] !== undefined);
  const skillsDone = skillsRatedAll && state.skillsConfirmed === true;
  const planDone =
    state.plan.goal3Months.trim().length > 0 &&
    state.plan.smallStep.trim().length > 0 &&
    state.plan.shareWith.trim().length > 0;

  const doneById: Record<string, boolean> = {
    "chapter-1": quizDone && strengthsDone,
    "chapter-2": chapter2Done,
    "chapter-3": skillsDone,
    "chapter-4": state.routeId !== null,
    "chapter-5": planDone,
  };

  return blueprint.chapters.map((chapter) => ({
    ...chapter,
    done: doneById[chapter.id] ?? false,
  }));
}

export function countCompletedChapters(
  blueprint: CareerBlueprint,
  state: JourneyState,
): number {
  return getChapterStatuses(blueprint, state).filter((c) => c.done).length;
}

/* ---------------- Chấm sao mini-game kiểm duyệt (hàm thuần, có unit test) ---------------- */

export interface InspectionScoreInput {
  outcome: "faulty" | "good";
  totalFaults: number;
  foundFaultCount: number;
  /** Số lần chạm vào vùng ổn / dòng phiếu ổn. */
  falseTaps: number;
  decision: "pass" | "return" | "timeout";
}

export interface InspectionScore {
  stars: number;
  /** "pass" = CHO RA MÓN · "return" = TRẢ LẠI BẾP · null = không đóng dấu (hết giờ). */
  stamp: "pass" | "return" | null;
  /** Quyết định có đúng không (timeout luôn false). */
  passed: boolean;
}

/**
 * Luật chấm sao:
 * - Đĩa lỗi: tìm đủ lỗi + trả lại = 5★ (mỗi chạm sai −1★, sàn 3★);
 *   trả lại khi chưa tìm đủ lỗi = 3★; cho ra món = 1★.
 * - Đĩa đạt: cho ra món = 5★ (mỗi chạm sai −1★, sàn 3★); trả lại = 2★.
 * - Hết giờ: 1★, hiện đáp án, không tự đóng dấu.
 */
export function scoreInspectionDish(input: InspectionScoreInput): InspectionScore {
  const clampedFalse = Math.max(0, Math.floor(input.falseTaps));

  if (input.decision === "timeout") {
    return { stars: 1, stamp: null, passed: false };
  }

  if (input.outcome === "faulty") {
    if (input.decision === "pass") {
      return { stars: 1, stamp: "pass", passed: false };
    }
    const foundAll =
      input.totalFaults > 0 && input.foundFaultCount >= input.totalFaults;
    if (foundAll) {
      return {
        stars: Math.max(3, 5 - clampedFalse),
        stamp: "return",
        passed: true,
      };
    }
    return { stars: 3, stamp: "return", passed: true };
  }

  // outcome === "good"
  if (input.decision === "return") {
    return { stars: 2, stamp: "return", passed: false };
  }
  return {
    stars: Math.max(3, 5 - clampedFalse),
    stamp: "pass",
    passed: true,
  };
}
