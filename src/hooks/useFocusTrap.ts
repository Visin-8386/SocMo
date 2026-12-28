"use client";

import { useEffect, useRef } from "react";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface FocusTrapOptions {
  active: boolean;
  onEscape?: () => void;
  /** Phần tử nhận focus đầu tiên khi mở (mặc định: phần tử focusable đầu tiên trong dialog). */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Focus trap cho Modal/Drawer:
 * - Lưu phần tử đang focus trước khi mở, trả lại khi đóng.
 * - Tab/Shift+Tab vòng trong dialog, Escape đóng.
 * - Chặn cuộn nền (body overflow hidden) trong lúc dialog mở — khôi phục khi đóng.
 * Trả về ref để gắn vào container dialog.
 */
export function useFocusTrap<T extends HTMLElement = HTMLDivElement>(
  { active, onEscape, initialFocusRef }: FocusTrapOptions,
) {
  const containerRef = useRef<T | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    if (!active) return;

    previouslyFocusedRef.current =
      typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;

    const container = containerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusInitial = () => {
      const target =
        initialFocusRef?.current ??
        container?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      target?.focus({ preventScroll: true });
    };
    // Chờ một nhịp để animation mở dialog kịp gắn vào DOM.
    const raf = requestAnimationFrame(focusInitial);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onEscapeRef.current?.();
        return;
      }
      if (event.key !== "Tab" || !container) return;
      const focusable = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((el) => !el.hasAttribute("disabled") && el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;
      if (event.shiftKey) {
        if (activeElement === first || !container.contains(activeElement)) {
          event.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else if (activeElement === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      const previous = previouslyFocusedRef.current;
      if (previous && typeof previous.focus === "function") {
        previous.focus({ preventScroll: true });
      }
    };
  }, [active, initialFocusRef]);

  return containerRef;
}
