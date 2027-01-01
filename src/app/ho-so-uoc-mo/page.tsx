import type { Metadata } from "next";
import { DreamPosterPage } from "@/components/journey/DreamPosterPage";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Hồ sơ ước mơ · Đảo phù thủy — Viết lên ước mơ",
  description: "Chứng chỉ ghi tên em và 5 chặng đã đi. In A4 hoặc tải ảnh 9:16, 16:9.",
  path: "/ho-so-uoc-mo",
});

export default function Page() {
  return <DreamPosterPage />;
}
