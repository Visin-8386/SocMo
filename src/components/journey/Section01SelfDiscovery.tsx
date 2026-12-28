"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChefHat,
  Compass,
  Flame,
  Heart,
  RotateCcw,
  Sparkles,
  Star,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useJourney } from "@/components/layout/JourneyShell";
import { computeArchetype, computeRadarScores, isQuizComplete } from "@/lib/scoring";
import { RadarChartSvg } from "./RadarChartSvg";
import { MaskReveal } from "@/components/ui/MaskReveal";
import { MascotSocMo } from "@/components/ui/MascotSocMo";
import { sound } from "@/lib/sound";
import { scrollToAnchor, cn } from "@/lib/utils";

const ARCHETYPE_ICONS = {
  flame: Flame,
  sparkles: Sparkles,
  compass: Compass,
  heart: Heart,
  chef: ChefHat,
  star: Star,
} as const;

const LETTERS = ["A", "B", "C"] as const;

export function Section01SelfDiscovery() {
  const { blueprint, state, onQuizAnswer, onResetQuiz, onToggleStrength } = useJourney();
  const router = useRouter();
  const nextRoute =
    blueprint.chapters.find((c) => c.id === "chapter-2")?.route ?? "/muc-02-kham-pha";
  const quizComplete = isQuizComplete(blueprint, state.quizAnswers);
  const [reviewingQuiz, setReviewingQuiz] = useState(false);
  const [step, setStep] = useState(0);
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);
  // Khóa đồng bộ bằng ref: chặn cả cú bấm đúp trong cùng một nhịp trước khi React kịp re-render.
  const pendingLockRef = useRef(false);
  const questionTitleRef = useRef<HTMLHeadingElement | null>(null);

  const showQuiz = !quizComplete || reviewingQuiz;
  const question = blueprint.quiz[Math.min(step, blueprint.quiz.length - 1)];
  const archetype = useMemo(
    () => computeArchetype(blueprint, state.quizAnswers),
    [blueprint, state.quizAnswers],
  );
  const radarScores = useMemo(
    () => computeRadarScores(blueprint, state.quizAnswers),
    [blueprint, state.quizAnswers],
  );
  const selectedStrengths = state.strengths.length;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  // Sau khi tự chuyển câu (hoặc quay lại), đưa focus về tiêu đề câu mới cho bàn phím/screen reader.
  useEffect(() => {
    if (step > 0) {
      const raf = requestAnimationFrame(() => {
        questionTitleRef.current?.focus({ preventScroll: true });
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [question?.id, step]);

  const chooseOption = (optionIndex: number) => {
    if (pendingLockRef.current || !question) return;
    pendingLockRef.current = true;
    setPendingIndex(optionIndex);
    sound.softTick();
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      onQuizAnswer(question.id, optionIndex);
      setPendingIndex(null);
      pendingLockRef.current = false;
      setStep((prev) => Math.min(prev + 1, blueprint.quiz.length - 1));
    }, 260);
  };

  const goBack = () => {
    if (pendingLockRef.current) return;
    sound.paperRustle();
    setStep((prev) => Math.max(0, prev - 1));
  };

  const handleRestartQuiz = () => {
    onResetQuiz();
    setReviewingQuiz(true);
    setStep(0);
    setPendingIndex(null);
    pendingLockRef.current = false;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  };

  const ArchetypeIcon = archetype ? ARCHETYPE_ICONS[archetype.icon] : ChefHat;

  return (
    <section id="muc-01" data-perch data-perch-side="right" className="scroll-mt-20 bg-linen" aria-labelledby="muc-01-title">
      <div className="relative mx-auto w-full max-w-wide px-4 py-14 sm:px-5 lg:px-8 lg:py-20">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[3%] top-5 select-none font-display text-[5.5rem] font-medium leading-none text-ink/[0.05] lg:text-[7.5rem]"
        >
          01
        </span>
        {/* Đầu mục */}
        <header className="max-w-[76ch]">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">
            01 / Hiểu mình — Chọn nghề
          </p>
          <h2
            id="muc-01-title"
            className="mt-4 font-display text-[clamp(1.9rem,5vw,3.2rem)] font-medium leading-[1.12] text-ink lg:leading-[1.08]"
          >
            <MaskReveal lines={["Bạn thuộc “hệ”", `${blueprint.careerName.toLowerCase()} nào?`]} accentIndex={1} accentClassName="text-accent italic" inView />
          </h2>
          <p className="mt-4 max-w-[62ch] text-[15.5px] leading-[1.65] text-ink-muted sm:text-base">
            Tám câu hỏi ngắn, chọn bằng trực giác đầu tiên. Kết quả cho bạn một hình mẫu
            tính cách nghề nghiệp và bản đồ radar 5 tố chất — điểm khởi đầu để hiểu mình trước khi chọn đường.
          </p>
        </header>

        {/* Khung quiz / kết quả */}
        <div data-perch data-perch-side="left" className="mt-10">
          <AnimatePresence mode="wait">
            {showQuiz && question ? (
              <motion.div
                key="quiz"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                data-perch
                data-perch-side="left"
                data-perch-mode="peek"
                className="relative z-[5] mx-auto max-w-3xl rounded-3xl border border-hairline bg-paper p-5 shadow-[0_18px_50px_-30px_rgba(28,25,23,0.45)] sm:p-8"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted" aria-live="polite">
                    Câu {String(step + 1).padStart(2, "0")} / {String(blueprint.quiz.length).padStart(2, "0")}
                  </p>
                  <button
                    type="button"
                    onClick={goBack}
                    disabled={step === 0 || pendingIndex !== null}
                    className={cn(
                      "flex min-h-11 items-center gap-1.5 rounded-full px-3 font-mono text-[11px] uppercase tracking-[0.12em] transition-opacity",
                      step === 0 ? "cursor-not-allowed text-ink-faint opacity-50" : "text-ink active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent",
                    )}
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    Quay lại
                  </button>
                </div>

                <div
                  className="mt-2 h-1 overflow-hidden rounded-full bg-hairline"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={blueprint.quiz.length}
                  aria-valuenow={Object.keys(state.quizAnswers).length}
                  aria-label="Tiến trình trắc nghiệm"
                >
                  <motion.div
                    className="h-full bg-accent"
                    animate={{
                      width: `${(Object.keys(state.quizAnswers).length / blueprint.quiz.length) * 100}%`,
                    }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={question.id}
                    initial={{ opacity: 0, x: 28 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -28 }}
                    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    className={pendingIndex !== null ? "pointer-events-none" : undefined}
                  >
                    <h3
                      ref={questionTitleRef}
                      tabIndex={-1}
                      className="mt-6 font-display text-[clamp(1.35rem,3.4vw,1.9rem)] font-medium leading-[1.25] text-ink focus:outline-none"
                    >
                      {question.question}
                    </h3>
                    {question.context ? (
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{question.context}</p>
                    ) : null}

                    <div className="mt-6 space-y-3" role="group" aria-label="Các lựa chọn đáp án">
                      {question.options.map((option, index) => {
                        const Icon = ARCHETYPE_ICONS[option.archetypeId === "commander" ? "compass" : option.archetypeId === "creator" ? "sparkles" : option.archetypeId === "artisan" ? "chef" : "heart"];
                        const isChosen =
                          pendingIndex === index || state.quizAnswers[question.id] === index;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            aria-pressed={isChosen}
                            onClick={() => chooseOption(index)}
                            disabled={pendingIndex !== null}
                            className={cn(
                              "flex min-h-[64px] w-full items-center gap-3.5 rounded-2xl border bg-paper p-4 text-left transition-all active:scale-[0.99] sm:p-5",
                              isChosen
                                ? "border-accent bg-[#FFF7ED] shadow-[0_0_0_1px_#C2410C]"
                                : "border-hairline [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent",
                            )}
                          >
                            <span
                              className={cn(
                                "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border",
                                isChosen ? "border-accent bg-accent text-paper" : "border-hairline bg-linen text-ink-muted",
                              )}
                              aria-hidden="true"
                            >
                              <Icon className="h-5 w-5" strokeWidth={1.5} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[15px] font-medium leading-snug text-ink sm:text-base">
                                {option.label}
                              </span>
                              <span className="mt-0.5 block text-[13px] leading-snug text-ink-muted">{option.hint}</span>
                            </span>
                            <span className="shrink-0 font-mono text-[11px] tracking-[0.12em] text-ink-faint" aria-hidden="true">
                              {LETTERS[index]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                </AnimatePresence>

                <p className="mt-5 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-ink-faint">
                  Chọn xong sẽ tự chuyển sang câu kế · Không có đáp án sai
                </p>
              </motion.div>
            ) : archetype ? (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="grid gap-6 lg:grid-cols-2"
              >
                {/* Badge Card hình mẫu */}
                <article className="relative overflow-hidden rounded-3xl border border-ink bg-paper p-6 sm:p-8">
                  <div className="flex items-start justify-between gap-4">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-paper" aria-hidden="true">
                      <ArchetypeIcon className="h-7 w-7" strokeWidth={1.5} />
                    </span>
                    <span className="text-accent" aria-hidden="true">
                      <MascotSocMo variant="chef" size={56} title="" />
                    </span>
                  </div>
                  <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.12em] text-accent">
                    Hình mẫu của bạn
                  </p>
                  <h3 className="mt-2 font-display text-3xl font-medium leading-tight text-ink">
                    {archetype.title}
                  </h3>
                  <p className="mt-1 font-display text-[17px] italic leading-snug text-accent">{archetype.tagline}</p>
                  <p className="mt-4 max-w-[62ch] text-[15px] leading-[1.65] text-ink-muted">
                    {archetype.description}
                  </p>
                  <p className="mt-4 border-l-2 border-honey pl-3 text-[13px] italic leading-relaxed text-ink-muted">
                    {blueprint.ui.quizDisclaimer}
                  </p>
                  <dl className="mt-6 divide-y divide-hairline border-y border-hairline">
                    <div className="py-3.5">
                      <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-herb">Điểm sáng</dt>
                      <dd className="mt-1 text-[15px] leading-relaxed text-ink">{archetype.brightSpot}</dd>
                    </div>
                    <div className="py-3.5">
                      <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-honey">Điểm cần rèn</dt>
                      <dd className="mt-1 text-[15px] leading-relaxed text-ink">{archetype.toGrow}</dd>
                    </div>
                  </dl>
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => {
                        sound.paperRustle();
                        scrollToAnchor("diem-manh");
                      }}
                      className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-ink px-5 text-[15px] font-medium text-paper transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-hover"
                    >
                      Lưu &amp; sang điểm mạnh
                      <ArrowRight className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleRestartQuiz}
                      className="flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-hairline px-5 text-[15px] font-medium text-ink transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent"
                    >
                      <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      Làm lại
                    </button>
                  </div>
                </article>

                {/* Radar 5 tố chất */}
                <article className="rounded-3xl border border-hairline bg-paper p-6 sm:p-8">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent">
                    Radar 5 tố chất
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-medium text-ink">Bản đồ sức mạnh của bạn</h3>
                  <div className="mt-4">
                    <RadarChartSvg traits={blueprint.traits} scores={radarScores} />
                  </div>
                  <ul className="mt-2 divide-y divide-hairline border-t border-hairline">
                    {blueprint.traits.map((trait) => (
                      <li key={trait.id} className="flex items-baseline justify-between gap-3 py-2.5">
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-ink">{trait.label}</span>
                          <span className="block text-[13px] leading-snug text-ink-muted">{trait.description}</span>
                        </span>
                        <span className="shrink-0 font-mono text-sm text-accent">{radarScores[trait.id] ?? 0}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 text-[13px] leading-relaxed text-ink-muted">
                    Radar không xếp loại bạn tốt hay kém. Đây là bức ảnh chụp hiện tại — nghề bếp là nơi các tố chất lớn dần theo năm tháng luyện tập.
                  </p>
                </article>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* 1.2 Điểm mạnh hiện có */}
        <div id="diem-manh" data-perch data-perch-side="right" className="mt-16 scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-[62ch]">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">1.2 / Điểm mạnh hiện có</p>
              <h3 className="mt-3 font-display text-[clamp(1.5rem,4vw,2.3rem)] font-medium leading-[1.15] text-ink">
                Những gì bạn đã có sẵn
              </h3>
              <p className="mt-2 text-[15px] leading-[1.65] text-ink-muted">
                Chạm để chọn ít nhất 3 điểm mạnh đúng với mình nhất. Không sao nếu hôm nay bạn chưa có nhiều — danh sách này là để trung thực, không phải để tự ti.
              </p>
            </div>
            <p
              className={cn(
                "rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em]",
                selectedStrengths >= 3
                  ? "border-herb bg-[#EAF0E4] text-herb"
                  : "border-hairline bg-paper text-ink-muted",
              )}
              aria-live="polite"
            >
              Đã chọn {selectedStrengths}/3+
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3" role="group" aria-label="Chọn điểm mạnh hiện có">
            {blueprint.strengths.map((strength) => {
              const selected = state.strengths.includes(strength.id);
              return (
                <button
                  key={strength.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    sound.softTick();
                    onToggleStrength(strength.id);
                  }}
                  className={cn(
                    "relative min-h-[104px] rounded-2xl border p-4 text-left transition-all active:scale-[0.98] sm:min-h-[118px] sm:p-5",
                    selected
                      ? "border-herb bg-[#EAF0E4]"
                      : "border-hairline bg-paper [@media(hover:hover)_and_(pointer:fine)]:hover:border-herb",
                  )}
                >
                  <span
                    className={cn(
                      "absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full border",
                      selected ? "border-herb bg-herb text-paper" : "border-hairline bg-paper text-transparent",
                    )}
                    aria-hidden="true"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  </span>
                  <span className="block pr-7 text-[15px] font-medium leading-snug text-ink">{strength.label}</span>
                  <span className="mt-1.5 block text-[13px] leading-snug text-ink-muted">{strength.description}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col items-stretch gap-3 sm:items-end">
            <button
              type="button"
              disabled={selectedStrengths < 3 || !quizComplete}
              onClick={() => {
                sound.passBell();
                router.push(nextRoute);
              }}
              className={cn(
                "flex min-h-[52px] items-center justify-center gap-2 rounded-full px-7 text-base font-medium transition-all active:scale-[0.98] sm:min-w-[300px]",
                selectedStrengths >= 3 && quizComplete
                  ? "bg-herb text-paper [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#365314]"
                  : "cursor-not-allowed border border-control bg-paper text-ink-faint",
              )}
            >
              Hoàn thành Mục 01
              <ArrowRight className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            </button>
            <p className="text-center text-[13px] text-ink-muted sm:text-right" aria-live="polite">
              {!quizComplete
                ? "Hãy làm xong trắc nghiệm 8 câu ở trên trước — đó là điều kiện của Mục 01."
                : selectedStrengths >= 3
                  ? "Tuyệt vời — sang Mục 02 để bước vào một ca bếp thật."
                  : `Còn thiếu ${3 - selectedStrengths} điểm mạnh nữa để hoàn thành Mục 01.`}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
