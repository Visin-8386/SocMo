"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { withBasePath } from "@/lib/base-path";
import type { KitchenResult } from "@/types/career";

const THEPASS_URL = withBasePath("/thepass/index.html");

interface ThePassFrameProps {
  /** Nhận kết quả từng đĩa từ game nhúng để ghi vào hồ sơ hành trình của trang chính. */
  onResult: (dishId: string, result: KitchenResult) => void;
}

interface ThePassLogEntry {
  key?: unknown;
  pts?: unknown;
}

function starsFromPoints(pts: number): number {
  if (pts >= 1) return 5;
  if (pts >= 0.75) return 4;
  if (pts >= 0.5) return 3;
  if (pts > 0) return 2;
  return 1;
}

/**
 * Nhúng trò chơi Trạm Kiểm Duyệt (public/thepass/index.html) cùng origin.
 * - Khi người chơi bắt đầu một ca ('thepass:start'), khung game phủ toàn màn hình,
 *   che toàn bộ trang chính để chỉ còn thấy game. Có thể thoát bằng nút "✕ Thoát"
 *   trong game, phím Esc, hoặc thoát chế độ toàn màn hình của trình duyệt.
 * - Game tự báo chiều cao qua postMessage 'thepass:resize' — trang chính
 *   điều chỉnh height theo, không tạo thanh cuộn lồng. Khi đang phủ toàn màn hình
 *   thì iframe luôn cao bằng viewport.
 * - Khi kết thúc ca, game gửi 'thepass:finish' kèm log từng đĩa;
 *   khung quy đổi điểm 0–1 của từng đĩa thành sao và ghi vào hồ sơ chung,
 *   để Sổ tay/Mục 02 hoàn thành dùng chung một nguồn dữ liệu.
 * - Chỉ chấp nhận message từ đúng origin và đúng iframe của game (chống giả mạo từ nơi khác).
 */
export function ThePassFrame({ onResult }: ThePassFrameProps) {
  const [height, setHeight] = useState(980);
  const [fullscreen, setFullscreen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const onResultRef = useRef(onResult);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const fullscreenRef = useRef(false);
  // Chỉ true khi trình duyệt thực sự đã vào fullscreen gốc cho khung game.
  // Tránh trường hợp trình duyệt bắn fullscreenchange rỗng (hoặc request bị chặn)
  // làm lớp phủ fixed bị đóng ngay khi vừa bấm bắt đầu trên điện thoại.
  const nativeFullscreenRef = useRef(false);

  const setFullscreenState = useCallback((on: boolean) => {
    if (fullscreenRef.current === on) return;
    fullscreenRef.current = on;
    setFullscreen(on);
  }, []);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  // Khóa cuộn trang chính + cho phép thoát bằng Esc khi game đang phủ toàn màn hình.
  // Khóa cả html, body và chặn overscroll để trên iOS Safari trang phía sau không
  // trôi theo khi ngón tay miết trong iframe.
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
    // html có scrollbar-gutter: stable — tạm bỏ để lớp phủ phủ kín cả dải thanh cuộn cũ.
    root.style.scrollbarGutter = "auto";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setFullscreenState(false);
      nativeFullscreenRef.current = false;
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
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

  // Người dùng thoát chế độ toàn màn hình gốc của trình duyệt (Esc / nút hệ thống)
  // thì cũng trả khung game về trạng thái nhúng bình thường.
  useEffect(() => {
    const onFullscreenChange = () => {
      if (document.fullscreenElement === shellRef.current) {
        nativeFullscreenRef.current = true;
        return;
      }
      if (!document.fullscreenElement && nativeFullscreenRef.current) {
        nativeFullscreenRef.current = false;
        setFullscreenState(false);
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
    };
  }, [setFullscreenState]);

  // Đồng bộ trạng thái toàn màn hình cho game (hiện/ẩn nút "✕ Thoát" và thanh tiêu đề dính).
  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: "thepass:fullscreen", on: fullscreen },
      window.location.origin,
    );
  }, [fullscreen]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as
        | { type?: unknown; height?: unknown; log?: unknown }
        | null;
      if (!data || typeof data !== "object") return;

      if (data.type === "thepass:resize" && typeof data.height === "number") {
        const next = Math.round(data.height);
        if (Number.isFinite(next)) {
          setHeight(Math.max(620, Math.min(2600, next)));
        }
        return;
      }

      if (data.type === "thepass:start") {
        if (!fullscreenRef.current) {
          setFullscreenState(true);
          // Cố gắng bật toàn màn hình gốc của trình duyệt (ẩn cả thanh địa chỉ);
          // nếu trình duyệt chặn (vd. iOS) thì lớp phủ fixed vẫn phủ kín màn hình.
          const shell = shellRef.current;
          if (shell && typeof shell.requestFullscreen === "function" && !document.fullscreenElement) {
            try {
              const req = shell.requestFullscreen();
              if (req && typeof req.then === "function") {
                req.then(() => { nativeFullscreenRef.current = true; }).catch(() => {});
              } else {
                nativeFullscreenRef.current = true;
              }
            } catch {
              nativeFullscreenRef.current = false;
            }
          }
        }
        return;
      }

      if (data.type === "thepass:exit") {
        if (fullscreenRef.current) {
          setFullscreenState(false);
          nativeFullscreenRef.current = false;
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          }
        }
        return;
      }

      if (data.type === "thepass:finish" && Array.isArray(data.log)) {
        for (const entry of data.log as ThePassLogEntry[]) {
          if (entry && typeof entry.key === "string" && entry.key.length > 0) {
            const pts = typeof entry.pts === "number" ? entry.pts : 0;
            onResultRef.current(entry.key, {
              stars: starsFromPoints(pts),
              passed: pts > 0,
            });
          }
        }
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [setFullscreenState]);

  // Lưu ý: không portal phần fullscreen ra khỏi vị trí — di chuyển iframe trong DOM sẽ
  // tải lại game và mất ca vừa bắt đầu. Thay vào đó khối chứa (2.4) không tạo stacking
  // context để lớp phủ fixed z-[260] nổi trên header/footer.
  return (
    <div
      ref={shellRef}
      id="thepass"
      role={fullscreen ? "dialog" : undefined}
      aria-modal={fullscreen ? true : undefined}
      aria-label={fullscreen ? "Trạm Kiểm Duyệt Cửa Bếp — đang mở toàn màn hình" : undefined}
      className={
        fullscreen
          ? "thepass-fullscreen-shell fixed inset-0 z-[260] flex flex-col overflow-hidden bg-linen"
          : "scroll-mt-24"
      }
    >
      <div
        className={
          fullscreen
            ? "h-full w-full overflow-hidden"
            : "relative overflow-hidden rounded-[28px] border border-hairline bg-linen shadow-[0_30px_70px_-40px_rgba(87,60,30,0.55)]"
        }
      >
        {!loaded && !fullscreen ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-[1] flex h-[420px] flex-col items-center justify-center gap-3 rounded-[28px] bg-linen"
          >
            <span className="flex h-14 w-14 animate-pulse items-center justify-center rounded-full bg-accent text-paper">
              <svg viewBox="0 0 24 24" className="ml-0.5 h-6 w-6" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
              Đang mở Trạm Kiểm Duyệt…
            </p>
          </div>
        ) : null}
        <iframe
          ref={iframeRef}
          title="Trạm Kiểm Duyệt Cửa Bếp — trò chơi soi lỗi món ăn trong Mục 02"
          src={THEPASS_URL}
          sandbox="allow-scripts allow-same-origin"
          allow="fullscreen"
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => {
            setLoaded(true);
            iframeRef.current?.contentWindow?.postMessage(
              { type: "thepass:fullscreen", on: fullscreenRef.current },
              window.location.origin,
            );
          }}
          className={
            fullscreen
              ? "thepass-fullscreen-iframe block w-full border-0"
              : "block w-full border-0 transition-opacity duration-300"
          }
          style={fullscreen ? undefined : { height: `${height}px` }}
        />
      </div>
      {!fullscreen ? (
        <p className="mt-3 text-right">
          <a
            href={THEPASS_URL}
            target="_blank"
            rel="noreferrer noopener"
            className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted underline decoration-hairline underline-offset-4 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent-deep"
          >
            Mở game toàn màn hình
          </a>
        </p>
      ) : null}
    </div>
  );
}
