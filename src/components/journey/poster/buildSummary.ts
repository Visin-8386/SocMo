import type { CareerBlueprint, JourneyState } from "@/types/career";
import {
  computeArchetype,
  countCompletedChapters,
  countRatedSkills,
  getPrioritySkills,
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

  // Mục 01
  const archetype = computeArchetype(blueprint, state.quizAnswers);
  const strengthNames = blueprint.strengths
    .filter((s) => state.strengths.includes(s.id))
    .map((s) => s.label);
  const line1Parts: string[] = [];
  if (archetype) line1Parts.push(archetype.title);
  if (strengthNames.length > 0) line1Parts.push(`Điểm mạnh: ${strengthNames.join(", ")}`);
  const line1 = line1Parts.length > 0 ? line1Parts.join(" · ") : fallback(chapter(0)?.no ?? "01");

  // Mục 02
  const envNames = blueprint.environments
    .filter((e) => state.favoriteEnvironments.includes(e.id))
    .map((e) => e.title);
  const kitchenEntries = Object.values(state.kitchen);
  const avgStars =
    kitchenEntries.length > 0
      ? (kitchenEntries.reduce((sum, r) => sum + r.stars, 0) / kitchenEntries.length).toFixed(1)
      : null;
  const line2Parts: string[] = [];
  if (envNames.length > 0) line2Parts.push(`Môi trường yêu thích: ${envNames.join(", ")}`);
  if (avgStars) {
    line2Parts.push(
      `${blueprint.ui.inspectionTitle}: đã kiểm duyệt ${kitchenEntries.length} lượt · trung bình ${avgStars}★`,
    );
  }
  const line2 = line2Parts.length > 0 ? line2Parts.join(" · ") : fallback(chapter(1)?.no ?? "02");

  // Mục 03 (bản đồ tương lai — đứng trước hành trang)
  const route = blueprint.routes.find((r) => r.id === state.routeId);
  const ladder = blueprint.ladder.find((l) => l.id === state.ladderId);
  const line3Parts: string[] = [];
  if (route) line3Parts.push(route.title);
  if (ladder) line3Parts.push(`Bậc thang hướng tới: ${ladder.title}`);
  const line3 = line3Parts.length > 0 ? line3Parts.join(" · ") : fallback(chapter(2)?.no ?? "03");

  // Mục 04 (hành trang): chưa chấm kỹ năng nào thì không giả định "ưu tiên rèn" từ dữ liệu gợi ý.
  const ratedSkills = countRatedSkills(blueprint, state.skills);
  const percent = skillReadinessPercent(blueprint, state.skills);
  const priorities = ratedSkills > 0 ? getPrioritySkills(blueprint, state.skills) : [];
  const line4 =
    priorities.length > 0
      ? `Sẵn sàng ${percent}% · Ưu tiên rèn trước: ${priorities.map((p) => p.label).join(", ")}`
      : fallback(chapter(3)?.no ?? "04");

  // Mục 05
  const sevenDone = blueprint.sevenDays.filter((t) => state.sevenDays[t.id]?.done).length;
  const line5Parts: string[] = [];
  if (clean(state.plan.goal3Months)) line5Parts.push(`Mục tiêu 3 tháng: ${clean(state.plan.goal3Months)}`);
  if (clean(state.plan.smallStep)) line5Parts.push(`Bước nhỏ tuần này: ${clean(state.plan.smallStep)}`);
  if (clean(state.plan.shareWith)) line5Parts.push(`Sẽ chia sẻ với: ${clean(state.plan.shareWith)}`);
  if (sevenDone > 0) line5Parts.push(`Thử thách 7 ngày: ${sevenDone}/${blueprint.sevenDays.length} ngày`);
  const line5 = line5Parts.length > 0 ? line5Parts.join(" · ") : fallback(chapter(4)?.no ?? "05");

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
