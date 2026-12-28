/** Nối chuỗi class có điều kiện — không cần dependency ngoài. */
export function cn(
  ...parts: Array<string | false | null | undefined>
): string {
  return parts.filter(Boolean).join(" ");
}

/** Cuộn tới một anchor mà không phá vỡ position sticky của trình duyệt. */
export function scrollToAnchor(anchorId: string): void {
  if (typeof document === "undefined") return;
  const target = document.getElementById(anchorId);
  if (!target) return;
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({
    behavior: reduced ? "auto" : "smooth",
    block: "start",
  });
  // Đặt lại tiêu điểm cho bàn phím/screen reader sau khi cuộn từ điều hướng.
  target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
}
