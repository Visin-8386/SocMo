"use client";

import { useEffect, useRef, useState } from "react";

import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import {
  Check,
  ChevronDown,
  Clock3,
  Heart,
  Minus,
  RotateCcw,
} from "lucide-react";
import type { EnvironmentCard } from "@/types/career";
import { useJourney } from "@/components/layout/JourneyShell";
import { EditorialImageSlot } from "@/components/ui/EditorialImageSlot";
import { MaskReveal } from "@/components/ui/MaskReveal";
import { useMediaFlags } from "@/hooks/useMediaFlags";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";

// Trạm Kiểm Duyệt Cửa Bếp bản đầy đủ (10 món, kính lúp) nhúng cùng origin qua ThePassFrame.
import { ThePassFrame } from "@/components/games/inspection/ThePassFrame";

const ENV_ART: Record<string, string> = {
  "env-fine-dining": "fine-dining",
  "env-bakery": "bakery",
  "env-school": "school",
  "env-small-eatery": "eatery",
};

function FlipEnvironmentCard({
  env,
  isFavorite,
  reducedMotion,
  onToggleFavorite,
}: {
  env: EnvironmentCard;
  isFavorite: boolean;
  reducedMotion: boolean;
  onToggleFavorite: (id: string) => boolean;
}) {
  const [flipped, setFlipped] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleFavorite = () => {
    const ok = onToggleFavorite(env.id);
    if (!ok) {
      setMessage("Em đã chọn đủ 2 môi trường rồi. Bỏ chọn một môi trường trước khi chọn môi trường này.");
      sound.softTick();
    } else {
      setMessage(null);
      sound.softTick();
    }
  };

  const frontFace = (
    <div
      className={cn(
        "flex flex-col rounded-2xl border border-hairline bg-paper text-ink shadow-[0_16px_40px_-28px_rgba(28,25,23,0.5)]",
        !reducedMotion && "[grid-area:1/1] [backface-visibility:hidden] [-webkit-backface-visibility:hidden]",
        flipped && !reducedMotion && "pointer-events-none",
      )}
      aria-hidden={!reducedMotion ? flipped : undefined}
    >
      <EditorialImageSlot
        art={ENV_ART[env.id]}
        alt={env.imageCaption}
        ratioClassName="aspect-[16/10]"
        roundedClassName="rounded-t-2xl rounded-b-none border-0"
        tone="linen"
      />
      <div className="flex flex-1 flex-col p-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">{env.subtitle}</p>
        <h4 className="mt-1.5 font-display text-[22px] font-medium leading-tight text-ink">{env.title}</h4>
        <p className="mt-2.5 flex-1 text-[14px] leading-relaxed text-ink-muted">{env.frontText}</p>
        {isFavorite ? (
          <span className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#EAF0E4] px-3 py-1.5 text-[12px] font-medium text-herb">
            <Heart className="h-3.5 w-3.5 fill-herb" strokeWidth={1.5} aria-hidden="true" />
            Môi trường em thích
          </span>
        ) : null}
        <button
          type="button"
          tabIndex={!reducedMotion && flipped ? -1 : 0}
          aria-label={`Lật xem ưu · nhược — thẻ ${env.title}`}
          aria-expanded={flipped}
          onClick={() => {
            sound.paperRustle();
            setFlipped(true);
          }}
          className="mt-4 flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-control px-4 text-sm font-medium text-ink transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent"
        >
          <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Lật xem ưu · nhược
        </button>
      </div>
    </div>
  );

  const backFace = (
    <div
      className={cn(
        "flex flex-col rounded-2xl border border-ink bg-linen p-5 text-ink",
        !reducedMotion && "[grid-area:1/1] [backface-visibility:hidden] [-webkit-backface-visibility:hidden]",
        !flipped && !reducedMotion && "pointer-events-none",
      )}
      style={!reducedMotion ? { transform: "rotateY(180deg)" } : undefined}
      aria-hidden={!reducedMotion ? !flipped : undefined}
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">{env.subtitle}</p>
      <h4 className="mt-1.5 font-display text-[22px] font-medium leading-tight text-ink">{env.title}</h4>

      <ul className="mt-4 space-y-2.5">
        {env.pros.map((pro) => (
          <li key={pro} className="flex items-start gap-2 text-[14px] leading-snug">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EAF0E4] text-herb" aria-hidden="true">
              <Check className="h-3 w-3" strokeWidth={2} />
            </span>
            <span>{pro}</span>
          </li>
        ))}
        {env.cons.map((con) => (
          <li key={con} className="flex items-start gap-2 text-[14px] leading-snug text-ink-muted">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FDECE6] text-[#9A3412]" aria-hidden="true">
              <Minus className="h-3 w-3" strokeWidth={2} />
            </span>
            <span>{con}</span>
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-5">
        {message ? (
          <p className="mb-2.5 rounded-xl border border-honey/50 bg-[#FEF3DC] px-3 py-2 text-[13px] leading-snug text-honey-deep" role="status">
            {message}
          </p>
        ) : null}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            tabIndex={!reducedMotion && !flipped ? -1 : 0}
            aria-pressed={isFavorite}
            onClick={handleFavorite}
            className={cn(
              "flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-all active:scale-[0.98]",
              isFavorite
                ? "bg-herb text-paper"
                : "border border-herb text-herb [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#EAF0E4]",
            )}
          >
            <Heart className={cn("h-4 w-4", isFavorite && "fill-paper")} strokeWidth={1.5} aria-hidden="true" />
            {isFavorite ? "Đã chọn môi trường này" : "Mình thích môi trường này"}
          </button>
          <button
            type="button"
            tabIndex={!reducedMotion && !flipped ? -1 : 0}
            aria-label={`Lật lại mặt trước — thẻ ${env.title}`}
            onClick={() => {
              sound.paperRustle();
              setFlipped(false);
            }}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium text-ink-muted transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Lật lại mặt trước
          </button>
        </div>
      </div>
    </div>
  );

  if (reducedMotion) {
    // Giảm chuyển động: thay lật 3D bằng hiện-trước/ẩn đơn giản.
    return <div className="h-full">{flipped ? backFace : frontFace}</div>;
  }

  return (
    <div className="h-full [perspective:1200px]">
      <div
        className="grid h-full transition-transform duration-500 [transform-style:preserve-3d]"
        style={{
          transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
          transitionTimingFunction: "cubic-bezier(0.22,1,0.36,1)",
        }}
      >
        {frontFace}
        {backFace}
      </div>
    </div>
  );
}

export function Section02ExploreCareer() {
  const { blueprint, state, hydrated, onViewTimeline, onToggleEnvironment, onKitchenResult } =
    useJourney();
  const [activeMomentId, setActiveMomentId] = useState(blueprint.timeline[0]?.id ?? "");
  const [ledgerTab, setLedgerTab] = useState<"opportunities" | "challenges">("opportunities");
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const flags = useMediaFlags();

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ["start end", "end start"],
  });
  const lineScale = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });

  const activeMoment =
    blueprint.timeline.find((m) => m.id === activeMomentId) ?? blueprint.timeline[0];

  useEffect(() => {
    if (hydrated && activeMomentId) onViewTimeline(activeMomentId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMomentId, hydrated]);

  const ledgerItems =
    ledgerTab === "opportunities" ? blueprint.opportunities : blueprint.challenges;

  return (
    <section id="muc-02" data-perch data-perch-side="right" className="scroll-mt-20" aria-labelledby="muc-02-title">
      {/* ---------- 2.1 Timeline espresso ---------- */}
      <div className="relative z-[2] bg-espresso text-paper">
        <div className="relative mx-auto w-full max-w-wide px-4 py-14 sm:px-5 lg:px-8 lg:py-20">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-[3%] top-5 select-none font-display text-[5.5rem] font-medium leading-none text-paper/[0.07] lg:text-[7.5rem]"
          >
            02
          </span>
          <header className="max-w-[76ch]">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-dark">
              02 / Khám phá nghề {blueprint.careerName.toLowerCase()}
            </p>
            <h2
              id="muc-02-title"
              className="mt-4 font-display text-[clamp(1.9rem,5vw,3.2rem)] font-medium leading-[1.12] lg:leading-[1.08]"
            >
              <MaskReveal lines={["Một ngày", "trong bếp thật"]} accentIndex={1} accentClassName="text-accent-dark italic" inView />
            </h2>
            <p className="mt-4 max-w-[62ch] text-[15.5px] leading-[1.65] text-parchment sm:text-base">
              Năm mốc giờ minh họa một ca làm việc điển hình. Giờ giấc thực tế khác nhau
              theo từng bếp — quán nhỏ, nhà hàng hay trường học đều có nhịp riêng — nhưng
              cấu trúc một ngày thường đi theo dòng chảy này.
            </p>
          </header>

          <div ref={timelineRef} className="relative mt-10">
            {/* Desktop/laptop: chọn mốc bên trái, chi tiết sticky bên phải */}
            <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
              <div>
                <div className="relative mb-2 h-[3px] w-full" aria-hidden="true">
                  <div className="absolute inset-0 border-t-2 border-dashed border-hairline-dark" />
                  <motion.div
                    className="absolute inset-0 origin-left border-t-2 border-accent-dark"
                    style={{ scaleX: lineScale }}
                  />
                </div>
                <ol className="divide-y divide-hairline-dark">
                  {blueprint.timeline.map((moment) => {
                    const isActive = moment.id === activeMomentId;
                    const viewed = state.timelineViewed.includes(moment.id);
                    return (
                      <li key={moment.id}>
                        <button
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => {
                            sound.softTick();
                            setActiveMomentId(moment.id);
                          }}
                          className={cn(
                            "flex min-h-[72px] w-full items-center gap-5 px-3 py-4 text-left transition-colors active:scale-[0.995]",
                            isActive ? "bg-espresso-soft" : "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-espresso-soft/70",
                          )}
                        >
                          <span
                            className={cn(
                              "w-[76px] shrink-0 font-display text-[26px] font-medium leading-none",
                              isActive ? "text-accent-dark" : "text-parchment",
                            )}
                          >
                            {moment.time}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[17px] font-medium leading-snug text-paper">
                              {moment.title}
                            </span>
                            <span className="mt-0.5 block truncate text-sm text-parchment">{moment.summary}</span>
                          </span>
                          {viewed ? (
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-herb text-paper" aria-label="Đã xem">
                              <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                            </span>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <div className="lg:sticky lg:top-24 lg:max-h-[calc(100svh-7rem)] lg:overflow-y-auto lg:pr-1">
                <AnimatePresence mode="wait">
                  {activeMoment ? (
                    <motion.article
                      key={activeMoment.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="rounded-3xl border border-hairline-dark bg-espresso-soft p-6 sm:p-8"
                    >
                      <p className="flex items-center gap-2 font-mono text-[12px] tracking-[0.12em] text-accent-dark">
                        <Clock3 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        {activeMoment.time} · {activeMoment.title.toUpperCase()}
                      </p>
                      <h3 className="mt-3 font-display text-[26px] font-medium leading-tight">{activeMoment.title}</h3>
                      <p className="mt-3 text-[15.5px] leading-[1.7] text-parchment">{activeMoment.detail}</p>
                      <ul className="mt-5 flex flex-wrap gap-2" aria-label="Từ khóa ca bếp">
                        {activeMoment.tags.map((tag) => (
                          <li
                            key={tag}
                            className="rounded-full border border-hairline-dark px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-parchment"
                          >
                            {tag}
                          </li>
                        ))}
                      </ul>
                    </motion.article>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>

            {/* Mobile/tablet: accordion dọc có đường nét đứt */}
            <div className="lg:hidden">
              <div className="relative pl-2">
                <div className="absolute bottom-2 left-[22px] top-2 w-[2px]" aria-hidden="true">
                  <div className="h-full border-l-2 border-dashed border-hairline-dark" />
                  <motion.div
                    className="absolute inset-0 origin-top border-l-2 border-accent-dark"
                    style={{ scaleY: lineScale }}
                  />
                </div>
                <ol className="space-y-3">
                  {blueprint.timeline.map((moment) => {
                    const expanded = moment.id === activeMomentId;
                    const viewed = state.timelineViewed.includes(moment.id);
                    return (
                      <li key={moment.id} className="relative pl-12">
                        <span
                          className={cn(
                            "absolute left-[13px] top-4 z-[2] flex h-[18px] w-[18px] items-center justify-center rounded-full border-2",
                            expanded
                              ? "border-accent-dark bg-accent-dark"
                              : viewed
                                ? "border-herb-dark bg-herb-dark"
                                : "border-parchment bg-espresso",
                          )}
                          aria-hidden="true"
                        />
                        <div
                          className={cn(
                            "overflow-hidden rounded-2xl border",
                            expanded ? "border-hairline-dark bg-espresso-soft" : "border-hairline-dark/70 bg-espresso",
                          )}
                        >
                          <button
                            type="button"
                            aria-expanded={expanded}
                            onClick={() => {
                              sound.paperRustle();
                              setActiveMomentId(expanded ? "" : moment.id);
                            }}
                            className="flex min-h-[64px] w-full items-center gap-3 px-4 py-3.5 text-left active:scale-[0.995]"
                          >
                            <span className="w-[62px] shrink-0 font-display text-[22px] font-medium leading-none text-accent-dark">
                              {moment.time}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[16px] font-medium leading-snug text-paper">{moment.title}</span>
                              {!expanded ? (
                                <span className="mt-0.5 block truncate text-[13px] text-parchment">{moment.summary}</span>
                              ) : null}
                            </span>
                            <ChevronDown
                              className={cn("h-5 w-5 shrink-0 text-parchment transition-transform", expanded && "rotate-180")}
                              strokeWidth={1.5}
                              aria-hidden="true"
                            />
                          </button>
                          <AnimatePresence initial={false}>
                            {expanded ? (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                              >
                                <div className="px-4 pb-5 pt-1">
                                  <p className="text-[14.5px] leading-[1.7] text-parchment">{moment.detail}</p>
                                  <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Từ khóa ca bếp">
                                    {moment.tags.map((tag) => (
                                      <li
                                        key={tag}
                                        className="rounded-full border border-hairline-dark px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-parchment"
                                      >
                                        {tag}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </motion.div>
                            ) : null}
                          </AnimatePresence>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </div>

          <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.12em] text-parchment/80" aria-live="polite">
            Đã xem {state.timelineViewed.length}/{blueprint.timeline.length} mốc giờ
          </p>
        </div>
      </div>

      {/* ---------- 2.2 Môi trường + 2.3 Ledger ---------- */}
      <div className="bg-paper text-ink">
        <div className="mx-auto w-full max-w-wide px-4 py-14 sm:px-5 lg:px-8 lg:py-20">
          <header className="max-w-[76ch]">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">
              2.2 / Môi trường làm việc
            </p>
            <h3 className="mt-4 font-display text-[clamp(1.6rem,4vw,2.6rem)] font-medium leading-[1.12]">
              Cùng một nghề, <span className="italic text-accent">bốn thế giới khác nhau</span>
            </h3>
            <p className="mt-3 max-w-[62ch] text-[15.5px] leading-[1.65] text-ink-muted sm:text-base">
              Chạm vào thẻ để lật xem mặt sau: ưu điểm và hạn chế thật của từng môi trường.
              Chọn tối đa 2 môi trường khiến em tò mò nhất.
            </p>
          </header>

          <div data-perch data-perch-side="left" data-perch-mode="peek" className="relative z-[5] mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {blueprint.environments.map((env) => (
              <FlipEnvironmentCard
                key={env.id}
                env={env}
                isFavorite={state.favoriteEnvironments.includes(env.id)}
                reducedMotion={flags.reducedMotion}
                onToggleFavorite={onToggleEnvironment}
              />
            ))}
          </div>
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted" aria-live="polite">
            Đã chọn {state.favoriteEnvironments.length}/2 môi trường yêu thích
          </p>

          {/* Ledger cơ hội / thách thức */}
          <div data-perch data-perch-side="right" className="mt-16">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">
              2.3 / Cơ hội &amp; thách thức
            </p>
            <h3 className="mt-4 font-display text-[clamp(1.6rem,4vw,2.6rem)] font-medium leading-[1.12]">
              Nói thẳng, <span className="italic text-accent">không tô hồng</span>
            </h3>

            {/* Mobile: toggle tab có layoutId */}
            <div className="mt-6 lg:hidden">
              <div className="flex rounded-full border border-control bg-linen p-1" role="tablist" aria-label="Cơ hội và thách thức">
                {(
                  [
                    { id: "opportunities", label: "Cơ hội" },
                    { id: "challenges", label: "Thách thức" },
                  ] as const
                ).map((tabItem) => {
                  const selected = ledgerTab === tabItem.id;
                  return (
                    <button
                      key={tabItem.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        sound.paperRustle();
                        setLedgerTab(tabItem.id);
                      }}
                      className={cn(
                        "relative flex min-h-11 flex-1 items-center justify-center rounded-full px-4 text-sm font-medium transition-colors",
                        selected ? "text-paper" : "text-ink-muted",
                      )}
                    >
                      {selected ? (
                        <motion.span
                          layoutId="ledger-tab-pill"
                          className="absolute inset-0 rounded-full bg-ink"
                          transition={{ type: "spring", stiffness: 360, damping: 24 }}
                          aria-hidden="true"
                        />
                      ) : null}
                      <span className="relative">{tabItem.label}</span>
                    </button>
                  );
                })}
              </div>
              <AnimatePresence mode="wait">
                <motion.ul
                  key={ledgerTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-4 divide-y divide-hairline rounded-3xl border border-hairline bg-linen/60 px-5"
                >
                  {ledgerItems.map((item, i) => (
                    <li key={item} className="flex gap-3 py-4 text-[15px] leading-relaxed text-ink">
                      <span className="font-mono text-[11px] leading-6 tracking-[0.12em] text-accent-deep">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0">{item}</span>
                    </li>
                  ))}
                </motion.ul>
              </AnimatePresence>
            </div>

            {/* Desktop: hai cột đối xứng kẻ hairline */}
            <div className="mt-8 hidden gap-10 lg:grid lg:grid-cols-2">
              {(
                [
                  { title: "Cơ hội", items: blueprint.opportunities, tone: "text-herb" },
                  { title: "Thách thức", items: blueprint.challenges, tone: "text-accent-deep" },
                ] as const
              ).map((column) => (
                <div key={column.title}>
                  <h4 className={cn("font-mono text-[11px] uppercase tracking-[0.12em]", column.tone)}>
                    {column.title}
                  </h4>
                  <ul className="mt-3 divide-y divide-hairline border-y border-hairline">
                    {column.items.map((item, i) => (
                      <li key={item} className="flex gap-3 py-4 text-[15px] leading-relaxed text-ink">
                        <span className="font-mono text-[11px] leading-6 tracking-[0.12em] text-ink-faint">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Phim ảnh vs Thực tế */}
            <div data-perch data-perch-side="left" className="mt-14">
              <h4 className="font-display text-2xl font-medium text-ink">
                Phim ảnh <span className="italic text-accent">vs</span> Thực tế
              </h4>
              <div className="mt-5 overflow-hidden rounded-3xl border border-hairline">
                <div className="hidden grid-cols-2 bg-linen sm:grid" aria-hidden="true">
                  <p className="border-r border-hairline px-5 py-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">Trên phim</p>
                  <p className="px-5 py-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">Trong ca bếp thật</p>
                </div>
                <dl className="divide-y divide-hairline">
                  {blueprint.myths.map((myth) => (
                    <div key={myth.id} className="grid sm:grid-cols-2">
                      <dt className="border-hairline px-5 py-4 sm:border-r">
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-honey-deep sm:hidden">Trên phim</span>
                        <span className="mt-1 block font-display text-[16px] italic leading-snug text-ink sm:mt-0">{myth.claim}</span>
                      </dt>
                      <dd className="bg-paper px-5 py-4">
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-herb sm:hidden">Thực tế</span>
                        <span className="mt-1 block text-[14.5px] leading-relaxed text-ink-muted sm:mt-0">{myth.reality}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ---------- 2.4 Mini-game trên nền espresso ---------- */}
      <div data-perch data-perch-side="right" className="relative z-[2] bg-linen py-14 lg:py-20">
        <div className="mx-auto w-full max-w-wide px-4 sm:px-5 lg:px-8">
          <ThePassFrame onResult={onKitchenResult} />
        </div>
      </div>
    </section>
  );
}
