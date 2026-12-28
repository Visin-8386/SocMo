import { MascotSocMo } from "./MascotSocMo";

/**
 * Màn mở đầu thuần CSS — render sẵn từ server, tối đa 0.85s, 1 lần/session.
 * Không đợi client mount (tránh hiện nội dung rồi mới bị che), không cần JS
 * để biến mất, pointer-events: none nên không bao giờ khóa tương tác.
 * Script inline trong layout đọc sessionStorage để bỏ qua các lần xem sau
 * bằng cách gắn class `curtain-seen` lên <html> (CSS ẩn màn này).
 * Với prefers-reduced-motion, CSS tắt màn này ngay lập tức.
 */
export function OpeningCurtain() {
  return (
    <div
      aria-hidden="true"
      className="opening-curtain fixed inset-0 z-[200] flex flex-col items-center justify-center gap-4 bg-espresso text-paper"
    >
      <span className="curtain-squirrel text-accent-dark">
        <MascotSocMo variant="chef" size={72} title="" />
      </span>
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-parchment">
        Viết nên ước mơ · Số 01
      </p>
      <span className="h-px w-24 bg-accent-dark/70" aria-hidden="true" />
    </div>
  );
}
