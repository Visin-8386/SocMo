import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono, Lora } from "next/font/google";
import type { PropsWithChildren } from "react";
import { OpeningCurtain } from "@/components/ui/OpeningCurtain";
import { Providers } from "@/components/Providers";
import { withBasePath } from "@/lib/base-path";
import "./globals.css";

/**
 * Script inline chặn sớm: nếu session đã xem màn mở đầu, gắn class `curtain-seen`
 * lên <html> trước khi màn che được vẽ để bỏ qua ở lần tải sau. Bọc try/catch
 * cho trường hợp sessionStorage bị khóa (Safari Private Mode, WebView).
 */
const CURTAIN_SCRIPT = `(function(){try{if(window.sessionStorage.getItem('viet-nen-uoc-mo:curtain-seen:v1')==='1'){document.documentElement.classList.add('curtain-seen');}else{window.sessionStorage.setItem('viet-nen-uoc-mo:curtain-seen:v1','1');}}catch(e){}})();`;

const lora = Lora({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-display",
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-sans",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-mono",
});

const SITE_TITLE = "Viết nên ước mơ — Hành trình trở thành đầu bếp";
const SITE_DESCRIPTION =
  "Hành trình hướng nghiệp tương tác 5 chặng cho học sinh lớp 9: hiểu mình, khám phá nghề đầu bếp, trang bị hành trang, vẽ bản đồ tương lai và bắt tay hành động.";

// Next.js không tự thêm basePath cho URL trong metadata (manifest, icon, ảnh OG)
// nên phải tự gắn — nếu không, khi deploy ở thư mục con (/SocMo) các URL này sẽ 404.
const OG_IMAGE = withBasePath("/og-cover.jpg");

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100"),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  manifest: withBasePath("/manifest.webmanifest"),
  appleWebApp: { capable: true, title: "Ước mơ đầu bếp", statusBarStyle: "default" },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    url: withBasePath("/"),
    siteName: "Viết nên ước mơ",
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
      { url: withBasePath("/avatar-soc.png"), sizes: "512x512", type: "image/png" },
      { url: withBasePath("/favicon.svg"), type: "image/svg+xml" },
    ],
    shortcut: withBasePath("/avatar-soc.png"),
    apple: withBasePath("/avatar-soc.png"),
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
      className={`${lora.variable} ${beVietnamPro.variable} ${jetBrainsMono.variable}`}
    >
      <body className="bg-paper font-sans text-ink antialiased">
        <script dangerouslySetInnerHTML={{ __html: CURTAIN_SCRIPT }} />
        <OpeningCurtain />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
