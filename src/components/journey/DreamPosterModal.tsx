"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  FileImage,
  FileText,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  Printer,
  RefreshCcw,
  Share2,
  X,
} from "lucide-react";
import type { CareerBlueprint, JourneyState } from "@/types/career";
import { PosterA4 } from "./poster/PosterA4";
import { PosterStory } from "./poster/PosterStory";
import { PosterWide } from "./poster/PosterWide";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useMediaFlags } from "@/hooks/useMediaFlags";
import {
  canSharePng,
  capturePosterPng,
  dataUrlToPngFile,
  detectInAppBrowser,
  printDreamPosterA4,
  triggerImageDownload,
} from "@/lib/export";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";

interface DreamPosterModalProps {
  open: boolean;
  onClose: () => void;
  blueprint: CareerBlueprint;
  state: JourneyState;
  onResetAll: () => void;
}

type PosterMode = "a4" | "png" | "wide";
type CaptureStatus = "idle" | "loading" | "ready" | "error";

function posterFilename(mode: PosterMode): string {
  return mode === "wide" ? "ho-so-uoc-mo-16x9.png" : "ho-so-uoc-mo-9x16.png";
}

function posterCaptureSize(mode: PosterMode): { width: number; height: number } {
  return mode === "wide" ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 };
}

/** Chiều rộng bản xem trước để toàn bộ tờ chứng chỉ vừa khung màn hình (kể cả ngang). */
const A4_FIT_WIDTH = "min(620px, max(140px, calc((100dvh - 265px) * 0.7072)))";
const STORY_FIT_WIDTH = "min(340px, max(120px, calc((100dvh - 250px) * 0.5625)))";
const WIDE_FIT_WIDTH = "min(640px, max(220px, calc((100dvh - 250px) * 1.7778)))";

export function DreamPosterModal({
  open,
  onClose,
  blueprint,
  state,
  onResetAll,
}: DreamPosterModalProps) {
  // Component chỉ mount khi modal mở (dynamic import phía page), nên khởi tạo
  // theo thiết bị bằng lazy initializer là đủ — không cần effect đồng bộ state.
  const [isInApp] = useState<boolean>(() =>
    typeof window === "undefined" ? false : detectInAppBrowser(),
  );
  const [isMobileLike, setIsMobileLike] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(pointer: coarse)").matches ||
      detectInAppBrowser() ||
      window.innerWidth < 768
    );
  });
  const [mode, setMode] = useState<PosterMode>(() => {
    if (typeof window === "undefined") return "a4";
    return window.matchMedia("(pointer: coarse)").matches ||
      detectInAppBrowser() ||
      window.innerWidth < 768
      ? "png"
      : "a4";
  });
  const [captureStatus, setCaptureStatus] = useState<CaptureStatus>("idle");
  const [pngDataUrl, setPngDataUrl] = useState<string | null>(null);
  const [pngFile, setPngFile] = useState<File | null>(null);
  const [captureAttempt, setCaptureAttempt] = useState(0);
  const [readLarge, setReadLarge] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const storyCaptureRef = useRef<HTMLDivElement | null>(null);
  const wideCaptureRef = useRef<HTMLDivElement | null>(null);
  const trapRef = useFocusTrap<HTMLDivElement>({ active: open, onEscape: onClose });
  const flags = useMediaFlags();

  const generatePng = useCallback(async () => {
    const node = mode === "wide" ? wideCaptureRef.current : storyCaptureRef.current;
    if (!node) {
      setCaptureStatus("error");
      return;
    }
    setCaptureStatus("loading");
    const result = await capturePosterPng(node, posterCaptureSize(mode));
    if (result.ok && result.dataUrl) {
      setPngDataUrl(result.dataUrl);
      // Tạo sẵn File ngay khi ảnh sẵn sàng để nút Chia sẻ dùng được ngay trong cú chạm.
      setPngFile(dataUrlToPngFile(result.dataUrl, posterFilename(mode)));
      setCaptureStatus("ready");
    } else {
      setPngDataUrl(null);
      setPngFile(null);
      setCaptureStatus("error");
    }
  }, [mode]);

  // Tạo ảnh PNG ngay khi mở tab ảnh (9:16 hoặc 16:9), thay vì chờ bấm nút tải.
  useEffect(() => {
    if (!open || mode === "a4") return;
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      if (!cancelled) void generatePng();
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [open, mode, captureAttempt, generatePng]);

  const handleDownload = () => {
    if (!pngDataUrl) return;
    sound.softTick();
    const ok = triggerImageDownload(pngDataUrl, posterFilename(mode));
    // Nếu bị chặn (WebView/Safari), ảnh preview đã hiện sẵn bên dưới để nhấn giữ lưu tay.
    if (!ok) setIsMobileLike(true);
  };

  const handleShare = async () => {
    if (!pngFile) return;
    sound.softTick();
    try {
      const { sharePngFile } = await import("@/lib/export");
      await sharePngFile(pngFile);
    } catch {
      /* người dùng hủy chia sẻ — giữ nguyên ảnh preview */
    }
  };

  const handlePrint = () => {
    sound.paperRustle();
    printDreamPosterA4();
  };

  const handleResetConfirm = () => {
    onResetAll();
    setConfirmingReset(false);
    onClose();
  };

  const showShareButton = pngFile !== null && canSharePng(pngFile);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-5">
          <motion.button
            type="button"
            aria-label="Đóng hồ sơ ước mơ"
            className="absolute inset-0 bg-espresso/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={trapRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="poster-modal-title"
            tabIndex={-1}
            className="relative flex max-h-[100dvh] w-full max-w-[860px] flex-col overflow-hidden rounded-[28px] bg-linen text-ink shadow-2xl outline-none"
            style={{
              paddingTop: "env(safe-area-inset-top)",
              paddingBottom: "env(safe-area-inset-bottom)",
            }}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Đầu modal */}
            <div className="flex shrink-0 items-start justify-between gap-3 px-4 pt-4 [@media(max-height:500px)]:pt-2 sm:px-7 sm:pt-6">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent-deep [@media(max-height:460px)]:hidden sm:text-[11px]">
                  Hồ sơ ước mơ · Chủ đề số {blueprint.edition}
                </p>
                <h2
                  id="poster-modal-title"
                  className="mt-1.5 line-clamp-2 font-display text-[20px] font-medium leading-tight [@media(max-height:500px)]:mt-0 [@media(max-height:500px)]:text-[17px] sm:text-[28px]"
                >
                  {blueprint.ui.posterCta.toLowerCase().replace(/^./, (c) => c.toUpperCase())}
                </h2>
                <p className="mt-1 max-w-[62ch] text-[13px] leading-relaxed text-ink-muted [@media(max-height:540px)]:hidden sm:text-sm">
                  {mode === "a4"
                    ? "Khổ A4 chuẩn 1 trang để in hoặc lưu PDF."
                    : mode === "wide"
                      ? "Khổ ngang 16:9 (1920×1080) để trình chiếu hoặc chia sẻ màn hình rộng."
                      : "Khổ dọc 9:16 để lưu ảnh và chia sẻ cùng gia đình."}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng hồ sơ ước mơ"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-control bg-paper transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent"
              >
                <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            {/* Chuyển chế độ A4 | 9:16 | 16:9 */}
            <div className="shrink-0 px-4 pt-3 [@media(max-height:500px)]:pt-1.5 sm:px-7 sm:pt-4" role="tablist" aria-label="Chọn khổ hồ sơ">
              <div className="flex rounded-full border border-control bg-paper p-1">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "a4"}
                  onClick={() => {
                    sound.softTick();
                    setMode("a4");
                  }}
                  className={cn(
                    "flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-1.5 text-[12px] font-medium transition-colors [@media(max-height:500px)]:min-h-9 min-[420px]:gap-2 min-[420px]:px-4 min-[420px]:text-sm",
                    mode === "a4" ? "bg-ink text-paper" : "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink",
                  )}
                >
                  <FileText className="hidden h-4 w-4 shrink-0 min-[380px]:block" strokeWidth={1.5} aria-hidden="true" />
                  <span className="truncate">A4 · In/PDF</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "png"}
                  onClick={() => {
                    sound.softTick();
                    setMode("png");
                  }}
                  className={cn(
                    "flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-1.5 text-[12px] font-medium transition-colors [@media(max-height:500px)]:min-h-9 min-[420px]:gap-2 min-[420px]:px-4 min-[420px]:text-sm",
                    mode === "png" ? "bg-accent text-paper" : "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink",
                  )}
                >
                  <FileImage className="hidden h-4 w-4 shrink-0 min-[380px]:block" strokeWidth={1.5} aria-hidden="true" />
                  <span className="truncate">9:16 · Dọc</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "wide"}
                  onClick={() => {
                    sound.softTick();
                    setMode("wide");
                  }}
                  className={cn(
                    "flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-1.5 text-[12px] font-medium transition-colors [@media(max-height:500px)]:min-h-9 min-[420px]:gap-2 min-[420px]:px-4 min-[420px]:text-sm",
                    mode === "wide" ? "bg-accent text-paper" : "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink",
                  )}
                >
                  <Monitor className="hidden h-4 w-4 shrink-0 min-[380px]:block" strokeWidth={1.5} aria-hidden="true" />
                  <span className="truncate">16:9 · Ngang</span>
                </button>
              </div>
            </div>

            {/* Vùng cuộn nội dung — chiếm phần còn lại của màn hình, không đẩy chân modal */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 [@media(max-height:500px)]:py-2 sm:px-7 sm:py-5">
              {mode === "a4" ? (
                <div className="mx-auto w-full max-w-[620px]">
                  <div className="mb-2.5 flex justify-end [@media(max-height:500px)]:mb-1">
                    <button
                      type="button"
                      onClick={() => {
                        sound.softTick();
                        setReadLarge((v) => !v);
                      }}
                      aria-pressed={readLarge}
                      className="flex min-h-11 items-center gap-1.5 rounded-full border border-control bg-paper px-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted transition-transform active:scale-[0.98] [@media(max-height:500px)]:min-h-9 [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent"
                    >
                      {readLarge ? (
                        <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                      ) : (
                        <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                      )}
                      {readLarge ? "Vừa màn hình" : "Cỡ đọc lớn"}
                    </button>
                  </div>
                  <div
                    style={readLarge ? undefined : { width: A4_FIT_WIDTH }}
                    className="mx-auto max-w-full"
                  >
                    <PosterA4 blueprint={blueprint} state={state} />
                  </div>
                  {isInApp ? (
                    <p className="mt-4 rounded-2xl border border-honey/50 bg-[#FEF3DC] px-4 py-3 text-[13px] leading-relaxed text-honey-deep">
                      Gợi ý: Mở bằng Chrome/Safari để in A4 chuẩn 1 trang, hoặc tải ảnh 9:16 / 16:9 dùng ngay.
                    </p>
                  ) : null}
                </div>
              ) : (
                <div>
                  {/* Nguồn chụp: render ở kích thước preview, clone phẳng xử lý ở khâu xuất */}
                  {mode === "wide" ? (
                    <div
                      style={{ width: WIDE_FIT_WIDTH }}
                      className="mx-auto max-w-full overflow-hidden rounded-md shadow-[0_30px_70px_-35px_rgba(28,25,23,0.6)]"
                    >
                      <PosterWide blueprint={blueprint} state={state} captureRef={wideCaptureRef} />
                    </div>
                  ) : (
                    <div
                      style={{ width: STORY_FIT_WIDTH }}
                      className="mx-auto max-w-full overflow-hidden rounded-md shadow-[0_30px_70px_-35px_rgba(28,25,23,0.6)]"
                    >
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
                          Chưa tạo được ảnh trên trình duyệt này. Em có thể chụp ảnh màn hình
                          phần xem trước ở trên, hoặc thử lại.
                        </p>
                        <button
                          type="button"
                          onClick={() => setCaptureAttempt((v) => v + 1)}
                          className="mt-2.5 min-h-11 rounded-full bg-accent px-5 text-sm font-medium text-paper transition-transform active:scale-[0.98]"
                        >
                          Thử tạo ảnh lại
                        </button>
                      </div>
                    ) : pngDataUrl ? (
                      <div className="space-y-3">
                        {/* Mobile/in-app: luôn hiện ảnh preview để nhấn giữ lưu tay */}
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
                              className="mx-auto max-h-[min(40dvh,440px)] w-auto max-w-full"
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

            {/* Chân modal luôn nằm trong màn hình */}
            <div className="flex shrink-0 flex-col gap-2.5 border-t border-hairline px-4 py-3 [@media(max-height:500px)]:gap-1.5 [@media(max-height:500px)]:py-2 sm:flex-row sm:items-center sm:px-7 sm:py-4">
              {mode === "a4" ? (
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-ink px-6 font-medium text-paper transition-transform active:scale-[0.98] [@media(max-height:500px)]:min-h-10 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-hover"
                >
                  <Printer className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  In / Lưu PDF A4
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCaptureAttempt((v) => v + 1)}
                  disabled={captureStatus === "loading"}
                  className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full border border-control bg-paper px-6 font-medium text-ink transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 [@media(max-height:500px)]:min-h-10"
                >
                  <RefreshCcw className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  Tạo lại ảnh
                </button>
              )}
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-accent px-6 font-medium text-accent-deep transition-transform active:scale-[0.98] [@media(max-height:500px)]:min-h-10 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FDECE6]"
              >
                <RefreshCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Làm lại từ đầu
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmingReset}
        title="Làm lại hành trình từ đầu?"
        body="Toàn bộ dữ liệu (quiz, môi trường, kỹ năng, lộ trình, thử thách 7 ngày và kế hoạch) trên máy này sẽ bị xoá. Hồ sơ đang xem cũng sẽ đóng lại."
        confirmLabel="Xoá & làm lại"
        cancelLabel="Giữ hồ sơ"
        onConfirm={handleResetConfirm}
        onClose={() => setConfirmingReset(false)}
        zClassName="z-[140]"
      />
    </AnimatePresence>
  );
}
