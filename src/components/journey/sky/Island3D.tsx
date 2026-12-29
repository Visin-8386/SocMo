"use client";

import { useEffect, useRef, useState } from "react";
import { withBasePath } from "@/lib/base-path";
import type { IslandTheme } from "./Island";

interface Island3DProps {
  theme: IslandTheme;
  label?: string;
  className?: string;
  enableZoom?: boolean;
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
}: Island3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;

    void import("./island3d-engine")
      .then(({ createIslandEngine }) => {
        if (cancelled || !canvasRef.current) return;
        dispose = createIslandEngine().mountIsland(canvasRef.current, theme, { enableZoom });
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [theme, enableZoom]);

  const alt = label ?? `Hòn đảo bay 3D ${theme}`;

  return (
    <div className={`island-3d-stage ${className}`}>
      {(!ready || failed) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={withBasePath(`/islands/${theme}.webp`)}
          alt={failed ? alt : ""}
          aria-hidden={failed ? undefined : true}
          className="island-3d-fallback"
        />
      ) : null}
      <canvas
        ref={canvasRef}
        className={`island-3d-canvas ${ready ? "is-ready" : ""}`}
        role={ready ? "img" : undefined}
        aria-label={ready ? `${alt} — kéo để xoay` : undefined}
        aria-hidden={ready ? undefined : true}
      />
    </div>
  );
}
