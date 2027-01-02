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

/** Tên ngắn của cảnh cho mục lục bản đọc ("01 / QUẦY PASS" → "Quầy pass"). */
function shortName(kicker: string, fallback: string): string {
  const part = kicker.split("/")[1]?.trim();
  if (!part) return fallback;
  return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
}

/**
 * Trải nghiệm "cuộn để bay qua căn bếp" — dùng cho trang chủ (`home`) và `/demo-cuon`.
 * SSR luôn ra chế độ đọc tĩnh (article) đầy đủ nội dung + CTA; sau khi hydrate,
 * engine nâng cấp thành rạp phim TOÀN MÀN HÌNH: chỉ còn khung phim cuộn kín
 * viewport + thanh tua mảnh + nút quay lại / chuyển bản đọc. Mọi chữ truyện
 * (tiêu đề, lời dẫn, 6 cảnh, thẻ kết, phần sau) chỉ tồn tại ở bản đọc.
 * Riêng trang chủ có thêm overlay mở đầu/kết thúc (class `cinema-home-*`) dẫn sang
 * bản đồ 5 chặng `/hanh-trinh`; `/demo-cuon` không render overlay này.
 */
export function ScrollCinema({ home = false }: { home?: boolean } = {}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hintRef = useRef<HTMLDivElement | null>(null);
  const railFills = useRef<Array<HTMLSpanElement | null>>([]);

  const els = useMemo<CinemaElements>(
    () => ({
      section: sectionRef,
      stage: stageRef,
      canvas: canvasRef,
      hint: hintRef,
      railFills,
    }),
    [],
  );

  const { mode, tier, activeIdx, atEnd, toggleMode, goToBeat, goToEnd } = useCinemaEngine(els);
  const isCinema = mode === "cinema";
  const [nearTop, setNearTop] = useState(true);

  // Trang chủ ở chế độ chiếu phim: thẻ mở đầu chỉ hiện khi còn ở đầu phim.
  useEffect(() => {
    if (!home || !isCinema) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      setNearTop(window.scrollY < 80);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    raf = requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [home, isCinema]);

  // Thông báo cho trình đọc màn hình trong rạp phim: chỉ đổi khi đổi cảnh / tới cuối phim,
  // gộp nhịp (debounce) để cuộn nhanh qua nhiều cảnh không đọc dồn.
  const [announce, setAnnounce] = useState("");
  const lastAnnounceRef = useRef("");
  useEffect(() => {
    if (!isCinema) return;
    if (activeIdx < 0 && !atEnd) {
      lastAnnounceRef.current = "";
      return;
    }
    const beat = CINEMA_BEATS[activeIdx];
    const next = atEnd ? "Cuối phim" : beat ? `Cảnh ${beat.id}: ${beat.title}` : "";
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

  const homeTier = CINEMA_TIERS[tier];

  const handleToggleMode = () => {
    const label = isCinema ? "Bản đọc tĩnh" : "Chế độ chiếu phim";
    lastAnnounceRef.current = label;
    setAnnounce(label);
    toggleMode();
  };

  const topLabel = home ? "Viết lên ước mơ · Hành trình đầu bếp" : CINEMA_TOP_LABEL;
  const endCtas = home
    ? [
        { href: "/hanh-trinh", label: "Mở bản đồ 5 chặng", variant: "primary" as const },
        { href: "/muc-02-kham-pha", label: "Khám phá nghề Đầu bếp", variant: "ghost" as const },
      ]
    : CINEMA_END.cta;

  return (
    <main id="main-content" className="cinema-page" data-mode={mode} style={rootStyle}>
      {!isCinema ? (
        <a className="cinema-skip" href="#cinema-beats">
          Bỏ qua phần mở đầu, đọc nội dung
        </a>
      ) : null}

      <header className="cinema-topbar">
        <Link
          href={home ? "/hanh-trinh" : "/"}
          className="cinema-back"
          aria-label={home ? "Mở bản đồ hành trình" : "Về trang chủ"}
        >
          <span aria-hidden="true">←</span>
          <span className="cinema-back-text">{home ? "Hành trình" : "Về trang chủ"}</span>
        </Link>
        {!isCinema ? <p className="cinema-topbar-label">{topLabel}</p> : null}
        <div className="cinema-topbar-right">
          <button
            type="button"
            className="cinema-mode-btn"
            onClick={handleToggleMode}
            aria-label={isCinema ? "Chuyển sang bản đọc tĩnh" : "Bật bản chiếu phim có hiệu ứng cuộn"}
          >
            {isCinema ? "Bản đọc" : "Bản chiếu phim"}
          </button>
        </div>
        <p className="cinema-sr" aria-live="polite" aria-atomic="true">
          {announce}
        </p>
      </header>

      {!isCinema ? (
        <header className={`cinema-intro${home ? " cinema-intro-home" : ""}`}>
          <p className="cinema-kicker">{home ? "Hướng nghiệp · Học sinh lớp 9" : CINEMA_INTRO.kicker}</p>
          <h1 className="cinema-h1">
            {home ? "Viết lên ước mơ — Hành trình trở thành đầu bếp" : CINEMA_INTRO.title}
          </h1>
          <p className="cinema-lede">
            {home
              ? "Một chuyến đi qua căn bếp thật rồi bước vào 5 chặng khám phá nghề đầu bếp: hiểu mình, tìm hiểu nghề, vẽ bản đồ tương lai, trang bị hành trang và bắt tay hành động."
              : CINEMA_INTRO.lede}
          </p>
          <p className="cinema-meta">
            {home ? "6 cảnh phim cuộn · 5 chặng hành trình · không thu thập dữ liệu" : CINEMA_INTRO.meta}
          </p>
          {home ? (
            <div className="cinema-cta-row">
              <Link href="/hanh-trinh" className="cinema-btn cinema-btn-primary">
                Bắt đầu hành trình
                <ArrowRight aria-hidden="true" className="cinema-btn-icon" />
              </Link>
              <a href="#cinema-beats" className="cinema-btn cinema-btn-ghost">
                Đọc 6 cảnh trong bếp
              </a>
            </div>
          ) : null}
        </header>
      ) : null}

      <section
        ref={sectionRef}
        className="cinema"
        data-mode={mode}
        data-tier={tier}
        aria-label={isCinema ? "Phim cuộn toàn màn hình" : "Chuyến đi qua căn bếp"}
      >
        {!isCinema ? (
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
        ) : null}

        <div ref={stageRef} className="cinema-sticky">
          <div className="cinema-scale" aria-hidden="true">
            {isCinema ? (
              <>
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
              </>
            ) : null}
            <canvas
              ref={canvasRef}
              className="cinema-canvas"
              width={homeTier.width}
              height={homeTier.height}
              aria-hidden="true"
            />
          </div>

          <div className="cinema-scrim" aria-hidden="true" />
          <div ref={hintRef} className="cinema-hint" aria-hidden="true">
            <span className="cinema-hint-dot" />
            <span className="cinema-hint-fine">{CINEMA_HINT.fine}</span>
            <span className="cinema-hint-coarse">{CINEMA_HINT.coarse}</span>
          </div>

          {/* Đảm bảo luôn có đúng một h1 trong chế độ chiếu phim (kể cả /demo-cuon và màn kết). */}
          {isCinema && !(home && nearTop && !atEnd) ? (
            <h1 className="cinema-sr">
              {home ? "Viết lên ước mơ — Hành trình trở thành đầu bếp" : CINEMA_INTRO.title}
            </h1>
          ) : null}

          {home && isCinema && nearTop && !atEnd ? (
            <div className="cinema-home-intro">
              <p className="cinema-home-kicker">Hướng nghiệp · Học sinh lớp 9</p>
              <h1 className="cinema-home-title">Viết lên ước mơ</h1>
              <p className="cinema-home-lede">
                Hành trình trở thành đầu bếp — một chuyến đi qua căn bếp thật và 5 chặng khám phá
                nghề nghiệp, từ hiểu mình đến bắt tay hành động.
              </p>
              <div className="cinema-home-actions">
                <Link href="/hanh-trinh" className="cinema-btn cinema-btn-primary">
                  Bắt đầu hành trình
                  <ArrowRight aria-hidden="true" className="cinema-btn-icon" />
                </Link>
                <button type="button" className="cinema-btn cinema-home-ghost" onClick={handleToggleMode}>
                  Bản đọc
                </button>
              </div>
            </div>
          ) : null}

          {home && isCinema && atEnd ? (
            <div className="cinema-home-end" role="region" aria-labelledby="cinema-home-end-title">
              <p className="cinema-home-kicker">Hết chuyến đi qua căn bếp</p>
              <h2 id="cinema-home-end-title" className="cinema-home-title">
                Bạn muốn thử sức nghề đầu bếp?
              </h2>
              <p className="cinema-home-lede">
                Bản đồ 5 chặng giúp bạn hiểu mình, tìm hiểu nghề, vẽ lộ trình học tập, chuẩn bị
                hành trang và lên kế hoạch hành động đầu tiên.
              </p>
              <div className="cinema-home-actions">
                <Link href="/hanh-trinh" className="cinema-btn cinema-btn-primary">
                  Mở bản đồ hành trình
                  <ArrowRight aria-hidden="true" className="cinema-btn-icon" />
                </Link>
                <button type="button" className="cinema-btn cinema-home-ghost" onClick={handleToggleMode}>
                  Bản đọc
                </button>
              </div>
            </div>
          ) : null}

          {!isCinema ? (
            <ol id="cinema-beats" className="cinema-beats">
              {CINEMA_BEATS.map((beat) => (
                <li key={beat.id} id={`canh-${beat.id}`} className="cinema-beat" data-cinema-beat={beat.id}>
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
                  <div className="cinema-beat-copy">
                    <p className="cinema-kicker">{beat.kicker}</p>
                    <h2 className="cinema-title">{beat.title}</h2>
                    <p className="cinema-body">{beat.body}</p>
                    <p className="cinema-note">{beat.note}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : null}

          {!isCinema ? (
            <div className="cinema-end-panel" aria-labelledby="cinema-end-title">
              <p className="cinema-kicker">{CINEMA_END.kicker}</p>
              <h2 id="cinema-end-title" className="cinema-title">
                {CINEMA_END.title}
              </h2>
              <p className="cinema-body">{CINEMA_END.body}</p>
              <div className="cinema-cta-row">
                {endCtas.map((target) => (
                  <Link key={target.href} href={target.href} className={`cinema-btn cinema-btn-${target.variant}`}>
                    {target.label}
                    {target.variant === "primary" ? <ArrowRight aria-hidden="true" className="cinema-btn-icon" /> : null}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <nav className="cinema-rail" aria-label="Tua nhanh theo cảnh">
            {CINEMA_BEATS.map((beat, i) => (
              <button
                key={beat.id}
                type="button"
                className="cinema-rail-btn"
                aria-label={`Tới cảnh ${beat.id}: ${beat.title}`}
                aria-current={isCinema && !atEnd && activeIdx === i ? "step" : undefined}
                onClick={() => goToBeat(i)}
              >
                <span className="cinema-rail-track">
                  <span
                    className="cinema-rail-fill"
                    ref={(el) => {
                      railFills.current[i] = el;
                    }}
                  />
                </span>
              </button>
            ))}
            <button
              type="button"
              className="cinema-rail-btn cinema-rail-btn-end"
              aria-label="Tới cuối phim"
              aria-current={isCinema && atEnd ? "step" : undefined}
              onClick={goToEnd}
            >
              <span className="cinema-rail-track">
                <span
                  className="cinema-rail-fill"
                  ref={(el) => {
                    railFills.current[CINEMA_BEATS.length] = el;
                  }}
                />
              </span>
            </button>
          </nav>
        </div>
      </section>

      {!isCinema ? (
        <section id="cinema-outro" className="cinema-outro" aria-labelledby="cinema-outro-title">
          <p className="cinema-kicker">{CINEMA_OUTRO.kicker}</p>
          <h2 id="cinema-outro-title" className="cinema-outro-title">
            {CINEMA_OUTRO.title}
          </h2>
          <p className="cinema-outro-body">{CINEMA_OUTRO.body}</p>
          <p className="cinema-outro-note">{CINEMA_OUTRO.note}</p>
          <p className="cinema-outro-brand">{CINEMA_OUTRO.brand}</p>
        </section>
      ) : null}
    </main>
  );
}
