"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlarmClockOff,
  NotebookPen,
  Pause,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TimerReset,
} from "lucide-react";
import type { PlanDraft } from "@/types/career";
import { MaskReveal } from "@/components/ui/MaskReveal";
import { useJourney } from "@/components/layout/JourneyShell";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";

/** Góc xoay con dấu ĐẠT! xác định theo index — tuyệt đối không Math.random trong render. */
const STAMP_ROTATIONS = [-6, 4, -3, 5, -7, 3, -4] as const;
export const PLAN_MAX_LENGTH = 140;
export const NAME_MAX_LENGTH = 40;

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(safe / 60)).padStart(2, "0");
  const ss = String(safe % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export function Section05ActionPlan() {
  const { blueprint, state, onSevenDayChange, onPlanChange, openPoster } = useJourney();
  const [selectedTaskId, setSelectedTaskId] = useState(blueprint.sevenDays[0]?.id ?? "");
  const selectedIndex = Math.max(
    0,
    blueprint.sevenDays.findIndex((t) => t.id === selectedTaskId),
  );
  const selectedTask = blueprint.sevenDays[selectedIndex];
  const selectedEntry = selectedTask
    ? (state.sevenDays[selectedTask.id] ?? { done: false, note: "" })
    : null;

  const doneCount = blueprint.sevenDays.filter((t) => state.sevenDays[t.id]?.done).length;
  const donePercent = Math.round((doneCount / blueprint.sevenDays.length) * 100);

  /* Đồng hồ mini tính bằng mốc thời gian Date.now() — không cộng dồn setInterval. */
  const [running, setRunning] = useState(false);
  const [remainingSec, setRemainingSec] = useState(0);
  const endAtRef = useRef<number | null>(null);
  const startAccumRef = useRef(0);

  // Reset đồng hồ được gọi từ event handler chọn ngày (không dùng effect đồng bộ state).

  useEffect(() => {
    if (!running) return;
    endAtRef.current = Date.now() + startAccumRef.current * 1000;
    const interval = window.setInterval(() => {
      if (endAtRef.current === null) return;
      const remainingMs = endAtRef.current - Date.now();
      if (remainingMs <= 0) {
        setRemainingSec(0);
        setRunning(false);
        startAccumRef.current = 0;
        endAtRef.current = null;
        return;
      }
      setRemainingSec(Math.floor(remainingMs / 1000));
    }, 200);
    return () => {
      window.clearInterval(interval);
      if (endAtRef.current !== null) {
        startAccumRef.current = Math.max(0, (endAtRef.current - Date.now()) / 1000);
      }
    };
  }, [running]);

  const toggleTimer = () => {
    sound.softTick();
    if (running) {
      setRunning(false);
    } else {
      if (remainingSec <= 0) {
        startAccumRef.current = (selectedTask?.minutes ?? 1) * 60;
        setRemainingSec(startAccumRef.current);
      } else {
        startAccumRef.current = remainingSec;
      }
      setRunning(true);
    }
  };

  const resetTimer = () => {
    sound.softTick();
    setRunning(false);
    setRemainingSec(0);
    startAccumRef.current = 0;
    endAtRef.current = null;
  };

  const handleToggleStamp = () => {
    if (!selectedTask || !selectedEntry) return;
    const nextDone = !selectedEntry.done;
    onSevenDayChange(selectedTask.id, { done: nextDone, note: selectedEntry.note });
    if (nextDone) sound.stampThud();
    else sound.paperRustle();
  };

  const planFields: Array<{
    key: keyof PlanDraft;
    label: string;
    placeholder: string;
    maxLength: number;
    hint?: string;
  }> = [
    {
      key: "nameClass",
      label: "Tên & Lớp (tùy chọn)",
      placeholder: "VD: Minh An · 9A2",
      maxLength: NAME_MAX_LENGTH,
      hint: "Ô này luôn tùy chọn, để trống cũng không sao.",
    },
    {
      key: "goal3Months",
      label: "Mục tiêu 3 tháng",
      placeholder: "VD: Nấu được 3 món chín hoàn toàn cùng người lớn…",
      maxLength: PLAN_MAX_LENGTH,
    },
    {
      key: "smallStep",
      label: "Bước nhỏ tuần này",
      placeholder: "VD: Mỗi tối thứ 7 phụ nấu một món với mẹ…",
      maxLength: PLAN_MAX_LENGTH,
    },
    {
      key: "shareWith",
      label: "Người lớn mình sẽ chia sẻ",
      placeholder: "VD: Mẹ, cô giáo chủ nhiệm…",
      maxLength: PLAN_MAX_LENGTH,
    },
  ];

  return (
    <section id="muc-05" data-perch data-perch-side="right" className="scroll-mt-20 bg-paper text-ink" aria-labelledby="muc-05-title">
      <div className="relative mx-auto w-full max-w-wide px-4 py-14 sm:px-5 lg:px-8 lg:py-20">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[3%] top-5 select-none font-display text-[5.5rem] font-medium leading-none text-ink/[0.05] lg:text-[7.5rem]"
        >
          05
        </span>
        <header className="max-w-[76ch]">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">
            05 / Bắt đầu hành động
          </p>
          <h2
            id="muc-05-title"
            className="mt-4 font-display text-[clamp(1.9rem,5vw,3.2rem)] font-medium leading-[1.12] lg:leading-[1.08]"
          >
            <MaskReveal lines={["Bảy ngày", "tập sự an toàn"]} accentIndex={1} accentClassName="text-accent italic" inView />
          </h2>
          <p className="mt-4 max-w-[62ch] text-[15.5px] leading-[1.65] text-ink-muted sm:text-base">
            Đọc bản đồ xong chưa đủ — phải đi vài bước thật. Bảy ngày tập sự nhỏ, an toàn,
            luôn có người lớn ở những việc liên quan tới dao và lửa. Làm ngày nào đóng dấu ngày đó.
          </p>
        </header>

        {/* Đếm ngày */}
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <p className="font-display text-2xl font-medium" aria-live="polite">
            {doneCount}
            <span className="text-ink-faint">/{blueprint.sevenDays.length} ngày</span>
          </p>
          <div
            className="h-2 min-w-[160px] flex-1 overflow-hidden rounded-full bg-linen"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={blueprint.sevenDays.length}
            aria-valuenow={doneCount}
            aria-label="Số ngày thử thách đã hoàn thành"
          >
            <motion.div
              className="h-full rounded-full bg-herb"
              animate={{ width: `${donePercent}%` }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
            Không khóa theo ngày lịch · Đóng dấu nhầm có thể bỏ
          </p>
        </div>

        {/* Punch-card 7 ngày */}
        <div
          data-perch
          data-perch-side="left"
          data-perch-mode="peek"
          className="relative z-[5] mt-6 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          role="group"
          aria-label="Chọn một ngày thử thách"
        >
          {blueprint.sevenDays.map((task, i) => {
            const entry = state.sevenDays[task.id];
            const done = entry?.done === true;
            const selected = task.id === selectedTaskId;
            return (
              <button
                key={task.id}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  sound.paperRustle();
                  setSelectedTaskId(task.id);
                  setRunning(false);
                  setRemainingSec(0);
                  endAtRef.current = null;
                  startAccumRef.current = 0;
                }}
                className={cn(
                  "relative flex min-h-[128px] flex-col rounded-3xl border p-5 text-left transition-all active:scale-[0.99]",
                  selected
                    ? "border-accent bg-linen shadow-[0_18px_40px_-28px_rgba(194,65,12,0.6)]"
                    : "border-hairline bg-paper [@media(hover:hover)_and_(pointer:fine)]:hover:border-control",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">
                    Ngày {String(task.day).padStart(2, "0")}
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted">~{task.minutes} phút</span>
                </span>
                <span className="mt-2 font-display text-[18px] font-medium leading-snug text-ink">
                  {task.title}
                </span>
                {done ? (
                  <motion.span
                    className="pointer-events-none absolute bottom-4 right-4 flex h-14 w-14 items-center justify-center rounded-full border-[2.5px] border-herb font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-herb"
                    style={{ rotate: `${STAMP_ROTATIONS[i % STAMP_ROTATIONS.length]}deg` }}
                    initial={{ scale: 1.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 360, damping: 20 }}
                    aria-hidden="true"
                  >
                    ĐẠT!
                  </motion.span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Chi tiết ngày đang chọn */}
        <AnimatePresence mode="wait">
          {selectedTask && selectedEntry ? (
            <motion.article
              key={selectedTask.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 rounded-3xl border border-hairline bg-linen/70 p-5 sm:p-7"
              aria-live="polite"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 max-w-[68ch]">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">
                    Ngày {String(selectedTask.day).padStart(2, "0")} · ~{selectedTask.minutes} phút
                  </p>
                  <h3 className="mt-2 font-display text-[24px] font-medium leading-tight text-ink">
                    {selectedTask.title}
                  </h3>
                  <p className="mt-3 text-[15px] leading-[1.7] text-ink">{selectedTask.body}</p>
                  {selectedTask.warning ? (
                    <p className="mt-4 flex items-start gap-2.5 rounded-2xl border border-honey/50 bg-[#FEF3DC] px-4 py-3 text-[13.5px] leading-relaxed text-honey-deep">
                      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span>{selectedTask.warning}</span>
                    </p>
                  ) : null}
                </div>

                <div className="relative shrink-0">
                  <AnimatePresence>
                    {selectedEntry.done ? (
                      <motion.span
                        key="stamp-big"
                        className="flex h-24 w-24 items-center justify-center rounded-full border-[3px] border-herb font-mono text-[15px] font-semibold uppercase tracking-[0.1em] text-herb"
                        style={{ rotate: `${STAMP_ROTATIONS[selectedIndex % STAMP_ROTATIONS.length]}deg` }}
                        initial={{ scale: 1.75, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ type: "spring", stiffness: 360, damping: 20 }}
                        aria-hidden="true"
                      >
                        ĐẠT!
                      </motion.span>
                    ) : (
                      <span className="hidden h-24 w-24 items-center justify-center rounded-full border-2 border-dashed border-control font-mono text-[10px] uppercase tracking-[0.12em] text-ink-faint sm:flex" aria-hidden="true">
                        Chưa đóng dấu
                      </span>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="mt-6 grid gap-5 border-t border-hairline pt-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
                {/* Đồng hồ mini */}
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                    Đồng hồ tập sự
                  </p>
                  <p className="mt-2 font-mono text-[40px] font-medium leading-none tabular-nums text-ink" aria-label={`Thời gian còn lại của đồng hồ: ${formatClock(remainingSec)}`}>
                    {formatClock(remainingSec)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={toggleTimer}
                      aria-pressed={running}
                      className="flex min-h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-medium text-paper transition-transform active:scale-[0.98]"
                    >
                      {running ? (
                        <>
                          <Pause className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /> Tạm dừng
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                          {remainingSec > 0 ? "Tiếp tục" : "Bắt đầu hẹn giờ"}
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={resetTimer}
                      className="flex min-h-11 items-center gap-1.5 rounded-full border border-control px-4 text-sm font-medium text-ink transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-ink"
                    >
                      <TimerReset className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      Đặt lại giờ
                    </button>
                  </div>
                  <p className="mt-2 text-[12.5px] leading-snug text-ink-muted">
                    Gợi ý thời lượng của ngày này: ~{selectedTask.minutes} phút. Bấm giờ chỉ để tự canh nhịp, không phải thi đua.
                  </p>
                </div>

                {/* Ghi chú ngày + đóng dấu */}
                <div>
                  <label htmlFor={`note-${selectedTask.id}`} className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                    Ghi chú của ngày này
                  </label>
                  <textarea
                    id={`note-${selectedTask.id}`}
                    value={selectedEntry.note}
                    maxLength={PLAN_MAX_LENGTH}
                    rows={3}
                    onChange={(e) =>
                      onSevenDayChange(selectedTask.id, {
                        done: selectedEntry.done,
                        note: e.target.value,
                      })
                    }
                    placeholder="Hôm nay mình đã làm gì? Món nào ổn, chỗ nào còn vụng?"
                    className="mt-2 w-full resize-y rounded-2xl border border-control bg-paper px-4 py-3 text-base leading-relaxed text-ink placeholder:text-ink-faint focus:border-accent"
                  />
                  <div className="mt-1.5 flex items-center justify-between gap-3">
                    <p className="font-mono text-[11px] text-ink-faint">
                      {selectedEntry.note.length}/{PLAN_MAX_LENGTH}
                    </p>
                    <button
                      type="button"
                      onClick={handleToggleStamp}
                      aria-pressed={selectedEntry.done}
                      className={cn(
                        "flex min-h-12 items-center gap-2 rounded-full px-6 font-medium transition-all active:scale-[0.98]",
                        selectedEntry.done
                          ? "border border-herb bg-[#EAF0E4] text-herb"
                          : "bg-accent text-paper [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-hover",
                      )}
                    >
                      {selectedEntry.done ? (
                        <>
                          <AlarmClockOff className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                          Bỏ dấu (nếu đóng nhầm)
                        </>
                      ) : (
                        "Đóng dấu ĐẠT! ngày này"
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </motion.article>
          ) : null}
        </AnimatePresence>

        {/* 5.2 Kế hoạch cá nhân — trang sổ tay dòng kẻ */}
        <div className="mt-16 grid items-start gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <div
            data-perch
            data-perch-side="right"
            className="rounded-3xl border border-hairline bg-paper p-6 shadow-[0_20px_50px_-34px_rgba(28,25,23,0.5)] sm:p-8"
            style={{
              backgroundImage:
                "repeating-linear-gradient(to bottom, transparent 0, transparent 31px, rgba(230,221,208,0.9) 31px, rgba(230,221,208,0.9) 32px)",
            }}
          >
            <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">
              <NotebookPen className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Trang sổ tay · Kế hoạch của em
            </p>
            <h3 className="mt-2 font-display text-2xl font-medium text-ink">
              Viết vào là bắt đầu có thật
            </h3>

            <div className="mt-6 space-y-6">
              {planFields.map((field) => {
                const value = state.plan[field.key];
                return (
                  <div key={field.key}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <label htmlFor={`plan-${field.key}`} className="text-[15px] font-medium text-ink">
                        {field.label}
                      </label>
                      <span className="font-mono text-[11px] text-ink-faint" aria-live="polite">
                        {value.length}/{field.maxLength}
                      </span>
                    </div>
                    {field.key === "nameClass" ? (
                      <textarea
                        id={`plan-${field.key}`}
                        value={value}
                        maxLength={field.maxLength}
                        rows={1}
                        onChange={(e) => onPlanChange(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        className="mt-1 w-full resize-y border-b-2 border-control bg-transparent px-1 py-2.5 text-base leading-relaxed text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
                      />
                    ) : (
                      <textarea
                        id={`plan-${field.key}`}
                        value={value}
                        maxLength={field.maxLength}
                        rows={2}
                        onChange={(e) => onPlanChange(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        className="mt-1 w-full resize-y border-b-2 border-control bg-transparent px-1 py-2.5 text-base leading-[1.65] text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
                      />
                    )}
                    {field.hint ? <p className="mt-1 text-[12.5px] text-ink-muted">{field.hint}</p> : null}
                    {field.key === "nameClass" ? (
                      <p className="mt-2 flex items-start gap-1.5 text-[12.5px] leading-snug text-ink-muted">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-herb" strokeWidth={1.5} aria-hidden="true" />
                        Mọi dữ liệu của hành trình này chỉ lưu trên chính thiết bị này — không gửi lên máy chủ,
                        không quảng cáo, không theo dõi.
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          {/* CTA finale */}
          <div className="rounded-3xl bg-espresso p-6 text-paper sm:p-8">
            <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-accent-dark">
              <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Hồ sơ ước mơ
            </p>
            <h3 className="mt-3 font-display text-[28px] font-medium leading-[1.15]">
              Gom cả hành trình
              <span className="block italic text-accent-dark">thành một tờ hồ sơ.</span>
            </h3>
            <p className="mt-4 text-[15px] leading-[1.7] text-parchment">
              Hình mẫu của em, môi trường yêu thích, hai kỹ năng ưu tiên, lối đi đã chọn,
              kế hoạch ba tháng và thử thách 7 ngày — tất cả nằm trên một trang A4 để in,
              hoặc một ảnh dọc 9:16 để lưu chia sẻ cùng gia đình. Chặng nào chưa làm sẽ hiện
              dòng nhắc quay lại, không bị bỏ trống khó hiểu.
            </p>
            <button
              type="button"
              onClick={() => {
                sound.paperRustle();
                openPoster();
              }}
              className="mt-6 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-center font-mono text-[13px] font-semibold uppercase tracking-[0.1em] text-paper transition-all active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-hover"
            >
              <Sparkles className="h-5 w-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              {blueprint.ui.posterCta}
            </button>
            <p className="mt-3 text-center text-[12.5px] leading-snug text-parchment/85">
              Có thể tạo ngay cả khi chưa làm hết — hồ sơ sẽ ghi rõ phần nào còn chờ em quay lại.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
