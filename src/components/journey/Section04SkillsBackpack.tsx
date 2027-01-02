"use client";

import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Backpack, BriefcaseBusiness, GraduationCap, Users } from "lucide-react";
import type { CareerBlueprint, SkillLevel } from "@/types/career";
import { useRouter } from "next/navigation";
import { getPrioritySkills, skillReadinessPercent } from "@/lib/scoring";
import { IslandChapterBanner } from "./sky/IslandChapterBanner";
import { useJourney } from "@/components/layout/JourneyShell";
import { sound } from "@/lib/sound";
import { withBasePath } from "@/lib/base-path";
import { cn } from "@/lib/utils";

export const SKILL_LEVEL_META: Record<
  SkillLevel,
  { short: string; label: string; pillClass: string; dotClass: string }
> = {
  1: {
    short: "1",
    label: "Chưa biết",
    pillClass: "border-[#9A3412] bg-[#FDECE6] text-[#9A3412]",
    dotClass: "bg-[#9A3412]",
  },
  2: {
    short: "2",
    label: "Đang tập",
    pillClass: "border-[#92400E] bg-[#FEF3DC] text-[#92400E]",
    dotClass: "bg-[#92400E]",
  },
  3: {
    short: "3",
    label: "Khá tự tin",
    pillClass: "border-[#3F6212] bg-[#EAF0E4] text-[#3F6212]",
    dotClass: "bg-[#365314]",
  },
};

const GROUP_ICONS = {
  "group-foundation": GraduationCap,
  "group-craft": BriefcaseBusiness,
  "group-soft": Users,
} as const;

const GROUP_COLORS: Record<string, string> = {
  "group-foundation": "#B96A0A",
  "group-craft": "#C85A0A",
  "group-soft": "#2F7D32",
};

function BackpackSvg({
  blueprint,
  activeGroupId,
  percent,
}: {
  blueprint: CareerBlueprint;
  activeGroupId: string;
  percent: number;
}) {
  const LABEL_COLORS: Record<string, string> = {
    "group-foundation": "#7A4104",
    "group-craft": "#8C3704",
    "group-soft": "#1E561F",
  };

  // Ba ngăn trên ảnh balo (toạ độ % theo khung ảnh 507×525).
  const POCKETS = [
    { id: "group-foundation", left: 12.6, width: 21.6 },
    { id: "group-craft", left: 34.7, width: 29.8 },
    { id: "group-soft", left: 65.2, width: 22 },
  ];

  return (
    <div
      className="mx-auto w-full max-w-[330px]"
      role="img"
      aria-label={`${blueprint.ui.backpackLabel} 3 ngăn. Đang mở ngăn ${blueprint.skillGroups.find((g) => g.id === activeGroupId)?.title ?? ""}. Đã sẵn sàng ${percent} phần trăm.`}
    >
      <div className="relative overflow-hidden rounded-[26px] border border-hairline bg-[#F4EBDD]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={withBasePath("/media/backpack.webp")}
          alt=""
          aria-hidden="true"
          className="block h-auto w-full"
          loading="lazy"
        />
        {POCKETS.map((pocket) => {
          const isActive = pocket.id === activeGroupId;
          const color = GROUP_COLORS[pocket.id] ?? "#C85A0A";
          return (
            <span
              key={pocket.id}
              aria-hidden="true"
              className="absolute rounded-[14px] transition-all duration-300"
              style={{
                left: `${pocket.left}%`,
                top: "52.5%",
                width: `${pocket.width}%`,
                height: "36.5%",
                border: `2px solid ${isActive ? color : "transparent"}`,
                backgroundColor: isActive ? `${color}1F` : "transparent",
                boxShadow: isActive ? `0 0 0 4px ${color}22` : "none",
              }}
            />
          );
        })}
      </div>
      {/* Nhãn 3 ngăn đặt dưới ảnh balo, căn theo tâm từng ngăn */}
      <div className="relative mt-2 h-4">
        {POCKETS.map((pocket) => {
          const group = blueprint.skillGroups.find((g) => g.id === pocket.id);
          if (!group) return null;
          const isActive = group.id === activeGroupId;
          return (
            <span
              key={group.id}
              className="absolute top-0 -translate-x-1/2 whitespace-nowrap font-mono text-[12px] uppercase tracking-[0.05em] transition-colors"
              style={{
                left: `${pocket.left + pocket.width / 2}%`,
                color: isActive ? (LABEL_COLORS[group.id] ?? "#8C3704") : "#446B87",
                fontWeight: isActive ? 600 : 400,
              }}
            >
              {group.shortTitle}
            </span>
          );
        })}
      </div>
      {/* Thanh % sẵn sàng */}
      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#C8E3F5]">
        <div
          className="h-full rounded-full bg-[#A94405] transition-[width] duration-500"
          style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
        />
      </div>
    </div>
  );
}

export function Section04SkillsBackpack() {
  const { blueprint, state, onSkillLevel, onConfirmSkills } = useJourney();
  const router = useRouter();
  const nextRoute =
    blueprint.chapters.find((c) => c.id === "chapter-5")?.route ?? "/muc-05-hanh-dong";
  const [activeGroupId, setActiveGroupId] = useState(blueprint.skillGroups[0]?.id ?? "");
  const groupTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeGroup = blueprint.skillGroups.find((g) => g.id === activeGroupId) ?? blueprint.skillGroups[0];
  const onGroupTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!delta && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const total = blueprint.skillGroups.length;
    const next = e.key === "Home" ? 0 : e.key === "End" ? total - 1 : (index + delta + total) % total;
    const group = blueprint.skillGroups[next];
    if (!group) return;
    setActiveGroupId(group.id);
    groupTabRefs.current[next]?.focus();
  };
  const percent = skillReadinessPercent(blueprint, state.skills);
  const priorities = useMemo(
    () => getPrioritySkills(blueprint, state.skills),
    [blueprint, state.skills],
  );
  const ratedCount = blueprint.skills.filter((s) => state.skills[s.id] !== undefined).length;
  const allRated = ratedCount === blueprint.skills.length;

  const levelWord = (level: SkillLevel | 0) =>
    level === 0 ? "chưa xếp mức" : SKILL_LEVEL_META[level].label.toLowerCase();

  const backpackSummary = (
    <div className="rounded-3xl border border-hairline bg-linen/70 p-5 sm:p-6">
      <div className="flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.12em] text-accent">
        <Backpack className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        {blueprint.ui.backpackLabel} của em
      </div>
      <div className="mt-4">
        <BackpackSvg blueprint={blueprint} activeGroupId={activeGroupId} percent={percent} />
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div>
          <p className="font-display text-4xl font-medium leading-none text-ink">{percent}%</p>
          <p className="mt-1 text-sm text-ink-muted">đã sẵn sàng ({ratedCount}/{blueprint.skills.length} kỹ năng)</p>
        </div>
        <p className="max-w-[18ch] text-right text-[13px] leading-snug text-ink-muted">
          Đang mở: <span className="font-medium text-ink">{activeGroup?.shortTitle}</span>
        </p>
      </div>
      <p className="mt-4 border-t border-hairline pt-3 text-[13px] leading-relaxed text-ink-muted">
        Ngăn nào chưa có kỹ năng thì cứ để trống, sau này tập thêm rồi điền vào.
      </p>
    </div>
  );

  return (
    <section id="muc-04" className="sky-chapter island-theme-khung-long scroll-mt-20 bg-paper" aria-labelledby="muc-04-title">
      <IslandChapterBanner
        no="04"
        kicker="ĐẢO 04 · TRANG BỊ HÀNH TRANG"
        title="Đóng gói hành trang của bạn"
        lead="12 kỹ năng nền của nghề đầu bếp, chia vào 3 ngăn. Đánh giá đúng mức của mình: chưa biết, đang tập hay đã làm được."
        theme="khung-long"
        islandName="Đảo khủng long"
        titleId="muc-04-title"
      />
      <div className="relative mx-auto w-full max-w-wide px-4 py-14 sm:px-5 lg:px-8 lg:py-20">
        {/* Dưới 1024px: balo gọn trên đầu tab */}
        <div className="mt-8 lg:hidden">{backpackSummary}</div>

        <div className="mt-8 grid items-start gap-8 lg:mt-10 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-10">
          {/* >=1024px: cột trái sticky */}
          <div className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100svh-7rem)] lg:overflow-y-auto lg:pr-1">
            {backpackSummary}
          </div>

          <div className="min-w-0">
            {/* Tabs 3 ngăn */}
            <div
              role="tablist"
              aria-label="3 ngăn kỹ năng"
              className="flex gap-1 border-b border-hairline pb-px"
            >
              {blueprint.skillGroups.map((group, i) => {
                const Icon = GROUP_ICONS[group.id as keyof typeof GROUP_ICONS] ?? Backpack;
                const isActive = group.id === activeGroupId;
                const groupSkills = blueprint.skills.filter((s) => s.groupId === group.id);
                const groupRated = groupSkills.filter((s) => state.skills[s.id] !== undefined).length;
                return (
                  <button
                    ref={(el) => { groupTabRefs.current[i] = el; }}
                    key={group.id}
                    type="button"
                    role="tab"
                    id={`tab-${group.id}`}
                    aria-selected={isActive}
                    aria-controls={`panel-${group.id}`}
                    tabIndex={isActive ? 0 : -1}
                    onKeyDown={(e) => onGroupTabKeyDown(e, i)}
                    onClick={() => {
                      sound.paperRustle();
                      setActiveGroupId(group.id);
                    }}
                    className={cn(
                      "relative flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 px-2 py-2.5 text-[12.5px] font-medium transition-colors min-[420px]:gap-2 min-[420px]:px-3.5 min-[420px]:text-[13px] sm:px-4 sm:text-sm",
                      isActive ? "text-ink" : "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink",
                    )}
                  >
                    <Icon className="hidden h-4 w-4 shrink-0 min-[420px]:block" strokeWidth={1.5} aria-hidden="true" />
                    <span className="min-w-0 truncate">{group.shortTitle}</span>
                    <span className="hidden font-mono text-[12px] text-ink-muted min-[480px]:inline">
                      {groupRated}/{groupSkills.length}
                    </span>
                    {isActive ? (
                      <motion.span
                        layoutId="skills-tab-underline"
                        className="absolute inset-x-2 -bottom-px h-[2.5px] rounded-full bg-accent"
                        transition={{ type: "spring", stiffness: 360, damping: 24 }}
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {activeGroup ? (
                <motion.div
                  key={activeGroup.id}
                  role="tabpanel"
                  id={`panel-${activeGroup.id}`}
                  aria-labelledby={`tab-${activeGroup.id}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  <p className="mt-4 max-w-[62ch] text-sm leading-relaxed text-ink-muted">
                    {activeGroup.description}
                  </p>

                  <ul className="mt-2 divide-y divide-hairline">
                    {blueprint.skills
                      .filter((skill) => skill.groupId === activeGroup.id)
                      .map((skill) => {
                        const current = state.skills[skill.id];
                        return (
                          <li key={skill.id} className="py-4">
                            <div className="flex flex-col gap-3 min-[520px]:flex-row min-[520px]:items-center min-[520px]:justify-between">
                              <div className="min-w-0 max-w-[46ch]">
                                <p className="text-[15px] font-medium leading-snug text-ink">{skill.label}</p>
                                <p className="mt-0.5 text-[13px] leading-snug text-ink-muted">{skill.description}</p>
                              </div>
                              <div
                                className="flex shrink-0 flex-wrap gap-1.5"
                                role="group"
                                aria-label={`Mức độ hiện tại của kỹ năng ${skill.label}`}
                              >
                                {([1, 2, 3] as SkillLevel[]).map((level) => {
                                  const meta = SKILL_LEVEL_META[level];
                                  const selected = current === level;
                                  return (
                                    <button
                                      key={level}
                                      type="button"
                                      aria-pressed={selected}
                                      onClick={() => {
                                        sound.softTick();
                                        onSkillLevel(skill.id, level);
                                      }}
                                      className={cn(
                                        "flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-all active:scale-[0.98]",
                                        selected
                                          ? meta.pillClass
                                          : "border-control bg-paper text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:border-ink",
                                      )}
                                    >
                                      <span className={cn("h-1.5 w-1.5 rounded-full", selected ? meta.dotClass : "bg-ink-faint")} aria-hidden="true" />
                                      {meta.short} · {meta.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                </ul>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {/* Hộp tóm tắt 2 kỹ năng ưu tiên */}
            <div
              className="relative z-[5] mt-6 rounded-3xl border border-hairline bg-linen p-5 sm:p-6"
              aria-live="polite"
            >
              <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-accent-deep">
                Ghi vào sổ tay · Ưu tiên rèn trước
              </p>
              <h2 className="mt-2 font-display text-xl font-medium leading-snug text-ink">
                2 kỹ năng đầu tiên nên mang theo luyện tập
              </h2>
              <ol className="mt-4 grid gap-3 sm:grid-cols-2">
                {priorities.map((priority, index) => (
                  <li key={priority.skillId} className="rounded-2xl border border-hairline bg-paper p-4">
                    <span className="font-mono text-[12px] tracking-[0.12em] text-accent">
                      ƯU TIÊN {String(index + 1).padStart(2, "0")}
                    </span>
                    <p className="mt-1.5 font-medium leading-snug text-ink">{priority.label}</p>
                    <p className="mt-1 text-[13px] text-ink-muted">
                      Hiện tại: <span className="font-medium text-ink">{levelWord(priority.level)}</span>
                    </p>
                  </li>
                ))}
              </ol>
              <p className="mt-4 max-w-[62ch] text-sm leading-relaxed text-ink-muted">
                Không cần giỏi hết 12 kỹ năng ngay. Chọn 2 kỹ năng còn yếu nhất để luyện trước.
              </p>
              {priorities.length > 0 && priorities.every((p) => p.level === 3) ? (
                <p className="mt-3 rounded-2xl border border-herb/40 bg-[#EAF0E4] p-4 text-sm leading-relaxed text-ink">
                  Cả 12 kỹ năng đều ở mức “Khá tự tin”. 2 ô trên là gợi ý nâng cao:
                  chọn một kỹ năng thích nhất để luyện sâu hơn, rồi giúp bạn mình tập cùng.
                </p>
              ) : null}

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-ink-muted">
                  Đã xếp {ratedCount}/{blueprint.skills.length} kỹ năng
                </p>
                <button
                  type="button"
                  disabled={!allRated}
                  onClick={() => {
                    onConfirmSkills();
                    sound.passBell();
                    router.push(nextRoute);
                  }}
                  className={cn(
                    "flex min-h-[52px] items-center justify-center gap-2 rounded-full px-7 text-base font-medium transition-all active:scale-[0.98]",
                    allRated
                      ? "bg-accent text-paper [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-hover"
                      : "cursor-not-allowed border border-control bg-paper text-ink-faint",
                  )}
                >
                  {blueprint.ui.skillsCompleteCta}
                  <ArrowRight className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
              {!allRated ? (
                <p className="mt-2 text-[13px] text-ink-muted sm:text-right">
                  Hãy chọn mức cho cả {blueprint.skills.length} kỹ năng để balo được đóng gọn.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
