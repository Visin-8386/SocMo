"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useMediaFlags } from "@/hooks/useMediaFlags";
import { withBasePath } from "@/lib/base-path";

export type SocMascotState =
  | "idle"
  | "wave"
  | "jump"
  | "read"
  | "idea"
  | "love"
  | "talk"
  | "sleep";

interface SocMascot3DProps {
  /** Kích thước đặt tên của custom element (px) — phần tử tự co theo bề ngang chứa. */
  size?: number;
  className?: string;
  /** Tự vẫy chào một lần khi mascot hiện trên màn hình. */
  autoWave?: boolean;
  /** Trạng thái phát ngay sau khi nạp xong (mặc định idle). */
  initialState?: SocMascotState;
  onStateChange?: (state: string) => void;
  label?: string;
  /** Nhận handle điều khiển (play/talk/stop/resetDrag/clearDragOffset/cancelDrag) sau khi engine nạp xong — cho bạn đồng hành toàn trang. */
  apiRef?: RefObject<MascotApi | null>;
  /** Bạn đồng hành thuần trang trí (nằm trong cây aria-hidden): hạ tabIndex của
   *  custom element xuống -1 để không còn phần tử focusable trong cây ẩn. */
  decorative?: boolean;
}

export interface MascotApi {
  play: (name: string) => void;
  talk: (seconds?: number) => void;
  stop: () => void;
  resetDrag: () => void;
  foldDragOffset: () => void;
  clearDragOffset: () => void;
  cancelDrag: () => void;
}

type SocMascotElement = HTMLElement & MascotApi;

/**
 * Sóc Mơ 3D (mascot đầu bếp) — lazy-load engine Three.js trong effect
 * nên chunk 3D chỉ tải sau khi Hero hiển thị, không chặn tải trang chính.
 * Engine tự: pause khi ra khỏi viewport, giảm độ phân giải khi FPS thấp,
 * tôn trọng prefers-reduced-motion, nắm kéo để di chuyển + Shift/đ chuột phải để xoay
 * + chạm để chơi (next()) + nhấp đúp để về vị trí gốc (tuỳ chọn).
 */
export function SocMascot3D(props: SocMascot3DProps) {
  const {
    size = 340,
    className,
    autoWave = false,
    initialState = "idle",
    onStateChange,
    label = "Sóc Mơ 3D — nắm kéo để đặt sóc, Shift + kéo để xoay, nhấp để chơi cùng Sóc",
    apiRef,
    decorative = false,
  } = props;
  const flags = useMediaFlags();
  // Màn hẹp / cảm ứng / giảm chuyển động: không tải engine Three.js —
  // hiện ảnh tĩnh nền trong suốt render từ chính model Sóc Mơ 3D.
  const useStatic = flags.narrow || flags.coarsePointer || flags.reducedMotion;

  if (!flags.mounted || useStatic) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={withBasePath("/mascot/soc-3d-static.webp")}
        alt={decorative ? "" : label}
        aria-hidden={decorative ? true : undefined}
        role={decorative ? undefined : "img"}
        width={size}
        height={size}
        draggable={false}
        className={className}
        style={{ width: `${size}px`, maxWidth: "100%", aspectRatio: "1", display: "block" }}
      />
    );
  }

  return (
    <SocMascot3DEngine
      size={size}
      className={className}
      autoWave={autoWave}
      initialState={initialState}
      onStateChange={onStateChange}
      label={label}
      apiRef={apiRef}
      decorative={decorative}
    />
  );
}

function SocMascot3DEngine({
  size = 340,
  className,
  autoWave = false,
  initialState = "idle",
  onStateChange,
  label = "Sóc Mơ 3D — nắm kéo để đặt sóc, Shift + kéo để xoay, nhấp để chơi cùng Sóc",
  apiRef,
  decorative = false,
}: SocMascot3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const elementRef = useRef<SocMascotElement | null>(null);
  const readyRef = useRef(false);
  const [engineFailed, setEngineFailed] = useState(false);
  const onStateChangeRef = useRef(onStateChange);
  useEffect(() => {
    onStateChangeRef.current = onStateChange;
  }, [onStateChange]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let waveTimer: number | null = null;
    let element: SocMascotElement | null = null;
    let stateHandler: ((event: Event) => void) | null = null;
    let idleHandle: number | undefined;
    let timerHandle: number | undefined;

    const load = () => {
      if (cancelled) return;
      void import("./soc-mascot-3d")
      .then(() => {
        if (cancelled || !hostRef.current) return;
        element = document.createElement("soc-mascot-3d") as SocMascotElement;
        element.setAttribute("size", String(size));
        if (decorative) {
          // Mascot trang trí: ẩn khỏi cây accessibility thay vì role="img" không có tên.
          element.setAttribute("aria-hidden", "true");
        } else {
          element.setAttribute("aria-label", label);
          element.setAttribute("role", "img");
          element.setAttribute("title", label);
        }
        stateHandler = (event: Event) => {
          const detail = (event as CustomEvent<string>).detail;
          if (typeof detail === "string") onStateChangeRef.current?.(detail);
        };
        element.addEventListener("statechange", stateHandler);
        hostRef.current.appendChild(element);
        if (decorative) element.tabIndex = -1;
        elementRef.current = element;
        readyRef.current = true;
        if (apiRef) apiRef.current = element;

        if (initialState !== "idle") {
          element.play(initialState);
        } else if (autoWave) {
          waveTimer = window.setTimeout(() => element?.play("wave"), 450);
        }
      })
      .catch(() => {
        // Engine nạp lỗi (mạng/WebGL bị chặn): chuyển sang ảnh tĩnh cùng model.
        if (!cancelled) setEngineFailed(true);
      });
    };

    // Nạp engine khi trình duyệt rảnh để không tranh tài nguyên với lần vẽ
    // đầu của trang trên máy trường yếu; tối đa chờ 2,5 giây.
    if (typeof window.requestIdleCallback === "function") {
      idleHandle = window.requestIdleCallback(load, { timeout: 2500 });
    } else {
      timerHandle = window.setTimeout(load, 1200);
    }

    return () => {
      cancelled = true;
      if (idleHandle !== undefined) window.cancelIdleCallback(idleHandle);
      if (timerHandle !== undefined) window.clearTimeout(timerHandle);
      if (waveTimer !== null) window.clearTimeout(waveTimer);
      if (element && stateHandler) element.removeEventListener("statechange", stateHandler);
      // Nếu đang kéo lúc unmount, kết thúc drag trước khi tháo phần tử để sự kiện
      // socdragcancel vẫn kịp nổi lên bạn đồng hành (không bị kẹt draggingRef).
      element?.cancelDrag?.();
      element?.remove();
      elementRef.current = null;
      readyRef.current = false;
      if (apiRef && apiRef.current === element) apiRef.current = null;
    };
    // Chỉ tạo phần tử một lần khi mount; size/label cố định theo lần render đầu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cho phép điều khiển từ bên ngoài qua prop initialState thay đổi sau mount.
  useEffect(() => {
    if (initialState !== "idle" && readyRef.current) {
      elementRef.current?.play(initialState);
    }
  }, [initialState]);

  return (
    <div ref={hostRef} className={className}>
      {engineFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={withBasePath("/mascot/soc-3d-static.webp")}
          alt={decorative ? "" : label}
          aria-hidden={decorative ? true : undefined}
          role={decorative ? undefined : "img"}
          width={size}
          height={size}
          draggable={false}
          style={{ width: `${size}px`, maxWidth: "100%", aspectRatio: "1", display: "block" }}
        />
      ) : null}
    </div>
  );
}
