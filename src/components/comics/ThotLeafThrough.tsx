"use client";

import { useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import type { LeafThroughHandle } from "leafthrough/react";
import { THOT_PAGES } from "@/data/comic/chieu-thot-van-nang";
import { withBasePath } from "@/lib/base-path";
import "./thot-reader.css";

const ThotMagazine = dynamic(
  () => import("./ThotMagazine").then((m) => m.ThotMagazine),
  {
    ssr: false,
    loading: () => <div className="thot-loading">Đang mở truyện…</div>,
  }
);

type ViewMode = "3d" | "text";

const LAST = THOT_PAGES.length - 1;
const pageLabel = (i: number) => (i === 0 ? "Bìa" : i === LAST ? "Sổ tay" : `Trang ${i} / ${LAST - 1}`);

/** Trình đọc LeafThrough cho "Chiếc thớt vạn năng": lật trang giấy 3D + bản chữ đầy đủ. */
export function ThotLeafThrough() {
  const magazine = useRef<LeafThroughHandle | null>(null);
  const [page, setPage] = useState(0);
  const [view, setView] = useState<ViewMode>("3d");

  const prev = useCallback(() => magazine.current?.prev(), []);
  const next = useCallback(() => {
    const m = magazine.current;
    if (!m) return;
    if (m.page >= LAST) m.goTo(0, { animate: true });
    else m.next();
  }, []);

  return (
    <main className="thot-reader comic-standalone-page">
      <header className="thot-bar thot-bar-top">
        <Link href={withBasePath("/")} className="thot-back" aria-label="Về trang chủ">
          <ArrowLeft size={17} strokeWidth={1.9} aria-hidden="true" />
          <span>Về trang chủ</span>
        </Link>
        <h1 className="thot-title">Chiếc thớt vạn năng</h1>
        <button
          type="button"
          className="thot-pill"
          onClick={() => setView((v) => (v === "3d" ? "text" : "3d"))}
          aria-pressed={view === "text"}
        >
          <BookOpen size={16} strokeWidth={1.9} aria-hidden="true" />
          <span>{view === "3d" ? "Bản chữ" : "Lật trang 3D"}</span>
        </button>
      </header>

      {view === "3d" ? (
        <>
          <div className="thot-stage">
            <ThotMagazine ref={magazine} onPageChange={setPage} />
          </div>
          <nav className="thot-bar thot-bar-bottom" aria-label="Lật trang">
            <button
              type="button"
              className="thot-arrow"
              onClick={prev}
              disabled={page === 0}
              aria-label="Trang trước"
            >
              <ChevronLeft size={20} strokeWidth={2.2} aria-hidden="true" />
            </button>
            <div className="thot-progress-wrap">
              <span className="thot-num" aria-live="polite">
                {pageLabel(page)}
              </span>
              <div className="thot-track" aria-hidden="true">
                <div className="thot-fill" style={{ width: `${(page / LAST) * 100}%` }} />
              </div>
              <span className="thot-hint">Kéo, chạm hoặc dùng phím ← →</span>
            </div>
            <button
              type="button"
              className="thot-arrow"
              onClick={next}
              aria-label={page === LAST ? "Đọc lại từ đầu" : "Trang sau"}
            >
              {page === LAST ? (
                <RotateCcw size={18} strokeWidth={2.1} aria-hidden="true" />
              ) : (
                <ChevronRight size={20} strokeWidth={2.2} aria-hidden="true" />
              )}
            </button>
          </nav>
        </>
      ) : (
        <div className="thot-text-scroll">
          <div className="thot-text-inner">
            {THOT_PAGES.map((p, i) => (
              <article className="thot-text-card" key={p.src}>
                <div className="thot-text-head">
                  <span className="thot-text-label">{pageLabel(i)}</span>
                  <p className="thot-text-alt">{p.alt}</p>
                </div>
                <p className="thot-text-body">{p.text}</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.src} alt={p.alt} loading="lazy" className="thot-text-img" />
              </article>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
