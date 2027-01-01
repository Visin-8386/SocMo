import type { CareerBlueprint, JourneyState } from "@/types/career";
import {
  computeArchetype,
  countCompletedChapters,
  countRatedSkills,
  skillReadinessPercent,
} from "@/lib/scoring";
import { DEFAULT_PLAN_NAME } from "@/types/career";

export interface PosterLine {
  no: string;
  label: string;
  value: string;
}

function fallback(no: string): string {
  return `Chưa khám phá — quay lại Mục ${no}`;
}

function clean(value: string | undefined): string {
  return (value ?? "").trim();
}

/**
 * Gom dữ liệu Mục 1–5 thành các dòng hồ sơ.
 * Mục chưa làm hiển thị dòng nhắc quay lại rõ ràng — không bao giờ rỗng hay "undefined".
 */
export function buildPosterLines(
  blueprint: CareerBlueprint,
  state: JourneyState,
): PosterLine[] {
  const chapter = (index: number) => blueprint.chapters[index];
  const labels = blueprint.chapters.map((c) => c.label);

  // Mục 01: chứng chỉ chỉ ghi danh hiệu hình mẫu, ngắn như một tấm bằng.
  const archetype = computeArchetype(blueprint, state.quizAnswers);
  const line1 = archetype ? archetype.title : fallback(chapter(0)?.no ?? "01");

  // Mục 02: môi trường hợp nhất; chưa chọn thì ghi số lượt kiểm duyệt.
  const envNames = blueprint.environments
    .filter((e) => state.favoriteEnvironments.includes(e.id))
    .map((e) => e.title);
  const kitchenEntries = Object.values(state.kitchen);
  const line2 =
    envNames.length > 0
      ? envNames.join(", ")
      : kitchenEntries.length > 0
        ? `Kiểm duyệt ${kitchenEntries.length} lượt`
        : fallback(chapter(1)?.no ?? "02");

  // Mục 03 (bản đồ tương lai — đứng trước hành trang)
  const route = blueprint.routes.find((r) => r.id === state.routeId);
  const ladder = blueprint.ladder.find((l) => l.id === state.ladderId);
  const line3Parts: string[] = [];
  if (route) line3Parts.push(route.title);
  if (ladder) line3Parts.push(ladder.title);
  const line3 = line3Parts.length > 0 ? line3Parts.join(" · ") : fallback(chapter(2)?.no ?? "03");

  // Mục 04 (hành trang): chưa chấm kỹ năng nào thì không giả định mức sẵn sàng.
  const ratedSkills = countRatedSkills(blueprint, state.skills);
  const percent = skillReadinessPercent(blueprint, state.skills);
  const line4 = ratedSkills > 0 ? `Sẵn sàng ${percent}%` : fallback(chapter(3)?.no ?? "04");

  // Mục 05: chứng chỉ chỉ giữ mục tiêu 3 tháng — bước nhỏ/chia sẻ thuộc Sổ tay.
  const goal = clean(state.plan.goal3Months);
  const line5 = goal.length > 0 ? goal : fallback(chapter(4)?.no ?? "05");

  // Thứ tự dòng bám đúng thứ tự chặng trong blueprint (03 bản đồ, 04 hành trang).
  const values = [line1, line2, line3, line4, line5];
  return blueprint.chapters.map((c, i) => ({
    no: c.no,
    label: labels[i] ?? c.label,
    value: values[i] ?? fallback(c.no),
  }));
}

/** Số chặng đã hoàn thành theo đúng định nghĩa dùng chung của toàn hành trình. */
export function posterCompletion(
  blueprint: CareerBlueprint,
  state: JourneyState,
): { done: number; total: number; complete: boolean } {
  const total = blueprint.chapters.length;
  const done = countCompletedChapters(blueprint, state);
  return { done, total, complete: total > 0 && done >= total };
}

export function posterDisplayName(state: JourneyState): string {
  const name = clean(state.plan.nameClass);
  return name.length > 0 ? name : DEFAULT_PLAN_NAME;
}

export function posterReviewSources(blueprint: CareerBlueprint, state: JourneyState): string[] {
  const route = blueprint.routes.find((r) => r.id === state.routeId);
  if (!route?.sources) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const source of route.sources) {
    if (source.needsReview && !seen.has(source.sourceName)) {
      seen.add(source.sourceName);
      result.push(source.sourceName);
    }
  }
  return result;
}
