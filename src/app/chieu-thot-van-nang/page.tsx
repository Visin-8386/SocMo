import type { Metadata } from "next";
import { ThotLeafThrough } from "@/components/comics/ThotLeafThrough";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Chiếc thớt vạn năng — truyện tranh lật trang 3D",
    description:
      "Đọc truyện tranh lật trang 3D “Chiếc thớt vạn năng” của chú Tám và phụ bếp Bống: bài học vui về nhiễm chéo trong bếp, dựng bằng LeafThrough.",
    path: "/chieu-thot-van-nang",
  }),
  // Trình đọc nhúng cùng chủ đề, không lập chỉ mục riêng (nhất quán với /truyen-tranh).
  robots: { index: false, follow: true },
};

export default function ChieuThotVanNangPage() {
  return <ThotLeafThrough />;
}
