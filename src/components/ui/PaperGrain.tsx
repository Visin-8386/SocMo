const TILE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Ccircle cx='14' cy='20' r='1' fill='%231C1917'/%3E%3Ccircle cx='58' cy='44' r='0.8' fill='%231C1917'/%3E%3Ccircle cx='96' cy='14' r='1' fill='%2357534E'/%3E%3Ccircle cx='34' cy='78' r='0.9' fill='%231C1917'/%3E%3Ccircle cx='82' cy='96' r='1' fill='%2357534E'/%3E%3Ccircle cx='108' cy='66' r='0.8' fill='%231C1917'/%3E%3Cpath d='M8 108 L38 108' stroke='%231C1917' stroke-width='0.6'/%3E%3Cpath d='M70 30 L102 30' stroke='%2357534E' stroke-width='0.6'/%3E%3C/svg%3E";

/**
 * Hạt giấy tĩnh siêu nhẹ: tile SVG data-URI <= 120x120, opacity 0.025.
 * KHÔNG dùng feTurbulence động. Đặt z-[1] dưới Header/Modal/Drawer;
 * các chương nền tối Espresso dùng `relative z-[2]` để phủ lên lớp này
 * (tắt grain trên nền tối đúng spec). Không dùng trong node chụp Poster.
 */
export function PaperGrain() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] opacity-[0.025]"
      style={{
        backgroundImage: `url("${TILE}")`,
        backgroundSize: "120px 120px",
      }}
    />
  );
}
