import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

// Bắt buộc với output: "export" — xuất sitemap.xml tĩnh lúc build.
export const dynamic = "force-static";

/** Sơ đồ site tĩnh — trang demo /demo-cuon cố ý không có trong sitemap vì đang noindex. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths: Array<{ path: string; priority: number }> = [
    { path: "/", priority: 1 },
    { path: "/hanh-trinh", priority: 0.9 },
    { path: "/muc-01-hieu-minh", priority: 0.8 },
    { path: "/muc-02-kham-pha", priority: 0.8 },
    { path: "/muc-03-ban-do-tuong-lai", priority: 0.8 },
    { path: "/muc-04-hanh-trang", priority: 0.8 },
    { path: "/muc-05-hanh-dong", priority: 0.8 },
    { path: "/ho-so-uoc-mo", priority: 0.7 },
    { path: "/ve-noi-dung", priority: 0.4 },
  ];
  return paths.map(({ path, priority }) => ({
    url: absoluteUrl(path),
    changeFrequency: "monthly",
    priority,
  }));
}
