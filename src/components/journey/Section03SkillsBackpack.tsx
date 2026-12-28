"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Backpack, BriefcaseBusiness, GraduationCap, Users } from "lucide-react";
import type { CareerBlueprint, SkillLevel } from "@/types/career";
import { useRouter } from "next/navigation";
import { getPrioritySkills, skillReadinessPercent } from "@/lib/scoring";
import { MaskReveal } from "@/components/ui/MaskReveal";
import { useJourney } from "@/components/layout/JourneyShell";
import { sound } from "@/lib/sound";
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
  "group-foundation": "#B45309",
  "group-craft": "#C2410C",
  "group-soft": "#3F6212",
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
  const pocketFor = (groupId: string) =>
    GROUP_COLORS[groupId] && activeGroupId === groupId ? GROUP_COLORS[groupId] : "#E6DDD0";
  const fillFor = (groupId: string) =>
    activeGroupId === groupId ? `${GROUP_COLORS[groupId]}26` : "transparent";

  const groupCenters: Record<string, number> = {
    "group-foundation": 92,
    "group-craft": 160,
    "group-soft": 228,
  };
  const labelColorFor = (groupId: string) => {
    if (activeGroupId !== groupId) return "#57534E";
    return GROUP_COLORS[groupId] === "#B45309"
      ? "#92400E"
      : GROUP_COLORS[groupId] === "#3F6212"
        ? "#365314"
        : "#9A3412";
  };

  return (
    <svg
      viewBox="0 0 320 316"
      className="mx-auto h-auto w-full max-w-[330px]"
      role="img"
      aria-label={`${blueprint.ui.backpackLabel} 3 ngăn. Đang mở ngăn ${blueprint.skillGroups.find((g) => g.id === activeGroupId)?.title ?? ""}. Đã sẵn sàng ${percent} phần trăm.`}
    >
      {/* Quai xách */}
      <path d="M128 56 C128 28 192 28 192 56" fill="none" stroke="#1C1917" strokeWidth="3" strokeLinecap="round" />
      {/* Thân balo */}
      <rect x="58" y="54" width="204" height="190" rx="24" fill="#FAF7F2" stroke="#1C1917" strokeWidth="1.8" />
      {/* Nắp balo */}
      <path d="M58 96 C58 68 92 54 160 54 C228 54 262 68 262 96 Z" fill="#F3EDE2" stroke="#1C1917" strokeWidth="1.8" />
      <line x1="58" y1="96" x2="262" y2="96" stroke="#1C1917" strokeWidth="1.8" />
      {/* Đường chỉ khâu trang trí */}
      <rect x="67" y="105" width="186" height="130" rx="17" fill="none" stroke="#D8C9AE" strokeWidth="1.2" strokeDasharray="4 4" />
      {/* Ngăn trái — Kiến thức nền tảng (cuốn sách) */}
      <path d="M58 96 L126 96 L126 244 L84 244 C69 244 58 233 58 218 Z" fill={fillFor("group-foundation")} stroke={pocketFor("group-foundation")} strokeWidth="2" />
      <g stroke="#4A4238" strokeWidth="1.7" strokeLinecap="round" fill="none">
        <rect x="76" y="148" width="34" height="44" rx="4" fill="#FFFFFF" fillOpacity="0.55" />
        <path d="M84 148 L84 192" stroke={GROUP_COLORS["group-foundation"]} strokeWidth="2" />
        <path d="M90 162 L102 162 M90 172 L102 172 M90 182 L99 182" strokeWidth="1.4" />
      </g>
      {/* Ngăn giữa — Chuyên môn (nĩa, muỗng, dao) */}
      <rect x="126" y="96" width="68" height="148" fill={fillFor("group-craft")} stroke={pocketFor("group-craft")} strokeWidth="2" />
      <g stroke="#4A4238" strokeWidth="1.7" strokeLinecap="round" fill="none">
        {/* Nĩa */}
        <path d="M140 148 L140 162 M146 148 L146 162 M152 148 L152 162" />
        <path d="M140 162 C140 170 152 170 152 162" />
        <path d="M146 170 L146 204" />
        {/* Muỗng */}
        <ellipse cx="168" cy="158" rx="7" ry="10" fill="#FFFFFF" fillOpacity="0.55" />
        <path d="M168 168 L168 204" />
        {/* Dao */}
        <path d="M184 148 C190 158 190 176 184 188 L184 204" />
        <path d="M184 188 L184 204" strokeWidth="3" />
      </g>
      {/* Ngăn phải — Kỹ năng mềm (hai người bạn) */}
      <path d="M262 96 L194 96 L194 244 L236 244 C251 244 262 233 262 218 Z" fill={fillFor("group-soft")} stroke={pocketFor("group-soft")} strokeWidth="2" />
      <g stroke="#4A4238" strokeWidth="1.7" strokeLinecap="round" fill="none">
        <circle cx="216" cy="162" r="9" fill="#FFFFFF" fillOpacity="0.55" />
        <path d="M202 196 C206 182 226 182 230 196" />
        <circle cx="240" cy="170" r="7" fill="#FFFFFF" fillOpacity="0.55" />
        <path d="M228 202 C232 190 250 190 254 202" />
      </g>
      {/* Khóa kéo */}
      <circle cx="160" cy="96" r="5" fill="#C2410C" stroke="#FAF7F2" strokeWidth="1.5" />
      <path d="M160 101 L160 112" stroke="#C2410C" strokeWidth="2" strokeLinecap="round" />
      {/* Nhãn 3 ngăn đặt DƯỚI balo cho hết chồng chữ */}
      {blueprint.skillGroups.map((group) => {
        const cx = groupCenters[group.id] ?? 160;
        const isActive = group.id === activeGroupId;
        return (
          <g key={group.id}>
            <line x1={cx} y1="246" x2={cx} y2="258" stroke={pocketFor(group.id)} strokeWidth="1.6" />
            <text
              x={cx}
              y="274"
              textAnchor="middle"
              fontSize="10.5"
              fontWeight={isActive ? 600 : 400}
              fill={labelColorFor(group.id)}
              style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.05em" }}
            >
              {group.shortTitle.toUpperCase()}
            </text>
          </g>
        );
      })}
      {/* Thanh % sẵn sàng */}
      <rect x="70" y="288" width="180" height="8" rx="4" fill="#E6DDD0" />
      <rect x="70" y="288" width={Math.max(0, Math.min(180, (180 * percent) / 100))} height="8" rx="4" fill="#C2410C" />
    </svg>
  );
}

export function Section03SkillsBackpack() {
  const { blueprint, state, onSkillLevel, onConfirmSkills } = useJourney();
  const router = useRouter();
  const nextRoute =
    blueprint.chapters.find((c) => c.id === "chapter-4")?.route ?? "/muc-04-ban-do-tuong-lai";
  const [activeGroupId, setActiveGroupId] = useState(blueprint.skillGroups[0]?.id ?? "");
  const activeGroup = blueprint.skillGroups.find((g) => g.id === activeGroupId) ?? blueprint.skillGroups[0];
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
      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-accent">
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
        Bỏ một ngăn trống cũng không sao — đầu bếp giỏi là người biết mình còn thiếu gì để mang theo trên đường đi tiếp.
      </p>
    </div>
  );

  return (
    <section id="muc-03" data-perch data-perch-side="right" className="scroll-mt-20 bg-paper" aria-labelledby="muc-03-title">
      <div className="relative mx-auto w-full max-w-wide px-4 py-14 sm:px-5 lg:px-8 lg:py-20">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[3%] top-5 select-none font-display text-[5.5rem] font-medium leading-none text-ink/[0.05] lg:text-[7.5rem]"
        >
          03
        </span>
        <header className="max-w-[76ch]">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent">
            03 / Trang bị hành trang
          </p>
          <h2
            id="muc-03-title"
            className="mt-4 font-display text-[clamp(1.9rem,5vw,3.2rem)] font-medium leading-[1.12] text-ink lg:leading-[1.08]"
          >
            <MaskReveal lines={["Đóng gói", "hành trang của bạn"]} accentIndex={1} accentClassName="text-accent italic" inView />
          </h2>
          <p className="mt-4 max-w-[62ch] text-[15.5px] leading-[1.65] text-ink-muted sm:text-base">
            Mười hai kỹ năng nền của nghề đầu bếp, xếp trong balo ba ngăn. Hãy trung thực với từng ô:
            chưa biết là chưa biết, đang tập là đang tập — xếp đúng ngăn mới mang theo được.
          </p>
        </header>

        {/* Dưới 1024px: balo gọn trên đầu tab */}
        <div className="mt-8 lg:hidden">{backpackSummary}</div>

        <div data-perch data-perch-side="left" className="mt-8 grid items-start gap-8 lg:mt-10 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-10">
          {/* >=1024px: cột trái sticky */}
          <div className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100svh-7rem)] lg:overflow-y-auto lg:pr-1">
            {backpackSummary}
          </div>

          <div className="min-w-0">
            {/* Tabs 3 ngăn */}
            <div
              role="tablist"
              aria-label="Ba ngăn kỹ năng"
              className="flex gap-1 border-b border-hairline pb-px"
            >
              {blueprint.skillGroups.map((group) => {
                const Icon = GROUP_ICONS[group.id as keyof typeof GROUP_ICONS] ?? Backpack;
                const isActive = group.id === activeGroupId;
                const groupSkills = blueprint.skills.filter((s) => s.groupId === group.id);
                const groupRated = groupSkills.filter((s) => state.skills[s.id] !== undefined).length;
                return (
                  <button
                    key={group.id}
                    type="button"
                    role="tab"
                    id={`tab-${group.id}`}
                    aria-selected={isActive}
                    aria-controls={`panel-${group.id}`}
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
                    <span className="hidden font-mono text-[11px] text-ink-muted min-[480px]:inline">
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
              data-perch
              data-perch-side="right"
              data-perch-mode="peek"
              className="relative z-[5] mt-6 rounded-3xl border border-hairline bg-linen p-5 sm:p-6"
              aria-live="polite"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">
                Ghi vào sổ tay · Ưu tiên rèn trước
              </p>
              <h3 className="mt-2 font-display text-xl font-medium leading-snug text-ink">
                Hai kỹ năng đầu tiên nên mang theo luyện tập
              </h3>
              <ol className="mt-4 grid gap-3 sm:grid-cols-2">
                {priorities.map((priority, index) => (
                  <li key={priority.skillId} className="rounded-2xl border border-hairline bg-paper p-4">
                    <span className="font-mono text-[11px] tracking-[0.12em] text-accent">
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
                Không cần giỏi cả mười hai kỹ năng cùng lúc. Trưởng thành nghề nghiệp đến từ việc
                chinh phục từng kỹ năng một, bắt đầu từ hai kỹ năng còn yếu nhất này.
              </p>
              {priorities.length > 0 && priorities.every((p) => p.level === 3) ? (
                <p className="mt-3 rounded-2xl border border-herb/40 bg-[#EAF0E4] p-4 text-sm leading-relaxed text-ink">
                  Cả mười hai kỹ năng đều ở mức “Khá tự tin” — tuyệt vời. Lúc này hai ô trên là gợi ý
                  hướng nâng cao: hãy đào sâu một kỹ năng yêu thích nhất và bắt đầu giúp đỡ bạn bè cùng tập.
                </p>
              ) : null}

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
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
