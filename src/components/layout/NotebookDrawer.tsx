"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, Download, RefreshCcw, Upload, X } from "lucide-react";
import type { CareerBlueprint, JourneyState } from "@/types/career";
import type { ChapterStatus } from "@/lib/scoring";
import { computeArchetype, countRatedSkills, getPrioritySkills } from "@/lib/scoring";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { withBasePath } from "@/lib/base-path";
import { sound } from "@/lib/sound";

interface NotebookDrawerProps {
  open: boolean;
  onClose: () => void;
  blueprint: CareerBlueprint;
  statuses: ChapterStatus[];
  state: JourneyState;
  onResetSession: () => void;
  /** Tải toàn bộ dữ liệu hành trình về một file .json dự phòng. */
  onExportData: () => void;
  /** Nhập file .json đã tải trước đó; trả false nếu file không hợp lệ. */
  onImportData: (raw: string) => boolean;
}

export function NotebookDrawer({
  open,
  onClose,
  blueprint,
  statuses,
  state,
  onResetSession,
  onExportData,
  onImportData,
}: NotebookDrawerProps) {
  const router = useRouter();
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [importMessage, setImportMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const trapRef = useFocusTrap<HTMLDivElement>({ active: open, onEscape: onClose });

  const summary = useMemo(() => {
    const archetype = computeArchetype(blueprint, state.quizAnswers);
    const ratedSkills = countRatedSkills(blueprint, state.skills);
    const priorities = ratedSkills > 0 ? getPrioritySkills(blueprint, state.skills) : [];
    const kitchenStars = Object.values(state.kitchen);
    const avgStars =
      kitchenStars.length > 0
        ? (kitchenStars.reduce((sum, r) => sum + r.stars, 0) / kitchenStars.length).toFixed(1)
        : null;
    const route = blueprint.routes.find((r) => r.id === state.routeId);
    const sevenDone = Object.values(state.sevenDays).filter((d) => d.done).length;
    const favoriteNames = blueprint.environments
      .filter((e) => state.favoriteEnvironments.includes(e.id))
      .map((e) => e.title);

    return { archetype, priorities, ratedSkills, avgStars, route, sevenDone, favoriteNames };
  }, [blueprint, state]);

  const handleClose = () => {
    setConfirmingReset(false);
    setImportMessage(null);
    onClose();
  };

  const handleResetConfirm = () => {
    sound.paperRustle();
    onResetSession();
    setConfirmingReset(false);
    onClose();
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const raw = await file.text();
      const ok = onImportData(raw);
      if (ok) {
        sound.passBell();
        setImportMessage({ kind: "ok", text: "Đã nhập dữ liệu dự phòng thành công." });
      } else {
        setImportMessage({
          kind: "error",
          text: "File này không đúng định dạng dữ liệu hồ sơ. Hãy chọn lại file đã tải từ Sổ tay.",
        });
      }
    } catch {
      setImportMessage({
        kind: "error",
        text: "Chưa đọc được file. Hãy thử chọn lại file dữ liệu đã tải từ Sổ tay.",
      });
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[90]">
          <motion.button
            type="button"
            aria-label="Đóng sổ tay"
            className="absolute inset-0 bg-espresso/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />
          <motion.div
            ref={trapRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="notebook-title"
            tabIndex={-1}
            className="absolute right-0 top-0 flex max-h-[100dvh] w-[min(92vw,420px)] flex-col bg-paper text-ink shadow-2xl outline-none"
            style={{
              height: "100dvh",
              paddingTop: "env(safe-area-inset-top)",
              paddingBottom: "env(safe-area-inset-bottom)",
            }}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
          >
            <div className="flex items-center justify-between gap-3 border-b border-hairline px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={withBasePath("/avatar-soc.png")}
                  alt=""
                  width={44}
                  height={44}
                  className="h-11 w-11 shrink-0 rounded-full border border-hairline object-cover"
                />
                <div className="min-w-0">
                  <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-accent">
                    Sổ tay hành trình
                  </p>
                  <h2 id="notebook-title" className="mt-1 truncate font-display text-xl font-medium leading-tight">
                    {state.plan.nameClass.trim() || "Hồ sơ của em"}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Đóng sổ tay"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-hairline transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent"
              >
                <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
              <ol className="space-y-1.5">
                {statuses.map((chapter) => (
                  <li key={chapter.id}>
                    <button
                      type="button"
                      onClick={() => {
                        handleClose();
                        router.push(chapter.route);
                      }}
                      className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-hairline bg-linen/60 px-3.5 text-left transition-transform active:scale-[0.99] [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent"
                    >
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-[12px]",
                          chapter.done
                            ? "border-herb bg-[#EAF0E4] text-herb"
                            : "border-hairline bg-paper text-ink-muted",
                        )}
                        aria-hidden="true"
                      >
                        {chapter.done ? <Check className="h-4 w-4" strokeWidth={1.5} /> : chapter.no}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{chapter.label}</span>
                        <span className="block text-xs text-ink-muted">
                          {chapter.done ? "Đã hoàn thành" : "Chạm để đi tới chặng này"}
                        </span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-ink-faint" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ol>

              <div className="mt-6 border-t border-hairline pt-5">
                <h3 className="font-mono text-[12px] uppercase tracking-[0.12em] text-ink-muted">
                  Tóm tắt đã lưu
                </h3>
                <dl className="mt-3 space-y-3 text-sm leading-relaxed">
                  <div>
                    <dt className="text-ink-muted">Hình mẫu nghề nghiệp</dt>
                    <dd className="font-medium">
                      {summary.archetype ? summary.archetype.title : "Chưa làm trắc nghiệm Mục 01"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Điểm mạnh đã chọn</dt>
                    <dd className="font-medium">
                      {state.strengths.length > 0
                        ? `${state.strengths.length} điểm mạnh`
                        : "Chưa chọn — cần từ 3 điểm mạnh cho Mục 01"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Môi trường yêu thích</dt>
                    <dd className="font-medium">
                      {summary.favoriteNames.length > 0 ? summary.favoriteNames.join(" · ") : "Chưa chọn môi trường nào"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">{blueprint.ui.inspectionTitle}</dt>
                    <dd className="font-medium">
                      {summary.avgStars
                        ? `Đã kiểm duyệt ${Object.keys(state.kitchen).length} lượt · trung bình ${summary.avgStars} sao`
                        : "Chưa vào trạm kiểm duyệt"}
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          router.push("/muc-02-kham-pha#thepass");
                        }}
                        className="ml-2 font-medium text-accent-deep underline decoration-hairline underline-offset-4"
                      >
                        {summary.avgStars ? "Chơi lại" : "Chơi ngay"}
                      </button>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Hành trang đã đánh giá</dt>
                    <dd className="font-medium">
                      {summary.ratedSkills > 0
                        ? `${summary.ratedSkills}/${blueprint.skills.length} kỹ năng · Ưu tiên rèn: ${summary.priorities.map((p) => p.label).join(", ")}`
                        : "Chưa chấm kỹ năng nào — cần vào Mục 04"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Lộ trình sau THCS</dt>
                    <dd className="font-medium">{summary.route ? summary.route.title : "Chưa chọn lộ trình"}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Thử thách 7 ngày</dt>
                    <dd className="font-medium">{summary.sevenDone}/7 ngày đã đóng dấu “ĐẠT!”</dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-hairline px-5 py-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.softTick();
                    onExportData();
                  }}
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-paper transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-hover"
                >
                  <Download className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  Tải dự phòng (.json)
                </button>
                <label className="flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-control bg-paper px-4 text-sm font-medium text-ink transition-transform focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent">
                  <Upload className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  Nhập dữ liệu
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="sr-only"
                    aria-label="Chọn file dữ liệu hồ sơ để nhập"
                    onChange={handleImportFile}
                  />
                </label>
              </div>
              {importMessage ? (
                <p
                  role={importMessage.kind === "error" ? "alert" : "status"}
                  className={`rounded-2xl px-4 py-2.5 text-[13px] leading-relaxed ${
                    importMessage.kind === "error"
                      ? "border border-accent/50 bg-[#FDECE6] text-ink"
                      : "border border-herb/40 bg-[#EAF0E4] text-ink"
                  }`}
                >
                  {importMessage.text}
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-accent px-4 font-mono text-[12px] uppercase tracking-[0.12em] text-accent transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent [@media(hover:hover)_and_(pointer:fine)]:hover:text-paper"
              >
                <RefreshCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Phiên học sinh mới
              </button>
            </div>
          </motion.div>
          <ConfirmDialog
            open={confirmingReset}
            title="Bắt đầu phiên học sinh mới?"
            body="Toàn bộ dữ liệu hành trình trên máy này (quiz, kỹ năng, kế hoạch, thử thách 7 ngày) sẽ bị xoá và không thể hoàn tác. Dữ liệu chỉ nằm trên máy này, không có bản sao trên máy chủ."
            confirmLabel="Xoá & bắt đầu mới"
            cancelLabel="Giữ lại dữ liệu"
            onConfirm={handleResetConfirm}
            onClose={() => setConfirmingReset(false)}
            zClassName="z-[140]"
          />
        </div>
      ) : null}
    </AnimatePresence>
  );
}
