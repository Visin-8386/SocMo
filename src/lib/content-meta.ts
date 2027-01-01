/** Ngày kiểm chứng nguồn gần nhất của toàn bộ nội dung pháp lý/an toàn thực phẩm. */
export const CONTENT_VERIFIED_AT = "2026-12-31";

/** Email tiếp nhận góp ý/đính chính. Để trống khi chưa có email chính thức của đơn vị vận hành. */
export const CONTACT_EMAIL = "";

/** Định dạng YYYY-MM-DD → DD/MM/YYYY để hiển thị. */
export function formatVerifiedDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  if (!year || !month || !day) return iso;
  return `${day}/${month}/${year}`;
}
