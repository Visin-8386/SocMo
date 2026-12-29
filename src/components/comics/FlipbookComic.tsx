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
 *   Focus được giữ trong hộp thoại, nền phía sau bị inert và được trả lại nút mở khi đóng.
 * - Truyện tự lật bằng chạm, kéo ngang, phím mũi tên hoặc nút Trước/Tiếp.
 */
export function FlipbookComic() {
  const [fullscreen, setFullscreen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const fullscreenRef = useRef(false);
  const wasFullscreenRef = useRef(false);
  const skipRestoreFocusRef = useRef(false);
  const pendingGotoPassRef = useRef(false);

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

  // Hộp thoại toàn màn hình: đánh dấu nền phía sau là inert, giữ focus trong hộp thoại,
  // đưa focus vào nút Đóng khi mở và trả focus về nút mở khi đóng.
  useEffect(() => {
    if (!fullscreen) return;
    const shell = shellRef.current;
    const siblings: Array<{ el: HTMLElement; hadInert: boolean; ariaHidden: string | null }> = [];
    let top: HTMLElement | null = shell;
    while (top?.parentElement && top.parentElement !== document.body) {
      top = top.parentElement;
    }
    // Lớp phủ đang nằm trong stacking context của section (z-[2]) nên sóc đồng hành
    // (fixed z-40) và thanh điều hướng vẫn nổi lên trên. Nâng tạm các tổ tiên có
    // định vị/z-index lên trên cùng khi mở toàn màn hình, trả lại nguyên trạng khi đóng.
    const raised: Array<{ el: HTMLElement; prevZ: string }> = [];
    for (let node = shell?.parentElement; node; node = node.parentElement) {
      const cs = getComputedStyle(node);
      if (cs.position !== "static" || cs.zIndex !== "auto") {
        raised.push({ el: node, prevZ: node.style.zIndex });
        node.style.zIndex = "280";
      }
      if (node === top) break;
    }
    if (top && top.parentElement === document.body) {
      for (const child of Array.from(document.body.children)) {
        if (child === top || !(child instanceof HTMLElement)) continue;
        siblings.push({
          el: child,
          hadInert: child.hasAttribute("inert"),
          ariaHidden: child.getAttribute("aria-hidden"),
        });
        child.setAttribute("inert", "");
        child.setAttribute("aria-hidden", "true");
      }
    }

    const focusClose = () => closeRef.current?.focus();
    const raf = requestAnimationFrame(focusClose);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const shellEl = shellRef.current;
      const close = closeRef.current;
      const iframe = iframeRef.current;
      if (!shellEl || !close || !iframe) return;
      const active = document.activeElement;
      if (active === close) {
        event.preventDefault();
        // Vào thẳng control đang dùng được của trang hiện tại (CTA/Mở truyện, nút điều hướng)
        // thay vì dừng ở BODY của iframe.
        try {
          const doc = iframe.contentDocument;
          const pageControl = doc
            ?.querySelector<HTMLElement>(".pg.on")
            ?.querySelector<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])');
          const navControl = doc?.querySelector<HTMLElement>("#prev:not([disabled]), #next:not([disabled])");
          const target = pageControl ?? navControl;
          if (target) {
            target.focus();
            return;
          }
        } catch {
          // Khác origin hoặc iframe chưa sẵn sàng: rơi xuống focus chính iframe.
        }
        iframe.focus();
        try {
          iframe.contentWindow?.focus();
        } catch {
          // Bỏ qua nếu trình duyệt không cho focus vào contentWindow.
        }
        return;
      }
      if (active && active !== iframe && !shellEl.contains(active)) {
        event.preventDefault();
        close.focus();
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      const shellEl = shellRef.current;
      const target = event.target as Node | null;
      if (shellEl && target && !shellEl.contains(target)) closeRef.current?.focus();
    };

    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("focusin", onFocusIn);
      for (const item of siblings) {
        if (!item.hadInert) item.el.removeAttribute("inert");
        if (item.ariaHidden === null) item.el.removeAttribute("aria-hidden");
        else item.el.setAttribute("aria-hidden", item.ariaHidden);
      }
      for (const item of raised) item.el.style.zIndex = item.prevZ;
    };
  }, [fullscreen]);

  // Trả focus về nút mở sau khi đóng toàn màn hình (nút chỉ được mount lại khi đã thoát).
  useEffect(() => {
    if (fullscreen) {
      wasFullscreenRef.current = true;
      return;
    }
    if (!wasFullscreenRef.current) return;
    wasFullscreenRef.current = false;
    const shouldRestore = !skipRestoreFocusRef.current;
    skipRestoreFocusRef.current = false;
    if (!shouldRestore) return;
    const trigger = triggerRef.current;
    const raf = requestAnimationFrame(() => trigger?.focus());
    return () => cancelAnimationFrame(raf);
  }, [fullscreen]);

  useEffect(() => {
    // Nếu iframe đã tải xong trước khi React hydrate, sự kiện onLoad sẽ không bắn nữa
    // và lớp "Đang mở truyện tranh…" sẽ phủ kín khung. Kiểm tra trạng thái hiện tại để gỡ.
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

  const goToThePass = useCallback(() => {
    const target = document.getElementById("thepass");
    if (!target) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as { type?: unknown } | null;
      if (!data || typeof data !== "object") return;
      if (data.type === "comic:escape") {
        setFullscreenState(false);
      } else if (data.type === "comic:ready") {
        setLoaded(true);
      } else if (data.type === "comic:goto-thepass") {
        setLoaded(true);
        if (!document.getElementById("thepass")) return;
        if (fullscreenRef.current) {
          // Chờ hộp thoại đóng, nền hết inert và khoá cuộn được gỡ rồi mới cuộn/focus.
          skipRestoreFocusRef.current = true;
          pendingGotoPassRef.current = true;
          setFullscreenState(false);
        } else {
          requestAnimationFrame(goToThePass);
        }
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [goToThePass, setFullscreenState]);

  // Sau khi thoát toàn màn hình (nếu đang chờ điều hướng Trạm Kiểm Duyệt): cuộn tới và
  // trao focus cho #thepass, không trả focus về nút mở.
  useEffect(() => {
    if (fullscreen || !pendingGotoPassRef.current) return;
    pendingGotoPassRef.current = false;
    const raf = requestAnimationFrame(goToThePass);
    return () => cancelAnimationFrame(raf);
  }, [fullscreen, goToThePass]);

  return (
    <div
      ref={shellRef}
      role={fullscreen ? "dialog" : undefined}
      aria-modal={fullscreen ? true : undefined}
      aria-label={fullscreen ? "Hộp mẫu biến mất — truyện tranh đang mở toàn màn hình" : undefined}
      className={fullscreen ? "flipbook-fullscreen-shell fixed inset-0 z-[270] flex flex-col overflow-hidden bg-espresso" : undefined}
    >
      {!fullscreen ? (
        /* Gom nhóm về bên trái để tránh vùng sóc đồng hành (fixed góc phải) đứng đè lên nút. */
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
            <BookOpen className="h-4 w-4 text-accent-deep" strokeWidth={1.5} aria-hidden="true" />
            6 trang · Đọc khoảng 2 phút
          </p>
          <div className="flex items-center gap-2">
            <a
              href={COMIC_URL}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex min-h-11 items-center px-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted underline decoration-hairline underline-offset-4 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent-deep"
            >
              Mở tab mới
            </a>
            <button
              ref={triggerRef}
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
            ? "relative min-h-0 flex-1 overflow-hidden bg-espresso"
            : "relative overflow-hidden rounded-[28px] border border-hairline bg-espresso shadow-[0_30px_70px_-40px_rgba(87,60,30,0.55)]"
        }
      >
        {!loaded ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] flex flex-col items-center justify-center gap-3 bg-espresso"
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
            ref={closeRef}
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
