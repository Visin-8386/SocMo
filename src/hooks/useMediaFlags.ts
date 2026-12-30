"use client";

import { useEffect, useState } from "react";

export interface MediaFlags {
  /** Đã mount trên client (tránh hydration mismatch). */
  mounted: boolean;
  /** Chuột/trackpad chính xác (pointer: fine). */
  finePointer: boolean;
  /** Cảm ứng thô (pointer: coarse) — điện thoại/tablet. */
  coarsePointer: boolean;
  /** Người dùng bật giảm chuyển động trong hệ điều hành. */
  reducedMotion: boolean;
  /** Màn hình đang có con trỏ hover thật: (hover: hover) and (pointer: fine). */
  canHover: boolean;
  /** Chiều ngang dưới 768px (điện thoại / tablet dọc). */
  narrow: boolean;
}

/**
 * Đọc matchMedia an toàn sau mount — không gọi trong render lần đầu
 * để server/client tránh lệch hydration.
 */
export function useMediaFlags(): MediaFlags {
  const [flags, setFlags] = useState<MediaFlags>({
    mounted: false,
    finePointer: false,
    coarsePointer: false,
    reducedMotion: false,
    canHover: false,
    narrow: false,
  });

  useEffect(() => {
    const mqFine = window.matchMedia("(pointer: fine)");
    const mqCoarse = window.matchMedia("(pointer: coarse)");
    const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mqHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const mqNarrow = window.matchMedia("(max-width: 767px)");

    const sync = () => {
      setFlags({
        mounted: true,
        finePointer: mqFine.matches,
        coarsePointer: mqCoarse.matches,
        reducedMotion: mqReduced.matches,
        canHover: mqHover.matches,
        narrow: mqNarrow.matches,
      });
    };

    sync();
    const queries = [mqFine, mqCoarse, mqReduced, mqHover, mqNarrow];
    queries.forEach((mq) => mq.addEventListener("change", sync));
    return () => queries.forEach((mq) => mq.removeEventListener("change", sync));
  }, []);

  return flags;
}
