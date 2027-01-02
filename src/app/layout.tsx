import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Viaoda_Libre, Xanh_Mono } from "next/font/google";
import type { PropsWithChildren } from "react";
import { OpeningCurtain } from "@/components/ui/OpeningCurtain";
import { Providers } from "@/components/Providers";
import { withBasePath } from "@/lib/base-path";
import { SITE_URL } from "@/lib/seo";
import "./globals.css";

/**
 * Script inline chặn sớm: nếu session đã xem màn mở đầu, gắn class `curtain-seen`
 * lên <html> trước khi màn che được vẽ để bỏ qua ở lần tải sau. Bọc try/catch
 * cho trường hợp sessionStorage bị khóa (Safari Private Mode, WebView).
 */
const CURTAIN_SCRIPT = `(function(){try{if(window.sessionStorage.getItem('viet-len-uoc-mo:curtain-seen:v1')==='1'){document.documentElement.classList.add('curtain-seen');}else{window.sessionStorage.setItem('viet-len-uoc-mo:curtain-seen:v1','1');}}catch(e){}})();`;

// Bộ ba phông thuần Việt (đều do nhà thiết kế Việt Nam tạo, có đủ dấu tiếng Việt):
// - Viaoda Libre (Gydient, ViệtAnh Nguyễn) — tiêu đề serif
// - Be Vietnam Pro (Lâm Bảo, Tony Le, ViệtAnh Nguyễn) — nội dung
// - Xanh Mono (Yellow Type, Lâm Bảo, Duy Dao) — nhãn nhỏ / số liệu
const viaodaLibre = Viaoda_Libre({
  subsets: ["vietnamese", "latin"],
  weight: "400",
  display: "swap",
  // Tên riêng để @theme trong globals.css không tự tham chiếu (tránh cyclic custom property).
  variable: "--font-display-font",
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-sans-font",
});

const xanhMono = Xanh_Mono({
  subsets: ["vietnamese", "latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-mono-font",
});

const SITE_TITLE = "Viết lên ước mơ — Hành trình trở thành đầu bếp";
const SITE_DESCRIPTION =
  "Hành trình hướng nghiệp tương tác 5 chặng cho học sinh lớp 9: hiểu mình, khám phá nghề đầu bếp, trang bị hành trang, vẽ bản đồ tương lai và bắt tay hành động.";

// Next.js không tự thêm basePath cho URL trong metadata (manifest, icon, ảnh OG)
// nên phải tự gắn — nếu không, khi deploy ở thư mục con (/SocMo) các URL này sẽ 404.
const OG_IMAGE = withBasePath("/og-cover-v2.jpg");

const WEBSITE_JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Viết lên ước mơ",
  url: `${SITE_URL}${withBasePath("/")}`,
  inLanguage: "vi",
  description: SITE_DESCRIPTION,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  manifest: withBasePath("/manifest.webmanifest"),
  appleWebApp: { capable: true, title: "Viết lên ước mơ", statusBarStyle: "default" },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    url: withBasePath("/"),
    siteName: "Viết lên ước mơ",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      { url: OG_IMAGE, width: 1200, height: 630, alt: SITE_TITLE },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE],
  },
  icons: {
    icon: [
      { url: `${withBasePath("/icon-192.png")}?v=2`, sizes: "192x192", type: "image/png" },
      { url: `${withBasePath("/icon-512.png")}?v=2`, sizes: "512x512", type: "image/png" },
      { url: `${withBasePath("/favicon.svg")}?v=2`, type: "image/svg+xml" },
    ],
    shortcut: `${withBasePath("/favicon.ico")}?v=2`,
    apple: [{ url: `${withBasePath("/apple-touch-icon.png")}?v=2`, sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FAF7F2",
};

export default function RootLayout({ children }: PropsWithChildren) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${viaodaLibre.variable} ${beVietnamPro.variable} ${xanhMono.variable}`}
    >
      <body className="bg-paper font-sans text-ink antialiased">
        <script dangerouslySetInnerHTML={{ __html: CURTAIN_SCRIPT }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: WEBSITE_JSON_LD }} />
        <OpeningCurtain />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
