/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Static export: chạy trên mọi hosting tĩnh, không cần server riêng.
  output: "export",
};

export default nextConfig;
