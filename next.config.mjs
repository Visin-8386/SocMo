/**
 * GitHub Pages phục vụ site dự án tại https://<tài-khoản>.github.io/<repo>/ nên
 * cần basePath — workflow .github/workflows/deploy.yml truyền PAGES_BASE_PATH
 * (vd "/SocMo"). Build cục bộ / dev để trống để chạy ở gốc.
 */
const basePath = (process.env.PAGES_BASE_PATH ?? "").replace(/\/+$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Static export: chạy trên mọi hosting tĩnh, không cần server riêng.
  output: "export",
  basePath,
  // Client cần biết tiền tố cho tài nguyên trong public/ (ảnh, iframe, sw.js…).
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
