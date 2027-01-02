"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Maximize2,
  RotateCcw,
  X,
} from "lucide-react";
import type { LeafThroughHandle } from "leafthrough/react";
import { THOT_PAGES } from "@/data/comic/chieu-thot-van-nang";
import { withBasePath } from "@/lib/base-path";
import "./thot-reader.css";

const ThotMagazine = dynamic(
  () => import("./ThotMagazine").then((m) => m.ThotMagazine),
  { ssr: false, loading: () => <div className="thot-embed-loading">Đang mở truyện…</div> }
);

const LAST = THOT_PAGES.length - 1;
const pageLabel = (i: number) =>
  i === 0 ? "Bìa" : i === LAST ? "Sổ tay" : `Trang ${i} / ${LAST - 1}`;
const STANDALONE_URL = withBasePath("/chieu-thot-van-nang");

/**
 * Khung truyện "Chiếc thớt vạn năng" nhúng trong mục 2.2, dùng chung ngôn ngữ thiết kế
 * với FlipbookComic: thanh công cụ, khung bo góc, toàn màn hình (portal) và mở tab mới.
 */
export function ThotComicPanel() {
  const inlineMag = useRef<LeafThroughHandle | null>(null);
  const fullMag = useRef<LeafThroughHandle | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [textView, setTextView] = useState(false);
  const [page, setPage] = useState(0);

  const activeMag = useCallback(
    () => (fullscreen ? fullMag.current : inlineMag.current),
    [fullscreen]
  );
  const prev = useCallback(() => activeMag()?.prev(), [activeMag]);
  const next = useCallback(() => {
    const m = activeMag();
    if (!m) return;
    if (m.page >= LAST) m.goTo(0, { animate: true });
    else m.next();
  }, [activeMag]);

  // Khoá cuộn nền, Esc để đóng, đưa focus vào nút Đóng rồi trả lại nút mở.
  useEffect(() => {
    if (!fullscreen) return;
    const root = document.documentElement;
    const body = document.body;
    const prevStyle = {
      rootOverflow: root.style.overflow,
      rootGutter: root.style.scrollbarGutter,
      bodyOverflow: body.style.overflow,
      bodyOverscroll: body.style.overscrollBehavior,
    };
    root.style.overflow = "hidden";
    root.style.scrollbarGutter = "auto";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    const trigger = triggerRef.current;
    closeRef.current?.focus();

    // Đánh dấu nền là inert trong lúc portal toàn màn hình mở (giống FlipbookComic).
    const siblings: Array<{ el: HTMLElement; hadInert: boolean; ariaHidden: string | null }> = [];
    for (const child of Array.from(document.body.children)) {
      if (
        !(child instanceof HTMLElement) ||
        child.contains(trigger) ||
        child.contains(closeRef.current) ||
        child.getAttribute("role") === "dialog"
      ) continue;
      siblings.push({
        el: child,
        hadInert: child.hasAttribute("inert"),
        ariaHidden: child.getAttribute("aria-hidden"),
      });
      child.setAttribute("inert", "");
      child.setAttribute("aria-hidden", "true");
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setFullscreen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const dialog = document.querySelector<HTMLElement>('.thot-embed-fullscreen[role="dialog"]');
      if (!dialog) return;
      const items = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), canvas[tabindex]',
        ),
      ).filter((el) => el.getClientRects().length > 0);
      if (items.length === 0) {
        e.preventDefault();
        closeRef.current?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey && (active === first || !dialog.contains(active))) {
        e.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!e.shiftKey && (active === last || !dialog.contains(active))) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      const dialog = document.querySelector<HTMLElement>('.thot-embed-fullscreen[role="dialog"]');
      if (dialog && e.target instanceof Node && !dialog.contains(e.target)) {
        closeRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      root.style.overflow = prevStyle.rootOverflow;
      root.style.scrollbarGutter = prevStyle.rootGutter;
      body.style.overflow = prevStyle.bodyOverflow;
      body.style.overscrollBehavior = prevStyle.bodyOverscroll;
      window.removeEventListener("keydown", onKeyDown);
      for (const item of siblings) {
        if (!item.hadInert) item.el.removeAttribute("inert");
        if (item.ariaHidden === null) item.el.removeAttribute("aria-hidden");
        else item.el.setAttribute("aria-hidden", item.ariaHidden);
      }
      trigger?.focus();
    };
  }, [fullscreen]);

  const toolbar = (
    <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
      <p className="inline-flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.12em] text-ink-muted">
        <BookOpen className="h-4 w-4 text-accent-deep" strokeWidth={1.5} aria-hidden="true" />
        19 trang · Đọc khoảng 3–4 phút · LeafThrough 3D
      </p>
      <div className="flex items-center gap-2">
        <a
          href={STANDALONE_URL}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex min-h-11 items-center gap-1.5 px-2 font-mono text-[12px] uppercase tracking-[0.12em] text-ink-muted underline decoration-hairline underline-offset-4 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent-deep"
        >
          Mở tab mới
          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
        </a>
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setFullscreen(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-control bg-paper px-4 text-sm font-medium text-ink transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent"
        >
          <Maximize2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Mở toàn màn hình
        </button>
      </div>
    </div>
  );

  const controls = () => (
    <div className="thot-embed-controls" aria-label="Lật trang">
      <button type="button" onClick={prev} disabled={page === 0} aria-label="Trang trước">
        <ChevronLeft size={19} strokeWidth={2} aria-hidden="true" />
      </button>
      <div className="thot-embed-center">
        <span aria-live="polite">{pageLabel(page)}</span>
        <div className="thot-embed-track" aria-hidden="true">
          <div style={{ width: `${(page / LAST) * 100}%` }} />
        </div>
      </div>
      <button
        type="button"
        onClick={next}
        aria-label={page === LAST ? "Đọc lại từ đầu" : "Trang sau"}
      >
        {page === LAST ? (
          <RotateCcw size={17} strokeWidth={2} aria-hidden="true" />
        ) : (
          <ChevronRight size={19} strokeWidth={2} aria-hidden="true" />
        )}
      </button>
      <button
        type="button"
        className="thot-embed-text-btn"
        onClick={() => setTextView((v) => !v)}
        aria-pressed={textView}
      >
        <BookOpen size={15} strokeWidth={1.9} aria-hidden="true" />
        <span>{textView ? "3D" : "Bản chữ"}</span>
      </button>
    </div>
  );

  const content = (isFull: boolean) =>
    textView ? (
      <div className="thot-embed-text-scroll">
        <div className="thot-embed-text-grid">
          {THOT_PAGES.map((p, i) => (
            <article key={p.src} className="thot-embed-text-card">
              <span className="thot-embed-text-label">{pageLabel(i)}</span>
              <p className="thot-embed-text-alt">{p.alt}</p>
              <p className="thot-embed-text-body">{p.text}</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt={p.alt} loading="lazy" />
            </article>
          ))}
        </div>
      </div>
    ) : (
      <>
        <ThotMagazine
          ref={isFull ? fullMag : inlineMag}
          keyboard={isFull ? "global" : true}
          onPageChange={setPage}
        />
        {controls()}
      </>
    );

  return (
    <div>
      {toolbar}
      <div
        className={
          fullscreen
            ? "thot-embed-fullscreen relative flex h-full flex-col overflow-hidden"
            : "thot-embed-frame relative overflow-hidden rounded-[28px]"
        }
      >
        {fullscreen ? null : <div className="flipbook-comic-frame relative">{content(false)}</div>}
      </div>

      {fullscreen
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Chiếc thớt vạn năng — truyện tranh đang mở toàn màn hình"
              className="thot-embed-fullscreen fixed inset-0 z-[280] flex flex-col overflow-hidden"
            >
              <button
                ref={closeRef}
                type="button"
                onClick={() => setFullscreen(false)}
                aria-label="Đóng truyện toàn màn hình"
                className="absolute right-3 top-3 z-[3] inline-flex min-h-11 items-center gap-1.5 rounded-full bg-paper/95 px-4 text-sm font-medium text-ink shadow-[0_8px_24px_-8px_rgba(0,0,0,0.6)] transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-paper"
              >
                <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Đóng
              </button>
              <div className="relative min-h-0 flex-1">{content(true)}</div>
              <div className="h-2 shrink-0" />
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
