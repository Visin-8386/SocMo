/**
 * Bản chữ DOM đầy đủ của truyện (trợ năng, chọn/copy được, không phụ thuộc WebGL):
 * - Dùng làm bản dự phòng khi không có WebGL / engine lỗi / người đọc bật “Bản chữ”.
 * - Ở chế độ 3D, một bản rút gọn (không ảnh) được đặt sr-only để trình đọc màn hình đọc được toàn bộ lời.
 * Nội dung lấy 100% từ dữ liệu gốc, không thêm bớt sự kiện hay số liệu.
 */
import type { CSSProperties } from "react";
import {
  END_RULES,
  PAGES,
  PANELS,
  SPEAKER_NAMES,
  SPREADS,
  STORY,
  effectiveCrop,
  type ArtPanelSpec,
  type BubbleSpec,
  type PageId,
  type PageLayout,
  type PropSpec,
} from "@/data/comic/hop-mau-bien-mat";
import { withBasePath } from "@/lib/base-path";

export interface ComicReaderTextProps {
  /** Chỉ hiển thị một spread (0..8) khi ở chế độ Bản chữ có điều hướng; bỏ trống để hiện toàn bộ. */
  onlySpread?: number | null;
  /** Có render ảnh minh họa (cắt từ panel, không chữ) hay không. */
  images?: boolean;
  /** Có render CTA/nút bấm trong trang kết hay không (bản sr-only tắt để không tạo focus ẩn). */
  interactive?: boolean;
  /** Gọi khi bấm CTA trong trang kết (chế độ nhúng/toàn màn hình). Không có → dùng link. */
  onGoToThePass?: () => void;
  /** Gọi khi bấm “Đọc lại từ đầu”. Không có → không hiện nút này. */
  onRestart?: () => void;
  /** Tiền tố URL cho ảnh tĩnh. */
  basePath?: string;
}

function pageAnchor(pageId: PageId): string {
  return pageId;
}

function ArtFigure({ art, alt, basePath }: { art: ArtPanelSpec; alt: string; basePath: string }) {
  const [x0, y0, x1, y1] = effectiveCrop(art.crop, art.frame[2], art.frame[3], art.focus);
  const cw = Math.max(0.01, x1 - x0);
  const ch = Math.max(0.01, y1 - y0);
  const band = PANELS[art.panel];
  const prefix = basePath.replace(/\/+$/, "");
  const style: CSSProperties = {
    aspectRatio: `${art.frame[2].toFixed(4)} / ${art.frame[3].toFixed(4)}`,
  };
  const imgStyle = {
    position: "absolute" as const,
    width: `${(100 / cw).toFixed(4)}%`,
    height: `${(100 / ch).toFixed(4)}%`,
    maxWidth: "none",
    left: `${((-x0 / cw) * 100).toFixed(4)}%`,
    top: `${((-y0 / ch) * 100).toFixed(4)}%`,
  };
  return (
    <figure className="comic-text-figure">
      <div className="comic-text-art" style={style}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${prefix}/comic/art/${band.src}-900.webp`}
          alt={alt}
          loading="lazy"
          decoding="async"
          width={900}
          height={675}
          style={imgStyle}
        />
      </div>
    </figure>
  );
}

function PropText({ prop }: { prop: PropSpec }) {
  if (prop.kind === "fridge") {
    return (
      <p className="comic-text-prop">
        <span className="comic-text-prop-label">Nhãn tủ mát:</span> {prop.items.join(" · ")} — {prop.note}
      </p>
    );
  }
  return (
    <div className="comic-text-prop">
      <p>
        <span className="comic-text-prop-label">Vật trên bàn:</span> {prop.title}
      </p>
      <p>{prop.rows.join(" · ")}</p>
      <p>{prop.note}</p>
    </div>
  );
}

function Bubbles({ bubbles }: { bubbles: BubbleSpec[] }) {
  return (
    <ul className="comic-text-dialogue">
      {bubbles.map((b, i) => (
        <li key={`${b.who}-${i}`}>
          <strong className="comic-text-speaker">{SPEAKER_NAMES[b.who]}:</strong> {b.text}
        </li>
      ))}
    </ul>
  );
}

function TextPage({
  page,
  images,
  interactive,
  basePath,
  onGoToThePass,
  onRestart,
}: {
  page: PageLayout;
  images: boolean;
  interactive: boolean;
  basePath: string;
  onGoToThePass?: () => void;
  onRestart?: () => void;
}) {
  const id = `comic-text-${pageAnchor(page.id)}`;
  const heading = page.folio ? `Trang ${page.folio}` : page.id === "e1" ? "Trang lót đầu sách" : page.id === "e2" ? "Trang lót cuối sách" : "Bìa";

  if (page.kind === "art") {
    return (
      <article id={id} className="comic-text-page" aria-label={`${heading}. ${page.alt}`}>
        <p className="comic-text-folio">{heading}</p>
        {images && page.art ? <ArtFigure art={page.art} alt={page.alt} basePath={basePath} /> : null}
        {page.caption ? (
          <p className="comic-text-caption">
            <span className="comic-text-caption-label">Lời kể:</span> {page.caption.text}
          </p>
        ) : null}
        {page.bubbles && page.bubbles.length > 0 ? <Bubbles bubbles={page.bubbles} /> : null}
        {page.sfx ? (
          <p className="comic-text-sfx">
            <span className="comic-text-caption-label">Tiếng động:</span> {page.sfx.text}
          </p>
        ) : null}
        {page.props?.map((prop, i) => <PropText key={i} prop={prop} />)}
      </article>
    );
  }

  if (page.kind === "title") {
    return (
      <article id={id} className="comic-text-page comic-text-titlepage">
        <p className="comic-text-folio">{heading}</p>
        <p className="comic-text-kicker">{STORY.kicker}</p>
        <h3 className="comic-text-bigtitle">{STORY.title}</h3>
        <p className="comic-text-series">{STORY.series}</p>
        <p className="comic-text-tagline">{STORY.tagline}</p>
        <ul className="comic-text-cast">
          {STORY.cast.map((member) => (
            <li key={member.who}>
              <strong>{member.name}</strong> — {member.role}
            </li>
          ))}
        </ul>
        <p className="comic-text-blurb">{STORY.blurb}</p>
        <p className="comic-text-publisher">{STORY.publisher}</p>
      </article>
    );
  }

  if (page.kind === "rules") {
    return (
      <article id={id} className="comic-text-page">
        <p className="comic-text-folio">{heading}</p>
        <h3 className="comic-text-heading">Ba điều Sóc Dẻ dặn</h3>
        <p>Trước khi rời bếp, nhớ nằm lòng:</p>
        <ol className="comic-text-rules">
          {END_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
      </article>
    );
  }

  if (page.kind === "end") {
    return (
      <article id={id} className="comic-text-page">
        <p className="comic-text-folio">{heading}</p>
        <p className="comic-text-kicker">{STORY.endKicker}</p>
        <h3 className="comic-text-heading">{STORY.endTitle}</h3>
        <p>Mang theo ba điều này vào bếp mỗi ngày:</p>
        <ol className="comic-text-rules">
          {END_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
        {interactive ? (
          <div className="comic-text-actions">
            {onGoToThePass ? (
              <button type="button" className="comic-cta-primary" onClick={onGoToThePass}>
                Vào Trạm Kiểm Duyệt
              </button>
            ) : (
              <a className="comic-cta-primary" href={`${withBasePath("/muc-02-kham-pha")}#thepass`}>
                Vào Trạm Kiểm Duyệt
              </a>
            )}
            {onRestart ? (
              <button type="button" className="comic-cta-secondary" onClick={onRestart}>
                Đọc lại từ đầu
              </button>
            ) : null}
          </div>
        ) : null}
      </article>
    );
  }

  if (page.kind === "colophon") {
    return (
      <article id={id} className="comic-text-page">
        <p className="comic-text-folio">{heading}</p>
        <h3 className="comic-text-heading">{STORY.colophon[0]}</h3>
        {STORY.colophon.slice(1).map((line) => (
          <p key={line}>{line}</p>
        ))}
      </article>
    );
  }

  if (page.kind === "notes") {
    return (
      <article id={id} className="comic-text-page">
        <p className="comic-text-folio">{heading}</p>
        <h3 className="comic-text-heading">Ghi chú của em</h3>
        <p>Ba dòng kẻ để em ghi lại điều mình nhớ nhất.</p>
        <ol className="comic-text-notes">
          {STORY.notesPrompts.map((prompt) => (
            <li key={prompt}>{prompt}</li>
          ))}
        </ol>
      </article>
    );
  }

  if (page.kind === "endpaper") {
    return (
      <article id={id} className="comic-text-page">
        <p className="comic-text-folio">{heading}</p>
        <p>{page.alt}</p>
      </article>
    );
  }

  return (
    <article id={id} className="comic-text-page">
      <p className="comic-text-folio">{heading}</p>
      <p>{page.alt}</p>
    </article>
  );
}

export function ComicReaderText({
  onlySpread = null,
  images = true,
  interactive = true,
  onGoToThePass,
  onRestart,
  basePath = "",
}: ComicReaderTextProps) {
  const spreads = onlySpread != null ? SPREADS.slice(onlySpread, onlySpread + 1) : SPREADS;
  return (
    <div className="comic-text-reader">
      {spreads.map((spread) => (
        <section
          key={spread.id}
          id={`comic-text-${spread.id}`}
          className="comic-text-spread"
          aria-label={spread.label}
        >
          {spreads.length > 1 ? (
            <h2 className="comic-text-spread-label">{spread.label}</h2>
          ) : (
            <h2 className="sr-only">{spread.label}</h2>
          )}
          <div className="comic-text-pages">
            {spread.pages.map((pid) => {
              const page = PAGES[pid];
              if (!page) return null;
              return (
                <TextPage
                  key={pid}
                  page={page}
                  images={images}
                  interactive={interactive}
                  basePath={basePath}
                  onGoToThePass={onGoToThePass}
                  onRestart={onRestart}
                />
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
