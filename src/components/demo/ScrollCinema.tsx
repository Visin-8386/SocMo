"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  CINEMA_BEATS,
  CINEMA_END,
  CINEMA_HINT,
  CINEMA_INTRO,
  CINEMA_OUTRO,
  CINEMA_POSTER,
  CINEMA_RUNWAY_SVH,
  CINEMA_STILL,
  CINEMA_TIERS,
  CINEMA_TOP_LABEL,
  cuonAssetUrl,
} from "@/data/demo-cuon";
import { useCinemaEngine, type CinemaElements } from "./engine/useCinemaEngine";
import "./cinema.css";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Tên ngắn của cảnh cho mục lục bản đọc / nhãn nổi trên ray ("01 / QUẦY PASS" → "Quầy pass"). */
function shortName(kicker: string, fallback: string): string {
  const part = kicker.split("/")[1]?.trim();
  if (!part) return fallback;
  return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
}

/**
 * Trang demo "cuộn để bay qua căn bếp".
 * SSR luôn ra chế độ đọc tĩnh (article) đầy đủ nội dung + CTA; sau khi hydrate,
 * engine nâng cấp thành chế độ chiếu phim (cinema) nếu môi trường cho phép.
 */
export function ScrollCinema() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const scaleRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ambientRef = useRef<HTMLCanvasElement | null>(null);
  const seamRef = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLDivElement | null>(null);
  const introRef = useRef<HTMLElement | null>(null);
  const beatCopies = useRef<Array<HTMLDivElement | null>>([]);
  const endPanelRef = useRef<HTMLDivElement | null>(null);
  const railFills = useRef<Array<HTMLSpanElement | null>>([]);

  const els = useMemo<CinemaElements>(
    () => ({
      section: sectionRef,
      stage: stageRef,
      scale: scaleRef,
      canvas: canvasRef,
      ambient: ambientRef,
      seam: seamRef,
      hint: hintRef,
      intro: introRef,
      beatCopies,
      endPanel: endPanelRef,
      railFills,
    }),
    [],
  );

  const { mode, tier, activeIdx, atEnd, toggleMode, goToBeat, goToEnd, restart } = useCinemaEngine(els);
  const isCinema = mode === "cinema";

  // Thông báo cho trình đọc màn hình: chỉ đổi khi đổi cảnh / tới thẻ kết, gộp nhịp (debounce)
  // để cuộn nhanh qua nhiều cảnh không đọc dồn.
  const [announce, setAnnounce] = useState("");
  const lastAnnounceRef = useRef("");
  useEffect(() => {
    if (!isCinema) return;
    if (activeIdx < 0 && !atEnd) return; // dải seam: giữ thông báo cảnh trước
    const beat = CINEMA_BEATS[activeIdx];
    const next = atEnd
      ? `Hết chuyến đi: ${CINEMA_END.title}`
      : `Cảnh ${beat?.id ?? "01"} trên 6: ${beat?.title ?? ""}`;
    const timer = window.setTimeout(() => {
      if (next !== lastAnnounceRef.current) {
        lastAnnounceRef.current = next;
        setAnnounce(next);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [activeIdx, atEnd, isCinema]);

  const rootStyle = {
    "--runway-desktop": CINEMA_RUNWAY_SVH.desktop,
    "--runway-mobile": CINEMA_RUNWAY_SVH.mobile,
  } as CSSProperties;

  const counter = atEnd ? "HẾT" : activeIdx >= 0 ? `${pad2(activeIdx + 1)} / ${pad2(CINEMA_BEATS.length)}` : "— / 06";
  const homeTier = CINEMA_TIERS[tier];

  return (
    <div className="cinema-page" data-mode={mode} style={rootStyle}>
      <a className="cinema-skip cinema-skip-article" href="#cinema-beats">
        Bỏ qua phần mở đầu, đọc nội dung
      </a>
      <a className="cinema-skip cinema-skip-cinema" href="#cinema-outro">
        Bỏ qua phần chiếu, tới phần kết
      </a>

      <header className="cinema-topbar">
        <Link href="/" className="cinema-back" aria-label="Về trang chủ">
          <span aria-hidden="true">←</span>
          <span className="cinema-back-text">Về trang chủ</span>
        </Link>
        <p className="cinema-topbar-label">{CINEMA_TOP_LABEL}</p>
        <div className="cinema-topbar-right">
          <span className="cinema-counter" aria-hidden="true" data-counter>
            {counter}
          </span>
          <button
            type="button"
            className="cinema-mode-btn"
            onClick={toggleMode}
            aria-label={isCinema ? "Chuyển sang bản đọc tĩnh" : "Bật bản chiếu phim có hiệu ứng cuộn"}
          >
            {isCinema ? "Bản đọc" : "Bản chiếu phim"}
          </button>
        </div>
        <p className="cinema-sr" aria-live="polite" aria-atomic="true">
          {announce}
        </p>
      </header>

      <header ref={introRef} className="cinema-intro">
        <p className="cinema-kicker">{CINEMA_INTRO.kicker}</p>
        <h1 className="cinema-h1">{CINEMA_INTRO.title}</h1>
        <p className="cinema-lede">{CINEMA_INTRO.lede}</p>
        <p className="cinema-meta">{CINEMA_INTRO.meta}</p>
      </header>

      <section ref={sectionRef} className="cinema" data-mode={mode} data-tier={tier} aria-label="Chuyến đi qua căn bếp">
        <nav className="cinema-toc" aria-label="Mục lục sáu cảnh">
          <p className="cinema-toc-title">Sáu cảnh trong bếp</p>
          <ol className="cinema-toc-list">
            {CINEMA_BEATS.map((beat) => (
              <li key={beat.id}>
                <a href={`#canh-${beat.id}`}>
                  <span className="cinema-toc-id">{beat.id}</span>
                  <span>{shortName(beat.kicker, beat.title)}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div ref={stageRef} className="cinema-sticky">
          <div className="cinema-ambient" aria-hidden="true">
            <canvas ref={ambientRef} width={64} height={36} />
          </div>

          <div ref={scaleRef} className="cinema-scale" aria-hidden="true">
            {/* next/image không tối ưu được ảnh WebP tĩnh trong bản export tĩnh; ảnh đã được sinh tối ưu sẵn */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="cinema-poster"
              src={cuonAssetUrl("poster.webp")}
              width={CINEMA_POSTER.width}
              height={CINEMA_POSTER.height}
              alt=""
              fetchPriority="high"
              decoding="async"
            />
            <canvas
              ref={canvasRef}
              className="cinema-canvas"
              width={homeTier.width}
              height={homeTier.height}
              aria-hidden="true"
            />
          </div>

          <div className="cinema-grain" aria-hidden="true" />
          <div className="cinema-scrim" aria-hidden="true" />
          <div ref={seamRef} className="cinema-seam" aria-hidden="true" />
          <div ref={hintRef} className="cinema-hint" aria-hidden="true">
            <span className="cinema-hint-dot" />
            <span className="cinema-hint-fine">{CINEMA_HINT.fine}</span>
            <span className="cinema-hint-coarse">{CINEMA_HINT.coarse}</span>
          </div>

          <ol id="cinema-beats" className="cinema-beats">
            {CINEMA_BEATS.map((beat, i) => (
              <li key={beat.id} id={`canh-${beat.id}`} className="cinema-beat" data-cinema-beat={beat.id} data-layout={beat.layout}>
                <figure className="cinema-beat-still">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cuonAssetUrl(beat.still)}
                    alt={beat.stillAlt}
                    width={CINEMA_STILL.width}
                    height={CINEMA_STILL.height}
                    loading="lazy"
                    decoding="async"
                  />
                </figure>
                <div
                  className={`cinema-beat-copy cinema-copy-${beat.layout} cinema-copy-${beat.size}`}
                  ref={(el) => {
                    beatCopies.current[i] = el;
                  }}
                >
                  <p className="cinema-kicker">{beat.kicker}</p>
                  <h2 className="cinema-title">{beat.title}</h2>
                  <p className="cinema-body">{beat.body}</p>
                  <p className="cinema-note">{beat.note}</p>
                </div>
              </li>
            ))}
          </ol>

          <div ref={endPanelRef} className="cinema-end-panel" aria-labelledby="cinema-end-title">
            <p className="cinema-kicker">{CINEMA_END.kicker}</p>
            <h2 id="cinema-end-title" className="cinema-title">
              {CINEMA_END.title}
            </h2>
            <p className="cinema-body">{CINEMA_END.body}</p>
            <div className="cinema-cta-row">
              {CINEMA_END.cta.map((cta) => (
                <Link key={cta.href} href={cta.href} className={`cinema-btn cinema-btn-${cta.variant}`}>
                  {cta.label}
                  {cta.variant === "primary" ? <ArrowRight aria-hidden="true" className="cinema-btn-icon" /> : null}
                </Link>
              ))}
              <button type="button" className="cinema-btn cinema-btn-ghost cinema-replay" onClick={restart}>
                {CINEMA_END.replayLabel}
              </button>
            </div>
          </div>

          <nav className="cinema-rail" aria-label="Chuyển nhanh giữa các cảnh">
            {CINEMA_BEATS.map((beat, i) => (
              <button
                key={beat.id}
                type="button"
                className="cinema-rail-btn"
                aria-label={`Tới cảnh ${beat.id}: ${beat.title}`}
                aria-current={isCinema && !atEnd && activeIdx === i ? "step" : undefined}
                onClick={() => goToBeat(i)}
              >
                <span className="cinema-rail-tip" aria-hidden="true">
                  {shortName(beat.kicker, beat.title)}
                </span>
                <span className="cinema-rail-track">
                  <span
                    className="cinema-rail-fill"
                    ref={(el) => {
                      railFills.current[i] = el;
                    }}
                  />
                </span>
                <span className="cinema-rail-label" aria-hidden="true">
                  {beat.id}
                </span>
              </button>
            ))}
            <button
              type="button"
              className="cinema-rail-btn cinema-rail-btn-end"
              aria-label="Tới thẻ kết: Bếp không chỉ là nơi nấu ăn."
              aria-current={isCinema && atEnd ? "step" : undefined}
              onClick={goToEnd}
            >
              <span className="cinema-rail-tip" aria-hidden="true">
                Thẻ kết
              </span>
              <span className="cinema-rail-track">
                <span
                  className="cinema-rail-fill"
                  ref={(el) => {
                    railFills.current[CINEMA_BEATS.length] = el;
                  }}
                />
              </span>
              <span className="cinema-rail-label" aria-hidden="true">
                HẾT
              </span>
            </button>
          </nav>
        </div>
      </section>

      <section id="cinema-outro" className="cinema-outro" aria-labelledby="cinema-outro-title">
        <p className="cinema-kicker">{CINEMA_OUTRO.kicker}</p>
        <h2 id="cinema-outro-title" className="cinema-outro-title">
          {CINEMA_OUTRO.title}
        </h2>
        <p className="cinema-outro-body">{CINEMA_OUTRO.body}</p>
        <p className="cinema-outro-note">{CINEMA_OUTRO.note}</p>
        <p className="cinema-outro-brand">{CINEMA_OUTRO.brand}</p>
      </section>
    </div>
  );
}
