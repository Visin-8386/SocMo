"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  FileImage,
  FileText,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  Printer,
  RefreshCcw,
  Share2,
  Trash2,
  UserRound,
} from "lucide-react";
import { useJourney } from "@/components/layout/JourneyShell";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Island3D } from "@/components/journey/sky/Island3D";
import { StudentNamePrompt } from "./StudentNamePrompt";
import { PosterA4 } from "./poster/PosterA4";
import { PosterStory } from "./poster/PosterStory";
import { PosterWide } from "./poster/PosterWide";
import { posterReviewSources } from "./poster/buildSummary";
import { useMediaFlags } from "@/hooks/useMediaFlags";
import {
  canSharePng,
  capturePosterPng,
  dataUrlToPngFile,
  detectInAppBrowser,
  printDreamPosterA4,
  sharePngFile,
  triggerImageDownload,
} from "@/lib/export";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { hasStudentName } from "@/types/career";

type PosterMode = "a4" | "png" | "wide";
type CaptureStatus = "idle" | "loading" | "ready" | "error";

function posterFilename(mode: PosterMode): string {
  return mode === "wide" ? "ho-so-uoc-mo-16x9.png" : "ho-so-uoc-mo-9x16.png";
}

function posterCaptureSize(mode: PosterMode): { width: number; height: number } {
  return mode === "wide" ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 };
}

const TAB_BASE =
  "flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-[13px] font-medium transition-colors min-[420px]:gap-2 min-[420px]:px-4 min-[420px]:text-sm";

/**
 * Trang riêng "Hồ sơ ước mơ" tại /ho-so-uoc-mo — chủ đạo là Đảo phù thủy.
 * Hiển thị chứng chỉ ở 3 khổ (A4 / 9:16 / 16:9), cho in PDF hoặc tải ảnh PNG.
 */
export function DreamPosterPage() {
  const { blueprint, state, hydrated, onPlanChange, resetAll } = useJourney();
  const reviewSources = posterReviewSources(blueprint, state);
  const [namePromptDismissed, setNamePromptDismissed] = useState(false);
  const [forceNamePrompt, setForceNamePrompt] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const hasName = hasStudentName(state.plan.nameClass);
  const showNamePrompt =
    forceNamePrompt || (hydrated && !hasName && !namePromptDismissed);
  // useSyncExternalStore: hydration dùng snapshot server (false), sau đó đọc UA thật
  // mà không cần effect/setState đồng bộ → không lệch hydration trên in-app browser.
  const isInApp = useSyncExternalStore(
    () => () => {},
    detectInAppBrowser,
    () => false,
  );
  const [mode, setMode] = useState<PosterMode>("a4");
  const [captureStatus, setCaptureStatus] = useState<CaptureStatus>("idle");
  const [pngDataUrl, setPngDataUrl] = useState<string | null>(null);
  const [pngFile, setPngFile] = useState<File | null>(null);
  const [captureAttempt, setCaptureAttempt] = useState(0);
  const [readLarge, setReadLarge] = useState(false);
  const [forceMobilePreview, setForceMobilePreview] = useState(false);

  const storyCaptureRef = useRef<HTMLDivElement | null>(null);
  const wideCaptureRef = useRef<HTMLDivElement | null>(null);
  const modeTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const captureSeqRef = useRef(0);
  const posterModes: PosterMode[] = ["a4", "png", "wide"];
  const resetCapture = useCallback(() => {
    captureSeqRef.current += 1;
    setPngDataUrl(null);
    setPngFile(null);
    setCaptureStatus("idle");
  }, []);
  const switchMode = useCallback(
    (next: PosterMode) => {
      if (next === mode) return;
      resetCapture();
      setMode(next);
    },
    [mode, resetCapture],
  );
  const retryCapture = useCallback(() => {
    resetCapture();
    setCaptureAttempt((v) => v + 1);
  }, [resetCapture]);
  const onModeTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!delta && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? posterModes.length - 1 : (index + delta + posterModes.length) % posterModes.length;
    switchMode(posterModes[next]);
    modeTabRefs.current[next]?.focus();
  };
  const flags = useMediaFlags();
  const isMobileLike =
    isInApp || flags.coarsePointer || flags.narrow || forceMobilePreview;

  const generatePng = useCallback(async () => {
    const seq = ++captureSeqRef.current;
    const node = mode === "wide" ? wideCaptureRef.current : storyCaptureRef.current;
    if (!node) {
      setCaptureStatus("error");
      return;
    }
    setCaptureStatus("loading");
    const result = await capturePosterPng(node, posterCaptureSize(mode));
    // Bỏ kết quả cũ nếu người dùng đã đổi khổ / bấm tạo lại / rời trang.
    if (seq !== captureSeqRef.current) return;
    if (result.ok && result.dataUrl) {
      setPngDataUrl(result.dataUrl);
      setPngFile(dataUrlToPngFile(result.dataUrl, posterFilename(mode)));
      setCaptureStatus("ready");
    } else {
      setPngDataUrl(null);
      setPngFile(null);
      setCaptureStatus("error");
    }
  }, [mode]);

  useEffect(() => {
    if (mode === "a4") return;
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      if (!cancelled) void generatePng();
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [mode, captureAttempt, generatePng]);

  const handleDownload = () => {
    if (!pngDataUrl) return;
    sound.softTick();
    const ok = triggerImageDownload(pngDataUrl, posterFilename(mode));
    if (!ok) setForceMobilePreview(true);
  };

  const handleShare = async () => {
    if (!pngFile) return;
    sound.softTick();
    // Gọi trực tiếp trong sự kiện chạm để không mất user activation trên iOS Safari.
    try {
      await sharePngFile(pngFile);
    } catch {
      /* người dùng hủy chia sẻ — giữ nguyên ảnh preview */
    }
  };

  const handlePrint = () => {
    sound.paperRustle();
    printDreamPosterA4();
  };

  const showShareButton = pngFile !== null && canSharePng(pngFile);

  const handleNameSubmit = (name: string) => {
    onPlanChange("nameClass", name);
    setForceNamePrompt(false);
    setNamePromptDismissed(false);
  };

  const handleNameClose = () => {
    setForceNamePrompt(false);
    setNamePromptDismissed(true);
  };

  const handleResetConfirm = () => {
    resetAll();
    setConfirmingReset(false);
  };

  return (
    <div className="dream-poster-page bg-linen text-ink">
      {/* Hero Đảo phù thủy */}
      <section className="dream-poster-hero" aria-labelledby="ho-so-title">
        <div className="relative z-[2] mx-auto grid w-full max-w-wide items-center gap-5 px-4 py-8 sm:px-5 md:grid-cols-[minmax(0,1fr)_minmax(0,380px)] md:gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,450px)] xl:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:px-8 lg:py-10">
          <div className="min-w-0 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <span className="island-banner-no" aria-hidden="true">
                ✦
              </span>
              <span className="dream-poster-hero-kicker">Đảo phù thủy</span>
            </div>
            <h1
              id="ho-so-title"
              className="dream-poster-hero-title mt-3 font-display text-[clamp(2.2rem,5vw,3.8rem)] font-medium uppercase leading-[1.05] tracking-[0.03em]"
            >
              Hồ sơ ước mơ
            </h1>
            <p className="dream-poster-hero-lead mx-auto mt-3 inline-block max-w-[46ch] rounded-2xl border border-white/25 px-4 py-2 text-[15px] font-semibold leading-relaxed md:mx-0">
              Chứng chỉ ghi tên em và {blueprint.chapters.length} chặng đã đi.
            </p>
          </div>
          <div className="mx-auto w-[min(340px,70vw)] md:w-full">
            <Island3D theme="phep-thuat" priority />
          </div>
        </div>
      </section>

      <section className="relative z-[1] mx-auto w-full max-w-wide px-4 py-8 sm:px-5 lg:px-8 lg:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/muc-05-hanh-dong"
            onClick={() => sound.paperRustle()}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-control bg-paper px-4 font-mono text-[12px] uppercase tracking-[0.12em] text-ink-muted transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Mục 05
          </Link>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-accent-deep">
              Chủ đề số {blueprint.edition} · {blueprint.careerName}
            </p>
            <button
              type="button"
              onClick={() => {
                sound.softTick();
                setForceNamePrompt(true);
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-control bg-paper px-4 text-[13px] font-medium text-ink transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent"
            >
              <UserRound className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              {hasName ? state.plan.nameClass.trim() : "Nhập tên & lớp"}
            </button>
          </div>
        </div>

        {/* Chọn khổ */}
        <div
          className="mt-5 rounded-full border border-control bg-paper p-1"
          role="tablist"
          aria-label="Chọn khổ hồ sơ"
        >
          <div className="flex gap-1">
            <button
              ref={(el) => { modeTabRefs.current[0] = el; }}
              type="button"
              role="tab"
              id="poster-mode-a4"
              aria-selected={mode === "a4"}
              aria-controls="poster-mode-panel"
              tabIndex={mode === "a4" ? 0 : -1}
              onKeyDown={(e) => onModeTabKeyDown(e, 0)}
              onClick={() => {
                sound.softTick();
                switchMode("a4");
              }}
              className={cn(
                TAB_BASE,
                mode === "a4"
                  ? "bg-ink text-paper"
                  : "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink",
              )}
            >
              <FileText className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="truncate">A4 · In/PDF</span>
            </button>
            <button
              ref={(el) => { modeTabRefs.current[1] = el; }}
              type="button"
              role="tab"
              id="poster-mode-png"
              aria-selected={mode === "png"}
              aria-controls="poster-mode-panel"
              tabIndex={mode === "png" ? 0 : -1}
              onKeyDown={(e) => onModeTabKeyDown(e, 1)}
              onClick={() => {
                sound.softTick();
                switchMode("png");
              }}
              className={cn(
                TAB_BASE,
                mode === "png"
                  ? "bg-accent text-paper"
                  : "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink",
              )}
            >
              <FileImage className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="truncate">9:16 · Dọc</span>
            </button>
            <button
              ref={(el) => { modeTabRefs.current[2] = el; }}
              type="button"
              role="tab"
              id="poster-mode-wide"
              aria-selected={mode === "wide"}
              aria-controls="poster-mode-panel"
              tabIndex={mode === "wide" ? 0 : -1}
              onKeyDown={(e) => onModeTabKeyDown(e, 2)}
              onClick={() => {
                sound.softTick();
                switchMode("wide");
              }}
              className={cn(
                TAB_BASE,
                mode === "wide"
                  ? "bg-accent text-paper"
                  : "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink",
              )}
            >
              <Monitor className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="truncate">16:9 · Ngang</span>
            </button>
          </div>
        </div>

        {/* Chứng chỉ */}
        <div
          id="poster-mode-panel"
          role="tabpanel"
          aria-labelledby={`poster-mode-${mode}`}
          className="mt-7"
        >
          {mode === "a4" ? (
            <div className="mx-auto w-full max-w-[640px]">
              <div className="mb-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    sound.softTick();
                    setReadLarge((v) => !v);
                  }}
                  aria-pressed={readLarge}
                  className="flex min-h-11 items-center gap-1.5 rounded-full border border-control bg-paper px-4 font-mono text-[12px] uppercase tracking-[0.12em] text-ink-muted transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent"
                >
                  {readLarge ? (
                    <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  )}
                  {readLarge ? "Vừa khung" : "Cỡ đọc lớn"}
                </button>
              </div>
              <div
                style={readLarge ? undefined : { width: "min(100%, 540px)" }}
                className="mx-auto max-w-full"
              >
                <PosterA4 blueprint={blueprint} state={state} />
              </div>
              {isInApp ? (
                <p className="mt-4 rounded-2xl border border-honey/50 bg-[#FEF3DC] px-4 py-3 text-[13px] leading-relaxed text-honey-deep">
                  Gợi ý: mở bằng Chrome/Safari để in A4 chuẩn 1 trang, hoặc tải ảnh 9:16 / 16:9.
                </p>
              ) : null}
            </div>
          ) : (
            <div>
              {mode === "wide" ? (
                <div className="mx-auto w-full max-w-[760px] overflow-hidden rounded-xl border border-hairline shadow-[0_30px_70px_-35px_rgba(28,25,23,0.6)]">
                  <PosterWide blueprint={blueprint} state={state} captureRef={wideCaptureRef} />
                </div>
              ) : (
                <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-xl border border-hairline shadow-[0_30px_70px_-35px_rgba(28,25,23,0.6)]">
                  <PosterStory blueprint={blueprint} state={state} captureRef={storyCaptureRef} />
                </div>
              )}

              <div aria-live="polite" className="mx-auto mt-5 max-w-[620px]">
                {captureStatus === "loading" ? (
                  <p className="flex items-center justify-center gap-2 rounded-2xl border border-hairline bg-paper px-4 py-3.5 text-sm text-ink-muted">
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} aria-hidden="true" />
                    {mode === "wide" ? "Đang tạo ảnh 1920×1080…" : "Đang tạo ảnh 1080×1920…"}
                  </p>
                ) : captureStatus === "error" ? (
                  <div className="rounded-2xl border border-accent/50 bg-[#FDECE6] px-4 py-3.5 text-center">
                    <p className="text-sm leading-relaxed text-ink">
                      Chưa tạo được ảnh trên trình duyệt này. Em có thể chụp ảnh màn hình phần xem
                      trước ở trên, hoặc thử lại.
                    </p>
                    <button
                      type="button"
                      onClick={retryCapture}
                      className="mt-2.5 min-h-11 rounded-full bg-accent px-5 text-sm font-medium text-paper transition-transform active:scale-[0.98]"
                    >
                      Thử tạo ảnh lại
                    </button>
                  </div>
                ) : pngDataUrl ? (
                  <div className="space-y-3">
                    {isMobileLike ? (
                      <figure className="overflow-hidden rounded-3xl border border-hairline bg-paper">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={pngDataUrl}
                          alt={
                            mode === "wide"
                              ? "Ảnh hồ sơ ước mơ khổ ngang 16:9 vừa tạo"
                              : "Ảnh hồ sơ ước mơ khổ dọc 9:16 vừa tạo"
                          }
                          className="mx-auto max-h-[min(56dvh,520px)] w-auto max-w-full"
                        />
                        <figcaption className="border-t border-hairline px-4 py-3 text-center text-[13px] font-medium text-ink">
                          Nhấn giữ vào ảnh để lưu vào Thư viện ảnh
                        </figcaption>
                      </figure>
                    ) : null}
                    <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                      <button
                        type="button"
                        onClick={handleDownload}
                        className="flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-accent px-6 font-medium text-paper transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-hover"
                      >
                        <FileImage className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                        {mode === "wide" ? "Tải ảnh PNG 16:9" : "Tải ảnh PNG 9:16"}
                      </button>
                      {showShareButton ? (
                        <button
                          type="button"
                          onClick={() => void handleShare()}
                          className="flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-ink bg-paper px-6 font-medium text-ink transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-linen"
                        >
                          <Share2 className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                          Chia sẻ / Lưu ảnh
                        </button>
                      ) : null}
                    </div>
                    {isInApp ? (
                      <p className="text-center text-[12.5px] leading-snug text-ink-muted">
                        Đang mở trong ứng dụng, hãy nhấn giữ ảnh phía trên để lưu vào máy.
                      </p>
                    ) : flags.coarsePointer ? (
                      <p className="text-center text-[12.5px] leading-snug text-ink-muted">
                        Trên điện thoại, ảnh xem trước phía trên luôn có sẵn để nhấn giữ lưu tay.
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>

        {/* Hành động */}
        <div className="mt-7 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row">
          {mode === "a4" ? (
            <button
              type="button"
              onClick={handlePrint}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-ink px-7 font-medium text-paper transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-hover"
            >
              <Printer className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              In / Lưu PDF A4
            </button>
          ) : (
            <button
              type="button"
              onClick={retryCapture}
              disabled={captureStatus === "loading"}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-control bg-paper px-7 font-medium text-ink transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCcw className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              Tạo lại ảnh
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              sound.softTick();
              setConfirmingReset(true);
            }}
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-accent px-7 font-medium text-accent-deep transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FDECE6]"
          >
            <Trash2 className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            Làm lại từ đầu
          </button>
        </div>

        {reviewSources.length > 0 ? (
          <p className="mx-auto mt-6 max-w-[62ch] text-center text-[12.5px] italic leading-relaxed text-ink-muted">
            Nguồn tham chiếu: {reviewSources.join(" · ")} — cần người lớn duyệt.
          </p>
        ) : null}
      </section>

      {showNamePrompt ? (
        <StudentNamePrompt
          initialName={hasName ? state.plan.nameClass : ""}
          onSubmit={handleNameSubmit}
          onClose={handleNameClose}
        />
      ) : null}

      <ConfirmDialog
        open={confirmingReset}
        title="Làm lại hành trình từ đầu?"
        body="Toàn bộ dữ liệu (quiz, môi trường, kỹ năng, lộ trình, thử thách 7 ngày và kế hoạch) trên máy này sẽ bị xoá. Hồ sơ sẽ trở về bản trắng để em bắt đầu lại."
        confirmLabel="Xoá & làm lại"
        cancelLabel="Giữ hồ sơ"
        onConfirm={handleResetConfirm}
        onClose={() => setConfirmingReset(false)}
        zClassName="z-[140]"
      />
    </div>
  );
}
