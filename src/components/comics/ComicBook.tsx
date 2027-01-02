"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { BookOpen, ChevronLeft, ChevronRight, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { SPREADS, folioLabelForSpread } from "@/data/comic/hop-mau-bien-mat";
import { BASE_PATH, withBasePath } from "@/lib/base-path";
import { ComicReaderText } from "./ComicReaderText";
import type { ComicEngineHandle, ComicEngineState } from "./engine/comicEngine";

const SOUND_KEY = "viet-len-uoc-mo:comic-sound";

const soundListeners = new Set<() => void>();
function readComicSound(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SOUND_KEY) === "1";
  } catch {
    return false;
  }
}
function subscribeComicSound(onChange: () => void): () => void {
  soundListeners.add(onChange);
  const onStorage = () => onChange();
  window.addEventListener("storage", onStorage);
  return () => {
    soundListeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}
function writeComicSound(enabled: boolean): void {
  try {
    window.localStorage.setItem(SOUND_KEY, enabled ? "1" : "0");
  } catch {
    /* storage bị khoá */
  }
  soundListeners.forEach((cb) => cb());
}

export interface ComicBookProps {
  /** CTA “Vào Trạm Kiểm Duyệt” (khi nhúng trong FlipbookComic để đóng toàn màn hình + cuộn tới #thepass). */
  onGoToThePass?: () => void;
  /** Trang đứng riêng /truyen-tranh: phủ kín viewport, phím hoạt động toàn cục. */
  standalone?: boolean;
  /** "window": phím mũi tên hoạt động toàn cục (toàn màn hình / tab riêng); "focus": chỉ khi focus trong khối. */
  keyboardScope?: "focus" | "window";
  className?: string;
}

type ViewMode = "3d" | "text";

/**
 * Cuốn truyện tranh 3D “Hộp mẫu biến mất”.
 * - Poster tĩnh + nút “Mở truyện” hiện ngay; engine chỉ được dynamic import khi khối cách viewport ≤ 400px.
 * - Engine WebGL dựng sách bìa cứng trên bàn bếp, lật tờ giấy cong; thanh điều khiển nổi ở đáy.
 * - “Bản chữ” là bản DOM đầy đủ (trợ năng + fallback khi không có WebGL / engine lỗi).
 */
export function ComicBook({ onGoToThePass, standalone = false, keyboardScope = "focus", className }: ComicBookProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageMountRef = useRef<HTMLDivElement | null>(null);
  const textScrollRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ComicEngineHandle | null>(null);
  const permanentFailRef = useRef(false);
  const reducedRef = useRef(false);
  const soundRef = useRef(false);
  /** Trước khi chuyển sang Bản chữ, sách có đang đóng ở bìa không (để trả lại đúng trạng thái). */
  const coverBeforeTextRef = useRef(false);

  const [inView, setInView] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [engineReady, setEngineReady] = useState(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [fallbackReason, setFallbackReason] = useState<"webgl" | "context" | null>(null);
  const [comicState, setComicState] = useState<ComicEngineState | null>(null);
  const [view, setView] = useState<ViewMode>("3d");
  const [textSpread, setTextSpread] = useState(0);
  const soundOn = useSyncExternalStore(
    subscribeComicSound,
    readComicSound,
    () => false,
  );
  const [reducedMotion, setReducedMotion] = useState(false);

  const ctaHref = `${withBasePath("/muc-02-kham-pha")}#thepass`;

  /* -------- giảm chuyển động & tuỳ chọn âm thanh -------- */
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      reducedRef.current = mq.matches;
      setReducedMotion(mq.matches);
    };
    apply();
    mq.addEventListener?.("change", apply);
    return () => mq.removeEventListener?.("change", apply);
  }, []);

  useEffect(() => {
    soundRef.current = soundOn;
    engineRef.current?.setSoundEnabled(soundOn && !reducedMotion);
  }, [soundOn, reducedMotion, engineReady]);

  useEffect(() => {
    engineRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  /* ------------------------------ quan sát vào khung ------------------------------ */
  useEffect(() => {
    const el = rootRef.current;
    if (!el || inView) return;
    if (typeof IntersectionObserver === "undefined") {
      const timer = window.setTimeout(() => setInView(true), 0);
      return () => window.clearTimeout(timer);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [inView]);

  /* --------------------------- khởi tạo engine (lười) --------------------------- */
  useEffect(() => {
    if (!inView || engineRef.current || permanentFailRef.current) return;
    const mount = stageMountRef.current;
    if (!mount) return;
    let cancelled = false;
    let contextLostDuringInit = false;
    let engine: ComicEngineHandle | null = null;
    setEngineError(null);
    // Dọn canvas còn sót từ lần khởi tạo lỗi trước (nếu có) trước khi dựng engine mới.
    mount.replaceChildren();

    (async () => {
      try {
        const mod = await import("./engine/comicEngine");
        if (cancelled) return;
        const params = new URLSearchParams(window.location.search);
        const tierParam = params.get("tier");
        const tierOverride = tierParam === "high" || tierParam === "mid" || tierParam === "low" ? tierParam : undefined;
        let savedSound = false;
        try {
          savedSound = window.localStorage.getItem(SOUND_KEY) === "1";
        } catch {
          savedSound = false;
        }
        const created = await mod.createComicEngine({
          container: mount,
          basePath: BASE_PATH,
          tier: tierOverride,
          allowDowngrade: !tierOverride,
          soundEnabled: savedSound && !reducedRef.current,
          onState: (s) => {
            if (!cancelled && !contextLostDuringInit) setComicState(s);
          },
          onReady: () => {
            if (!cancelled && !contextLostDuringInit) {
              setEngineReady(true);
              setFallbackReason(null);
            }
          },
          onContextLost: () => {
            contextLostDuringInit = true;
            if (cancelled) return;
            permanentFailRef.current = true;
            setFallbackReason("context");
            setEngineReady(false);
            setComicState(null);
            if (engine) {
              try {
                engine.dispose();
              } catch {
                /* bỏ qua */
              }
              engine = null;
              engineRef.current = null;
            }
            setView("text");
          },
        });
        if (cancelled || contextLostDuringInit) {
          // Unmount hoặc mất context trong lúc tải font/ảnh: dọn engine vừa tạo, không nhận vào UI.
          try {
            created.dispose();
          } catch {
            /* bỏ qua */
          }
          return;
        }
        engine = created;
        engineRef.current = created;
        setEngineReady(true);
        setComicState(created.getState());
        created.setSoundEnabled(soundRef.current && !reducedRef.current);
        created.setReducedMotion(reducedRef.current);
      } catch (err) {
        if (cancelled || contextLostDuringInit) return;
        const code = (err as { code?: string } | null)?.code;
        if (code === "webgl-unavailable") {
          permanentFailRef.current = true;
          setFallbackReason("webgl");
          setEngineReady(false);
          setView("text");
        } else {
          setEngineError("Không tải được bản 3D của truyện. Kiểm tra kết nối rồi thử lại, hoặc đọc Bản chữ.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [inView, attempt]);

  // Dọn engine khi unmount.
  useEffect(() => {
    return () => {
      try {
        engineRef.current?.dispose();
      } catch {
        /* bỏ qua */
      }
      engineRef.current = null;
    };
  }, []);

  /* --------------------------------- điều hướng --------------------------------- */
  const scrollTextTop = useCallback(() => {
    textScrollRef.current?.scrollTo({ top: 0 });
  }, []);

  const goPrev = useCallback(() => {
    if (view === "text") {
      if (textSpread <= 0) return;
      coverBeforeTextRef.current = false;
      setTextSpread((s) => Math.max(0, s - 1));
      scrollTextTop();
      return;
    }
    engineRef.current?.prev();
  }, [view, textSpread, scrollTextTop]);

  const goNext = useCallback(() => {
    if (view === "text") {
      if (textSpread >= SPREADS.length - 1) return;
      coverBeforeTextRef.current = false;
      setTextSpread((s) => Math.min(SPREADS.length - 1, s + 1));
      scrollTextTop();
      return;
    }
    engineRef.current?.next();
  }, [view, textSpread, scrollTextTop]);

  const handleRestart = useCallback(() => {
    if (view === "text") {
      if (textSpread !== 0) coverBeforeTextRef.current = false;
      setTextSpread(0);
      scrollTextTop();
      return;
    }
    engineRef.current?.restart();
  }, [view, textSpread, scrollTextTop]);

  const toggleView = useCallback(() => {
    if (view === "3d") {
      const target = comicState?.spread ?? -1;
      coverBeforeTextRef.current = target < 0;
      setTextSpread(target < 0 ? 0 : target);
      setView("text");
      requestAnimationFrame(() => scrollTextTop());
      return;
    }
    const engine = engineRef.current;
    if (!engine) {
      // Engine chưa dựng được (lỗi tạm thời): thử khởi tạo lại rồi quay về 3D.
      if (engineError !== null && fallbackReason === null && !permanentFailRef.current) {
        coverBeforeTextRef.current = false;
        permanentFailRef.current = false;
        setEngineError(null);
        setAttempt((a) => a + 1);
        setView("3d");
      }
      return;
    }
    // Chỉ trả về bìa đóng khi lúc vào Bản chữ sách đang đóng và người đọc chưa rời spread 0.
    const stayAtCover = coverBeforeTextRef.current && textSpread === 0;
    coverBeforeTextRef.current = false;
    setView("3d");
    requestAnimationFrame(() => {
      if (stayAtCover) {
        engine.restart();
      } else {
        engine.goToSpread(textSpread);
      }
      engine.resize();
      setComicState(engine.getState());
    });
  }, [view, comicState, textSpread, engineError, fallbackReason, scrollTextTop]);

  const toggleSound = useCallback(() => {
    writeComicSound(!readComicSound());
  }, []);

  const retry = useCallback(() => {
    permanentFailRef.current = false;
    setEngineError(null);
    setAttempt((a) => a + 1);
  }, []);

  /* --------------------------------- bàn phím --------------------------------- */
  const onKey = useCallback(
    (event: KeyboardEvent | ReactKeyboardEvent<HTMLElement>) => {
      if (event.defaultPrevented) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName ?? "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return;
      const onControl = Boolean(target?.closest?.("button, a, [role='button'], [role='link']"));
      const key = event.key;
      if ((key === "Enter" || key === " " || key === "Spacebar") && onControl) return;
      switch (key) {
        case "ArrowLeft":
        case "PageUp":
          event.preventDefault();
          goPrev();
          break;
        case "ArrowRight":
        case "PageDown":
        case " ":
        case "Spacebar":
          event.preventDefault();
          goNext();
          break;
        case "Enter":
          if (view === "3d" && comicState?.turned === 0 && !comicState.isTurning) {
            event.preventDefault();
            engineRef.current?.openCover();
          }
          break;
        case "Home":
          event.preventDefault();
          handleRestart();
          break;
        case "End":
          event.preventDefault();
          if (view === "text") {
            coverBeforeTextRef.current = false;
            setTextSpread(SPREADS.length - 1);
            scrollTextTop();
          } else {
            engineRef.current?.goToSpread(SPREADS.length - 1);
          }
          break;
        default:
          break;
      }
    },
    [goPrev, goNext, handleRestart, view, comicState, scrollTextTop],
  );

  useEffect(() => {
    if (keyboardScope !== "window") return;
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [keyboardScope, onKey]);

  /* ---------------------------------- dữ liệu hiển thị ---------------------------------- */
  const isText = view === "text";
  const pageLabel = isText ? folioLabelForSpread(textSpread) : (comicState?.label ?? "Bìa");
  const canPrev = isText ? textSpread > 0 : Boolean(comicState?.canPrev) && engineReady;
  const canNext = isText ? textSpread < SPREADS.length - 1 : Boolean(comicState?.canNext) && engineReady;

  const liveMessage = isText
    ? (SPREADS[textSpread]?.announce ?? "")
    : (comicState?.announce ?? "Bìa truyện Hộp mẫu biến mất.");

  const showOpen = !isText && engineReady && comicState !== null && comicState.turned === 0 && !comicState.isTurning;
  const showCta =
    !isText &&
    engineReady &&
    comicState !== null &&
    !comicState.isTurning &&
    comicState.spread === 7 &&
    (comicState.mode === "spread" || comicState.side === "left");
  // Lỗi tạm thời (mạng/ảnh) có thể thử lại từ cả poster lẫn Bản chữ; lỗi WebGL/context thì không.
  const retryableError = engineError !== null && fallbackReason === null;
  const showTextToggle = engineReady || Boolean(comicState) || retryableError;
  const posterVisible = !engineReady || engineError !== null;
  const textToggleLabel = isText ? (retryableError ? "Thử lại sách 3D" : "Quay lại sách 3D") : "Chuyển sang Bản chữ";

  const controls = (
    <div className="comic-controls" role="group" aria-label="Điều khiển đọc truyện">
      <button
        type="button"
        className="comic-ctl-btn"
        onClick={goPrev}
        disabled={!canPrev}
        aria-label="Trang trước"
      >
        <ChevronLeft className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
        <span className="comic-ctl-text">Trang trước</span>
      </button>
      <span className="comic-page-label" aria-hidden="true">
        {pageLabel}
      </span>
      <button
        type="button"
        className="comic-ctl-btn"
        onClick={goNext}
        disabled={!canNext}
        aria-label="Trang tiếp"
      >
        <span className="comic-ctl-text">Trang tiếp</span>
        <ChevronRight className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
      </button>
      {showTextToggle ? (
        <button
          type="button"
          className="comic-ctl-btn comic-ctl-toggle"
          onClick={toggleView}
          aria-pressed={isText}
          aria-label={textToggleLabel}
          title={textToggleLabel}
        >
          <BookOpen className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          <span className="comic-ctl-text">{isText ? "Sách 3D" : "Bản chữ"}</span>
        </button>
      ) : null}
      {!isText && engineReady ? (
        <button
          type="button"
          className="comic-ctl-btn comic-ctl-toggle"
          onClick={toggleSound}
          aria-pressed={soundOn && !reducedMotion}
          aria-label={soundOn && !reducedMotion ? "Tắt tiếng giấy" : "Bật tiếng giấy"}
          disabled={reducedMotion}
          title={
            reducedMotion
              ? "Tiếng giấy tắt theo thiết lập giảm chuyển động"
              : "Tiếng giấy khi lật trang (tuỳ chọn, mặc định tắt)"
          }
        >
          {soundOn && !reducedMotion ? (
            <Volume2 className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          )}
          <span className="comic-ctl-text">Tiếng giấy</span>
        </button>
      ) : null}
    </div>
  );

  return (
    <div
      ref={rootRef}
      className={`comic-root${standalone ? " comic-root-standalone" : ""}${className ? ` ${className}` : ""}`}
      data-view={view}
      data-ready={engineReady ? "1" : "0"}
      role="region"
      aria-roledescription="sách truyện tranh 3D"
      aria-label="Hộp mẫu biến mất — truyện tranh 3D"
      tabIndex={keyboardScope === "focus" ? 0 : undefined}
      onKeyDown={keyboardScope === "focus" ? onKey : undefined}
    >
      {/* Stage luôn được giữ trong DOM để canvas WebGL không bị React tháo khỏi container
          khi chuyển sang Bản chữ (tránh canvas bị kẹt trong cây DOM của bản chữ). */}
      <div className={`comic-stage${isText ? " is-hidden" : ""}`} aria-hidden={isText}>
        <div ref={stageMountRef} className="comic-stage-mount" />
          <div
            className={`comic-poster${posterVisible ? "" : " is-hidden"}${engineError ? " has-error" : ""}`}
            aria-hidden={engineReady && !engineError}
          >
            <div className="comic-poster-scene" aria-hidden="true">
              <div className="comic-poster-book">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="comic-poster-art"
                  src={withBasePath("/comic/art/panel-1-1600.webp")}
                  alt=""
                  width={1600}
                  height={1200}
                  loading="eager"
                  decoding="async"
                />
                <div className="comic-poster-copy">
                  <p className="comic-poster-kicker">Truyện tranh an toàn thực phẩm</p>
                  <p className="comic-poster-title">
                    Hộp mẫu <em>biến mất</em>
                  </p>
                  <p className="comic-poster-series">Truyện tranh 3D · Tập 1</p>
                </div>
              </div>
            </div>
            {!engineReady && !engineError ? (
              <p className="comic-poster-status">Đang mở cuốn sách…</p>
            ) : null}
            {engineError ? (
              <div className="comic-poster-error" role="alert">
                <p>{engineError}</p>
                <div className="comic-poster-actions">
                  <button type="button" className="comic-cta-primary" onClick={retry}>
                    Thử lại
                  </button>
                  <button
                    type="button"
                    className="comic-cta-secondary"
                    onClick={() => setView("text")}
                  >
                    Đọc bản chữ
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {showOpen ? (
            <button
              type="button"
              className="comic-open-btn"
              onClick={() => engineRef.current?.openCover()}
            >
              <BookOpen className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
              Mở truyện
            </button>
          ) : null}

          {showCta ? (
            <div className="comic-cta-row">
              {onGoToThePass ? (
                <button type="button" className="comic-cta-primary" onClick={onGoToThePass}>
                  Vào Trạm Kiểm Duyệt
                </button>
              ) : (
                <a className="comic-cta-primary" href={ctaHref}>
                  Vào Trạm Kiểm Duyệt
                </a>
              )}
              <button type="button" className="comic-cta-secondary" onClick={handleRestart}>
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                Đọc lại từ đầu
              </button>
            </div>
          ) : null}
      </div>

      {isText ? (
        <div ref={textScrollRef} className="comic-text-view" tabIndex={-1}>
          <div className="comic-text-inner">
            {fallbackReason === "webgl" ? (
              <p className="comic-notice" role="status">
                Thiết bị này không hỗ trợ đồ họa 3D (WebGL) nên truyện mở ở Bản chữ. Toàn bộ nội dung giữ nguyên.
              </p>
            ) : null}
            {fallbackReason === "context" ? (
              <p className="comic-notice" role="status">
                Đồ họa 3D vừa bị gián đoạn nên truyện chuyển sang Bản chữ để em đọc tiếp.
              </p>
            ) : null}
            {retryableError ? (
              <p className="comic-notice" role="status">
                Bản 3D chưa mở được. Em vẫn đọc Bản chữ bình thường, hoặc bấm “Sách 3D” để thử lại.
              </p>
            ) : null}
            <ComicReaderText
              onlySpread={textSpread}
              images
              onGoToThePass={onGoToThePass}
              onRestart={handleRestart}
              basePath={BASE_PATH}
            />
          </div>
        </div>
      ) : null}

      {isText || engineReady || engineError ? controls : null}

      {!isText ? (
        <div className="sr-only">
          <ComicReaderText images={false} interactive={false} basePath={BASE_PATH} />
        </div>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </p>
    </div>
  );
}
