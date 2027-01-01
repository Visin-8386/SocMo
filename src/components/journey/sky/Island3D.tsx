"use client";

import { useEffect, useRef, useState } from "react";
import { withBasePath } from "@/lib/base-path";
import { useMediaFlags } from "@/hooks/useMediaFlags";
import type { IslandTheme } from "./Island";

interface Island3DProps {
  theme: IslandTheme;
  className?: string;
  enableZoom?: boolean;
  /** < 1 để camera lại gần, đảo to và nổi bật hơn. */
  zoom?: number;
  /** Tốc độ tự xoay (mặc định 0.55). */
  spin?: number;
  /** Ưu tiên tải ảnh dự phòng khi đảo nằm ngay above-the-fold (hero). */
  priority?: boolean;
}

/**
 * Hòn đảo bay 3D thật (Three.js low-poly): kéo để xoay, tự xoay nhẹ, tôn trọng
 * prefers-reduced-motion. Trong lúc engine nạp, hiện ảnh render dự phòng để không trống khung.
 * Toàn bộ khối là trang trí (`aria-hidden="true"`): tương tác kéo chỉ có chuột/cảm ứng,
 * không có phương án bàn phím nên không công bố `role="img"` hay nhắc "kéo để xoay" với AT.
 *
 * Tối ưu tải:
 * - Chỉ nạp engine (chunk Three.js ~590KB) khi canvas sắp vào viewport (IntersectionObserver).
 * - Màn hẹp / cảm ứng / reduced-motion: không nạp Three.js, dùng ảnh WebP tĩnh.
 */
export function Island3D({
  theme,
  className = "",
  enableZoom = false,
  zoom,
  spin,
  priority = false,
}: Island3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const flags = useMediaFlags();
  const key = `${theme}|${enableZoom}|${zoom ?? ""}|${spin ?? ""}`;
  const [paintedKey, setPaintedKey] = useState<string | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);

  // Chỉ tải Three.js trên desktop có con trỏ chính xác; còn lại dùng ảnh tĩnh.
  const staticMode = flags.mounted && (flags.narrow || flags.coarsePointer || flags.reducedMotion);

  useEffect(() => {
    if (!flags.mounted) return;
    if (staticMode) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailedKey(key);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let started = false;
    let dispose: (() => void) | undefined;
    let raf1 = 0;
    let raf2 = 0;
    let io: IntersectionObserver | null = null;

    const start = () => {
      if (started || cancelled) return;
      started = true;
      io?.disconnect();
      io = null;
      setFailedKey((prev) => (prev === key ? null : prev));
      void import("./island3d-engine")
        .then(({ createIslandEngine }) => {
          if (cancelled || !canvasRef.current) return;
          dispose = createIslandEngine().mountIsland(canvasRef.current, theme, {
            enableZoom,
            zoom,
            spin,
            coarsePointer: false,
            reducedMotion: false,
          });
          // Chờ hai khung hình để engine kịp vẽ frame WebGL đầu tiên trước khi
          // ẩn ảnh dự phòng — tránh chớp trống lúc dựng đảo.
          raf1 = requestAnimationFrame(() => {
            raf2 = requestAnimationFrame(() => {
              if (!cancelled) setPaintedKey(key);
            });
          });
        })
        .catch(() => {
          if (!cancelled) setFailedKey(key);
        });
    };

    if (typeof IntersectionObserver === "function") {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) start();
        },
        { rootMargin: "240px 0px" },
      );
      io.observe(canvas);
    } else {
      start();
    }

    return () => {
      cancelled = true;
      io?.disconnect();
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      dispose?.();
    };
  }, [key, theme, enableZoom, zoom, spin, flags.mounted, staticMode]);

  const painted = paintedKey === key && !staticMode;
  const failed = failedKey === key || staticMode;

  return (
    <div className={`island-3d-stage ${className}`} aria-hidden="true">
      {(!painted || failed) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={withBasePath(`/islands/${theme}.webp`)}
          alt=""
          className={`island-3d-fallback ${painted && !failed ? "is-hidden" : ""}`}
          fetchPriority={priority ? "high" : undefined}
        />
      ) : null}
      <canvas
        ref={canvasRef}
        className={`island-3d-canvas ${painted && !failed ? "is-ready" : ""}`}
      />
    </div>
  );
}
