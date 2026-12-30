"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, Maximize2, X } from "lucide-react";
import { withBasePath } from "@/lib/base-path";
import { ComicBook } from "./ComicBook";

const COMIC_PAGE_URL = withBasePath("/truyen-tranh");

/**
 * Khung truyện tranh 3D “Hộp mẫu biến mất” nhúng trong trang hành trình.
 * - Trong trang: khung vừa màn hình, tự co theo bề rộng cột nội dung.
 * - “Mở toàn màn hình”: phủ kín viewport để lật trang thoải mái trên điện thoại / máy chiếu.
 *   Thoát bằng nút Đóng hoặc phím Esc. Focus được giữ trong hộp thoại, nền phía sau bị
 *   inert và được trả lại nút mở khi đóng.
 * - Nút “Mở tab mới” dẫn tới trang riêng /truyen-tranh (cùng engine, phủ kín viewport).
 */
export function FlipbookComic() {
  const [fullscreen, setFullscreen] = useState(false);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const fullscreenRef = useRef(false);
  const wasFullscreenRef = useRef(false);
  const skipRestoreFocusRef = useRef(false);
  const pendingGotoPassRef = useRef(false);
  /** Focus trước khi mở toàn màn hình để trả lại nếu nút mở không còn. */
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const setFullscreenState = useCallback((on: boolean) => {
    if (fullscreenRef.current === on) return;
    fullscreenRef.current = on;
    setFullscreen(on);
  }, []);

  const openFullscreen = useCallback(() => {
    // Mở lại bình thường thì huỷ mọi yêu cầu điều hướng còn sót từ lần đóng trước.
    pendingGotoPassRef.current = false;
    skipRestoreFocusRef.current = false;
    setFullscreenState(true);
  }, [setFullscreenState]);

  const goToThePass = useCallback(() => {
    const target = document.getElementById("thepass");
    if (!target) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    if (target.hasAttribute("tabindex")) {
      target.focus({ preventScroll: true });
      return;
    }
    // Chỉ đặt tabindex=-1 tạm thời để nhận focus, gỡ ngay khi rời focus để không để lại
    // một điểm dừng tab không mong muốn trên #thepass.
    target.setAttribute("tabindex", "-1");
    const cleanup = () => target.removeAttribute("tabindex");
    target.addEventListener("blur", cleanup, { once: true });
    target.focus({ preventScroll: true });
    if (document.activeElement !== target) {
      target.removeEventListener("blur", cleanup);
      cleanup();
    }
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
      event.preventDefault();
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
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const shell = shellRef.current;
    if (!shell) return;
    const siblings: Array<{ el: HTMLElement; hadInert: boolean; ariaHidden: string | null }> = [];
    let top: HTMLElement | null = shell;
    while (top?.parentElement && top.parentElement !== document.body) {
      top = top.parentElement;
    }
    // Lớp phủ đang nằm trong stacking context của section (z-[2]) nên sóc đồng hành
    // (fixed z-40) và thanh điều hướng vẫn nổi lên trên. Nâng tạm các tổ tiên có
    // định vị/z-index lên trên cùng khi mở toàn màn hình, trả lại nguyên trạng khi đóng.
    const raised: Array<{ el: HTMLElement; prevZ: string }> = [];
    for (let node = shell.parentElement; node; node = node.parentElement) {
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

    const focusableInShell = (): HTMLElement[] => {
      const nodes = shell.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), video[controls], audio[controls]',
      );
      return Array.from(nodes).filter((el) => {
        if (el.hasAttribute("inert") || el.getAttribute("aria-hidden") === "true") return false;
        if (el.closest(".is-hidden")) return false;
        // Bản chữ sr-only (1×1 px) không phải điểm dừng focus nhìn thấy được.
        if (el.closest(".sr-only")) return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const items = focusableInShell();
      if (items.length === 0) {
        event.preventDefault();
        closeRef.current?.focus();
        return;
      }
      const active = document.activeElement as HTMLElement | null;
      const idx = active ? items.indexOf(active) : -1;
      if (event.shiftKey) {
        if (idx <= 0) {
          event.preventDefault();
          items[items.length - 1]?.focus();
        }
      } else if (idx === -1 || idx === items.length - 1) {
        event.preventDefault();
        items[0]?.focus();
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Node | null;
      if (shell && target && !shell.contains(target)) closeRef.current?.focus();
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

  // Trả focus về nút mở sau khi đóng toàn màn hình (hoặc phần tử trước đó).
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
    const raf = requestAnimationFrame(() => {
      (triggerRef.current ?? previousFocusRef.current)?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [fullscreen]);

  // CTA “Vào Trạm Kiểm Duyệt”: đóng hộp thoại trước, chờ nền hết inert rồi mới cuộn/focus.
  const handleGoToThePass = useCallback(() => {
    if (fullscreenRef.current) {
      skipRestoreFocusRef.current = true;
      pendingGotoPassRef.current = true;
      setFullscreenState(false);
    } else {
      requestAnimationFrame(goToThePass);
    }
  }, [goToThePass, setFullscreenState]);

  // Sau khi thoát toàn màn hình (nếu đang chờ điều hướng Trạm Kiểm Duyệt): cuộn tới và
  // trao focus cho #thepass, không trả focus về nút mở.
  useEffect(() => {
    if (fullscreen || !pendingGotoPassRef.current) return;
    const raf = requestAnimationFrame(() => {
      pendingGotoPassRef.current = false;
      // Nếu #thepass không còn trong trang, trả focus về nút mở thay vì bỏ rơi trên body.
      if (!document.getElementById("thepass")) {
        (triggerRef.current ?? previousFocusRef.current)?.focus();
        return;
      }
      goToThePass();
    });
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
            16 trang · Đọc khoảng 2–3 phút
          </p>
          <div className="flex items-center gap-2">
            <a
              href={COMIC_PAGE_URL}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex min-h-11 items-center px-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted underline decoration-hairline underline-offset-4 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent-deep"
            >
              Mở tab mới
            </a>
            <button
              ref={triggerRef}
              type="button"
              onClick={openFullscreen}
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
        <ComicBook
          onGoToThePass={handleGoToThePass}
          keyboardScope={fullscreen ? "window" : "focus"}
          className={fullscreen ? "comic-root-fullscreen" : "flipbook-comic-frame"}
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
