"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { BadgeCheck, Check, Info } from "lucide-react";
import type { RouteFilterId, StickyNote } from "@/types/career";
import { MaskReveal } from "@/components/ui/MaskReveal";
import { useJourney } from "@/components/layout/JourneyShell";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";

const NOTE_ROTATIONS = ["sm:rotate-[1.5deg]", "sm:-rotate-[1deg]", "sm:rotate-[1deg]"] as const;
const NOTE_TONES: Record<StickyNote["tone"], string> = {
  honey: "border-honey/40 bg-[#FEF3DC]",
  herb: "border-herb/40 bg-[#EAF0E4]",
  accent: "border-accent/40 bg-[#FDECE6]",
};
const NOTE_TAPE_TONES: Record<StickyNote["tone"], string> = {
  honey: "bg-honey/25",
  herb: "bg-herb/25",
  accent: "bg-accent/20",
};

export function Section04FutureMap() {
  const { blueprint, state, onSelectRoute, onSelectLadder, onToggleNote } = useJourney();
  const [filter, setFilter] = useState<RouteFilterId>("all");
  const ladderRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ladderRef,
    offset: ["start end", "end start"],
  });
  const lineScaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });

  const visibleRoutes = useMemo(
    () =>
      filter === "all"
        ? blueprint.routes
        : blueprint.routes.filter((route) => route.filter === filter),
    [blueprint.routes, filter],
  );

  const activeLadder =
    blueprint.ladder.find((step) => step.id === state.ladderId) ?? blueprint.ladder[0];

  return (
    <section id="muc-04" data-perch data-perch-side="right" className="dot-grid scroll-mt-20 bg-linen text-ink" aria-labelledby="muc-04-title">
      <div className="relative mx-auto w-full max-w-wide px-4 py-14 sm:px-5 lg:px-8 lg:py-20">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[3%] top-5 select-none font-display text-[5.5rem] font-medium leading-none text-ink/[0.05] lg:text-[7.5rem]"
        >
          04
        </span>
        <header className="max-w-[76ch]">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">
            04 / Vẽ bản đồ tương lai
          </p>
          <h2
            id="muc-04-title"
            className="mt-4 font-display text-[clamp(1.9rem,5vw,3.2rem)] font-medium leading-[1.12] lg:leading-[1.08]"
          >
            <MaskReveal lines={["Vẽ bản đồ", "đi từ lớp 9"]} accentIndex={1} accentClassName="text-accent italic" inView />
          </h2>
          <p className="mt-4 max-w-[62ch] text-[15.5px] leading-[1.65] text-ink-muted sm:text-base">
            Ba lối đi thật sau THCS, năm bậc thang sự nghiệp và cách mở lời với bố mẹ.
            Không có lối nào đúng cho tất cả — chỉ có lối hợp với hoàn cảnh và quyết tâm của riêng em.
          </p>
        </header>

        {/* 4.1 Lộ trình */}
        <h3 className="mt-12 font-display text-2xl font-medium">
          4.1 <span className="italic text-accent">Ba lối đi</span> sau THCS
        </h3>

        <div
          className="mt-5 flex flex-wrap gap-1.5"
          role="group"
          aria-label="Lọc lộ trình theo ưu tiên"
        >
          {blueprint.routeFilters.map((routeFilter) => {
            const selected = filter === routeFilter.id;
            return (
              <button
                key={routeFilter.id}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  sound.softTick();
                  setFilter(routeFilter.id);
                }}
                className={cn(
                  "relative flex min-h-11 items-center rounded-full px-4 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors",
                  selected ? "text-paper" : "border border-control bg-paper text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:border-ink",
                )}
              >
                {selected ? (
                  <motion.span
                    layoutId="route-filter-pill"
                    className="absolute inset-0 rounded-full bg-accent"
                    transition={{ type: "spring", stiffness: 360, damping: 24 }}
                    aria-hidden="true"
                  />
                ) : null}
                <span className="relative">{routeFilter.label}</span>
              </button>
            );
          })}
        </div>

        <div data-perch data-perch-side="left" data-perch-mode="peek" className="relative z-[5] mt-5 grid gap-4 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {visibleRoutes.map((route) => {
              const selected = state.routeId === route.id;
              return (
                <motion.article
                  key={route.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    "relative flex flex-col rounded-3xl border-2 bg-paper p-6 transition-colors",
                    selected
                      ? "border-accent shadow-[0_22px_50px_-30px_rgba(194,65,12,0.55)]"
                      : "border-hairline",
                  )}
                >
                  {selected ? (
                    <span className="absolute -top-3 right-5 flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-paper">
                      <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                      Đã chọn
                    </span>
                  ) : null}
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">
                    {route.duration}
                  </p>
                  <h4 className="mt-2 font-display text-[22px] font-medium leading-tight text-ink">
                    {route.title}
                  </h4>
                  <p className="mt-1 text-[13px] font-medium text-ink-muted">{route.costLabel}</p>
                  <p className="mt-3 flex-1 text-[14.5px] leading-[1.65] text-ink-muted">{route.description}</p>

                  <ul className="mt-4 space-y-1.5 border-t border-hairline pt-4">
                    {route.pros.map((pro) => (
                      <li key={pro} className="flex items-start gap-2 text-[13.5px] leading-snug text-ink">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-herb" strokeWidth={2} aria-hidden="true" />
                        <span>{pro}</span>
                      </li>
                    ))}
                  </ul>

                  <p className="mt-4 rounded-2xl bg-linen px-4 py-3 text-[13px] leading-relaxed text-ink">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent-deep">Lưu ý: </span>
                    {route.watchOut}
                  </p>

                  {route.sources && route.sources.length > 0 ? (
                    <div className="mt-3 space-y-1.5">
                      {route.sources.map((source) => (
                        <p key={source.statement} className="flex items-start gap-1.5 text-[11.5px] leading-snug text-ink-muted">
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-honey-deep" strokeWidth={1.5} aria-hidden="true" />
                          <span>
                            {source.sourceName}
                            {source.needsReview ? " · Cần giáo viên/phụ huynh duyệt thông tin này" : ""}
                            {source.sourceUrl ? (
                              <>
                                {" · "}
                                <a
                                  href={source.sourceUrl}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                  className="font-medium text-accent-deep underline underline-offset-2"
                                >
                                  Xem nguồn
                                </a>
                              </>
                            ) : null}
                          </span>
                        </p>
                      ))}
                    </div>
                  ) : null}

                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      sound.softTick();
                      onSelectRoute(route.id);
                    }}
                    className={cn(
                      "mt-5 flex min-h-[52px] w-full items-center justify-center rounded-full px-5 text-[15px] font-medium transition-all active:scale-[0.98]",
                      selected
                        ? "bg-accent text-paper [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-hover"
                        : "border border-control text-ink [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent-deep",
                    )}
                  >
                    {selected ? "Đang chọn lối đi này" : "Chọn lối đi này"}
                  </button>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>

        {/* 4.2 Bậc thang sự nghiệp */}
        <h3 className="mt-16 font-display text-2xl font-medium">
          4.2 <span className="italic text-accent">Năm bậc thang</span> sự nghiệp
        </h3>
        <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-ink-muted">
          Chạm từng bậc để xem vai trò và khoảng thời gian ước tính. Đây là khung tham khảo
          của ngành, không phải cam kết thời gian cho bất kỳ cá nhân nào.
        </p>

        <div ref={ladderRef} className="mt-7">
          {/* Desktop: ngang */}
          <div className="relative hidden lg:block">
            <div className="absolute left-0 right-0 top-[26px] h-[3px]" aria-hidden="true">
              <div className="absolute inset-0 border-t-2 border-dashed border-ink-faint/60" />
              <motion.div
                className="absolute inset-0 origin-left border-t-2 border-accent"
                style={{ scaleX: lineScaleX }}
              />
            </div>
            <ol className="relative grid grid-cols-5 gap-2">
              {blueprint.ladder.map((step) => {
                const selected = activeLadder?.id === step.id;
                return (
                  <li key={step.id}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        sound.softTick();
                        onSelectLadder(step.id);
                      }}
                      className="group flex min-h-11 w-full flex-col items-center px-2 text-center"
                    >
                      <span
                        className={cn(
                          "z-[2] flex h-[52px] w-[52px] items-center justify-center rounded-full border-2 font-display text-[17px] font-medium transition-all active:scale-95",
                          selected
                            ? "border-accent bg-accent text-paper"
                            : "border-control bg-paper text-ink [@media(hover:hover)_and_(pointer:fine)]:group-hover:border-accent",
                        )}
                        aria-hidden="true"
                      >
                        {step.stepNo}
                      </span>
                      <span className={cn("mt-3 text-[14px] font-medium leading-tight", selected ? "text-accent-deep" : "text-ink")}>
                        {step.title}
                      </span>
                      <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">{step.years}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Mobile/tablet: dọc */}
          <ol className="space-y-2 lg:hidden">
            {blueprint.ladder.map((step) => {
              const selected = activeLadder?.id === step.id;
              return (
                <li key={step.id}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    aria-expanded={selected}
                    onClick={() => {
                      sound.softTick();
                      onSelectLadder(step.id);
                    }}
                    className={cn(
                      "flex min-h-11 w-full items-center gap-3.5 rounded-2xl border px-4 py-3 text-left transition-all active:scale-[0.99]",
                      selected ? "border-accent bg-paper" : "border-hairline bg-paper/80",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 font-display text-[15px] font-medium",
                        selected ? "border-accent bg-accent text-paper" : "border-control text-ink",
                      )}
                      aria-hidden="true"
                    >
                      {step.stepNo}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium leading-snug text-ink">{step.title}</span>
                      <span className="block text-[12px] text-ink-muted">{step.years} · {step.role}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Chi tiết bậc đang chọn */}
          <AnimatePresence mode="wait">
            {activeLadder ? (
              <motion.article
                key={activeLadder.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                data-perch
                data-perch-side="right"
                className="mt-5 rounded-3xl border border-hairline bg-paper p-6 sm:p-7"
                aria-live="polite"
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">
                  Bậc {activeLadder.stepNo} · {activeLadder.years}
                </p>
                <h4 className="mt-2 font-display text-[24px] font-medium leading-tight text-ink">
                  {activeLadder.title}
                </h4>
                <p className="mt-1 text-sm font-medium text-ink-muted">{activeLadder.role}</p>
                <p className="mt-3 max-w-[72ch] text-[15px] leading-[1.7] text-ink-muted">
                  {activeLadder.description}
                </p>
              </motion.article>
            ) : null}
          </AnimatePresence>
        </div>

        {/* 4.3 Sticky notes */}
        <h3 className="mt-16 font-display text-2xl font-medium">
          4.3 Bí kíp nói chuyện với bố mẹ
        </h3>
        <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-ink-muted">
          Ba mẩu giấy nhớ dán trên tủ lạnh nhà mình. Đánh dấu đã đọc khi em đã nghiền ngẫm xong từng mẩu.
        </p>
        <div data-perch data-perch-side="left" data-perch-mode="peek" className="relative z-[5] mt-8 grid gap-5 sm:grid-cols-3 sm:gap-4 lg:gap-6">
          {blueprint.stickyNotes.map((note, i) => {
            const read = state.notesRead.includes(note.id);
            return (
              <article
                key={note.id}
                className={cn(
                  "relative flex flex-col rounded-md border p-5 pt-7 shadow-[0_18px_36px_-24px_rgba(28,25,23,0.45)]",
                  NOTE_TONES[note.tone],
                  NOTE_ROTATIONS[i % NOTE_ROTATIONS.length],
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 -rotate-2 rounded-[2px]",
                    NOTE_TAPE_TONES[note.tone],
                  )}
                />
                <h4 className="font-display text-[19px] font-medium leading-snug text-ink">{note.title}</h4>
                <p className="mt-2.5 flex-1 text-[14px] leading-[1.65] text-ink">{note.body}</p>
                <button
                  type="button"
                  aria-pressed={read}
                  onClick={() => {
                    sound.softTick();
                    onToggleNote(note.id);
                  }}
                  className={cn(
                    "mt-4 flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium transition-all active:scale-[0.98]",
                    read
                      ? "bg-ink text-paper"
                      : "border border-control bg-paper/70 text-ink [@media(hover:hover)_and_(pointer:fine)]:hover:border-ink",
                  )}
                >
                  <Check className={cn("h-4 w-4", !read && "text-transparent")} strokeWidth={2} aria-hidden="true" />
                  {read ? "Đã nghiền ngẫm xong" : "Đánh dấu đã đọc"}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
