import type { Metadata } from "next";
import { withBasePath } from "@/lib/base-path";

/** Tên hiển thị thống nhất của website trên mọi trang và thẻ chia sẻ. */
export const SITE_NAME = "Viết lên ước mơ";

/** Origin gốc của site (không kèm basePath) — CI truyền NEXT_PUBLIC_SITE_URL khi deploy. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100").replace(/\/+$/, "");

/** URL tuyệt đối cho một đường dẫn nội bộ, đã gắn basePath khi deploy ở thư mục con. */
export function absoluteUrl(path = "/"): string {
  const withSlash = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${withBasePath(withSlash)}`;
}

interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
}

/**
 * Metadata đầy đủ cho từng trang: canonical + Open Graph/Twitter riêng.
 * Không gọi ở root layout vì Next sẽ kế thừa nguyên object OG của trang chủ
 * cho các trang con (tiêu đề/mô tả/URL chia sẻ bị sai).
 */
export function pageMetadata({ title, description, path }: PageMetadataInput): Metadata {
  const url = absoluteUrl(path);
  const image = absoluteUrl("/og-cover-v2.jpg");
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      url,
      siteName: SITE_NAME,
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
