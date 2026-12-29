"use client";

import { useEffect, useRef, useState } from "react";
import { withBasePath } from "@/lib/base-path";
import type { IslandTheme } from "./Island";

interface Island3DProps {
  theme: IslandTheme;
  label?: string;
  className?: string;
  enableZoom?: boolean;
  /** < 1 để camera lại gần, đảo to và nổi bật hơn. */
  zoom?: number;
  /** Tốc độ tự xoay (mặc định 0.55). */
  spin?: number;
}

/**
 * Hòn đảo bay 3D thật (Three.js low-poly): kéo để xoay, tự xoay nhẹ, tôn trọng
 * prefers-reduced-motion. Trong lúc engine nạp, hiện ảnh render dự phòng để không trống khung.
 */
export function Island3D({
  theme,
  label,
  className = "",
  enableZoom = false,
  zoom,
  spin,
}: Island3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const key = `${theme}|${enableZoom}|${zoom ?? ""}|${spin ?? ""}`;
  const [paintedKey, setPaintedKey] = useState<string | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;
    let raf1 = 0;
    let raf2 = 0;

    void import("./island3d-engine")
      .then(({ createIslandEngine }) => {
        if (cancelled || !canvasRef.current) return;
        dispose = createIslandEngine().mountIsland(canvasRef.current, theme, { enableZoom, zoom, spin });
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

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      dispose?.();
    };
  }, [key, theme, enableZoom, zoom, spin]);

  const painted = paintedKey === key;
  const failed = failedKey === key;
  const alt = label ?? `Hòn đảo bay 3D ${theme}`;

  return (
    <div className={`island-3d-stage ${className}`}>
      {(!painted || failed) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={withBasePath(`/islands/${theme}.webp`)}
          alt={failed ? alt : ""}
          aria-hidden={failed ? undefined : true}
          className={`island-3d-fallback ${painted && !failed ? "is-hidden" : ""}`}
        />
      ) : null}
      <canvas
        ref={canvasRef}
        className={`island-3d-canvas ${painted && !failed ? "is-ready" : ""}`}
        role={painted && !failed ? "img" : undefined}
        aria-label={painted && !failed ? `${alt} — kéo để xoay` : undefined}
        aria-hidden={painted && !failed ? undefined : true}
      />
    </div>
  );
}
