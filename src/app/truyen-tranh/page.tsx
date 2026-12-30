import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ComicBook } from "@/components/comics/ComicBook";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Hộp mẫu biến mất — truyện tranh 3D · Viết lên ước mơ",
    description:
      "Đọc truyện tranh 3D “Hộp mẫu biến mất”: đêm 22 giờ tan ca, ba hộp mẫu lưu để trong tủ mát 2–8°C, sáng hôm sau chỉ còn hai. Lật từng trang sách trên bàn bếp, có bản chữ đầy đủ.",
    path: "/truyen-tranh",
  }),
  // Trang đọc riêng của truyện nhúng trong Mục 02 — không lập chỉ mục trùng nội dung.
  robots: { index: false, follow: true },
};

export default function TruyenTranhPage() {
  return (
    <main className="comic-standalone-page">
      <h1 className="sr-only">Hộp mẫu biến mất — truyện tranh 3D</h1>
      <ComicBook standalone keyboardScope="window" />
      <Link
        href="/muc-02-kham-pha#truyen-tranh"
        className="comic-standalone-back"
        aria-label="Về trang Khám phá nghề đầu bếp"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
        <span>Khám phá nghề</span>
      </Link>
    </main>
  );
}
