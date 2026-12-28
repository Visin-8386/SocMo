/**
 * Tiền tố đường dẫn khi site được triển khai dưới một thư mục con — GitHub Pages
 * phục vụ site dự án tại https://<tài-khoản>.github.io/<repo>/ nên cần "/<repo>".
 * Giá trị lấy từ next.config.mjs (env NEXT_PUBLIC_BASE_PATH, inline lúc build);
 * build ở gốc tên miền / dev cục bộ thì là "".
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * Thêm tiền tố basePath cho đường dẫn nội bộ bắt đầu bằng "/".
 * Dùng cho các URL không đi qua next/link (ảnh, iframe, file trong public/…).
 */
export function withBasePath(path: string): string {
  if (!BASE_PATH || !path.startsWith("/")) return path;
  return `${BASE_PATH}${path}`;
}
