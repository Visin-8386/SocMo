"use client";

import { useEffect, useRef, useState } from "react";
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
 * - Game tự báo chiều cao qua postMessage 'thepass:resize' — trang chính
 *   điều chỉnh height theo, không tạo thanh cuộn lồng.
 * - Khi kết thúc ca, game gửi 'thepass:finish' kèm log từng đĩa;
 *   khung quy đổi điểm 0–1 của từng đĩa thành sao và ghi vào hồ sơ chung,
 *   để Sổ tay/Mục 02 hoàn thành dùng chung một nguồn dữ liệu.
 * - Chỉ chấp nhận message từ đúng origin của trang (chống giả mạo từ nơi khác).
 */
export function ThePassFrame({ onResult }: ThePassFrameProps) {
  const [height, setHeight] = useState(980);
  const onResultRef = useRef(onResult);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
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
  }, []);

  return (
    <div>
      <div className="overflow-hidden rounded-[28px] border border-hairline bg-linen shadow-[0_30px_70px_-40px_rgba(87,60,30,0.55)]">
        <iframe
          title="Trạm Kiểm Duyệt Cửa Bếp — trò chơi soi lỗi món ăn trong Mục 02"
          src={THEPASS_URL}
          sandbox="allow-scripts allow-same-origin"
          loading="lazy"
          referrerPolicy="no-referrer"
          className="block w-full border-0"
          style={{ height: `${height}px` }}
        />
      </div>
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
    </div>
  );
}
