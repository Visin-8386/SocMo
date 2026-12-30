import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

// Bắt buộc với output: "export" — xuất robots.txt tĩnh lúc build.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/demo-cuon"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
