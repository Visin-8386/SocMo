"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, Maximize2, X } from "lucide-react";
import { withBasePath } from "@/lib/base-path";

const COMIC_URL = withBasePath("/truyen-tranh/hop-mau-bien-mat.html");
const COMIC_TITLE = "Hộp mẫu biến mất — truyện tranh lật trang";

/**
 * Nhúng truyện tranh lật trang (public/truyen-tranh/hop-mau-bien-mat.html) cùng origin.
 * - Trong trang: khung vừa màn hình, tự co theo bề rộng cột nội dung.
 * - "Mở toàn màn hình": phủ kín viewport để lật trang thoải mái trên điện thoại / máy chiếu.
 *   Thoát bằng nút Đóng, phím Esc (trong iframe gửi postMessage 'comic:escape'), hoặc Esc ở trang chính.
 * - Truyện tự lật bằng chạm, kéo ngang, phím mũi tên hoặc nút Trước/Tiếp.
 */
export function FlipbookComic() {
  const [fullscreen, setFullscreen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const fullscreenRef = useRef(false);

  const setFullscreenState = useCallback((on: boolean) => {
    if (fullscreenRef.current === on) return;
    fullscreenRef.current = on;
    setFullscreen(on);
  }, []);

  // Khóa cuộn trang chính khi truyện đang phủ toàn màn hình; Esc để thoát.
  useEffect(() => {
    if (!fullscreen) return;
    const root = document.documentElement;
    const body = document.body;
    const prev = {
      rootOverflow: root.style.overflow,
      rootGutter: root.style.scrollbarGutter,
      bodyOverflow: body.style.overflow,
      bodyOverscroll: body.style.overscrollBehavior,
    };
    root.style.overflow = "hidden";
    root.style.scrollbarGutter = "auto";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setFullscreenState(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      root.style.overflow = prev.rootOverflow;
      root.style.scrollbarGutter = prev.rootGutter;
      body.style.overflow = prev.bodyOverflow;
      body.style.overscrollBehavior = prev.bodyOverscroll;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [fullscreen, setFullscreenState]);

  useEffect(() => {
    // Nếu iframe đã tải xong trước khi React hydrate (file truyện nhúng sẵn base64,
    // có thể load xong rất nhanh), sự kiện onLoad sẽ không bao giờ bắn nữa và lớp
    // "Đang mở truyện tranh…" phủ kín khung. Kiểm tra trạng thái hiện tại để gỡ.
    const iframe = iframeRef.current;
    if (!iframe) return;
    const raf = requestAnimationFrame(() => {
      try {
        if (iframe.contentDocument?.readyState === "complete") setLoaded(true);
      } catch {
        // Khác origin thì để onLoad xử lý.
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as { type?: unknown } | null;
      if (data && typeof data === "object" && data.type === "comic:escape") {
        setFullscreenState(false);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [setFullscreenState]);

  return (
    <div
      role={fullscreen ? "dialog" : undefined}
      aria-modal={fullscreen ? true : undefined}
      aria-label={fullscreen ? "Hộp mẫu biến mất — truyện tranh đang mở toàn màn hình" : undefined}
      className={fullscreen ? "flipbook-fullscreen-shell fixed inset-0 z-[270] flex flex-col overflow-hidden bg-[#3B2A22]" : undefined}
    >
      {!fullscreen ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
            <BookOpen className="h-4 w-4 text-accent-deep" strokeWidth={1.5} aria-hidden="true" />
            Truyện tranh lật trang · 6 trang
          </p>
          <div className="flex items-center gap-3">
            <a
              href={COMIC_URL}
              target="_blank"
              rel="noreferrer noopener"
              className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted underline decoration-hairline underline-offset-4 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent-deep"
            >
              Mở tab mới
            </a>
            <button
              type="button"
              onClick={() => setFullscreenState(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-control bg-paper px-4 text-sm font-medium text-ink transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent"
            >
              <Maximize2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Mở toàn màn hình
            </button>
          </div>
        </div>
      ) : null}

      <div
        className={
          fullscreen
            ? "relative min-h-0 flex-1 overflow-hidden bg-[#3B2A22]"
            : "relative overflow-hidden rounded-[28px] border border-hairline bg-[#3B2A22] shadow-[0_30px_70px_-40px_rgba(87,60,30,0.55)]"
        }
      >
        {!loaded ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] flex flex-col items-center justify-center gap-3 bg-[#3B2A22]"
          >
            <span className="flex h-12 w-12 animate-pulse items-center justify-center rounded-full bg-accent text-paper">
              <BookOpen className="h-6 w-6" strokeWidth={1.5} />
            </span>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-parchment">
              Đang mở truyện tranh…
            </p>
          </div>
        ) : null}
        <iframe
          ref={iframeRef}
          title={COMIC_TITLE}
          src={COMIC_URL}
          sandbox="allow-scripts allow-same-origin"
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          className={
            fullscreen
              ? "block h-full w-full border-0"
              : "flipbook-comic-frame block w-full border-0"
          }
        />
        {fullscreen ? (
          <button
            type="button"
            onClick={() => setFullscreenState(false)}
            aria-label="Đóng truyện toàn màn hình"
            className="absolute right-3 top-3 z-[2] inline-flex min-h-11 items-center gap-1.5 rounded-full bg-paper/95 px-4 text-sm font-medium text-ink shadow-[0_8px_24px_-8px_rgba(0,0,0,0.6)] transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-paper"
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Đóng
          </button>
        ) : null}
      </div>
    </div>
  );
}
