import type { Metadata } from "next";
import { ScrollCinema } from "@/components/demo/ScrollCinema";
import { pageMetadata } from "@/lib/seo";

/**
 * Trang chủ chính thức: mở đầu bằng trải nghiệm cuộn điện ảnh qua căn bếp.
 * SSR vẫn xuất bản đọc tĩnh đầy đủ (article) làm fallback cho no-JS / reduced-motion;
 * bản đồ hành trình 5 chặng (đảo 3D) nằm ở /hanh-trinh.
 */
export const metadata: Metadata = pageMetadata({
  title: "Viết nên ước mơ — Một chuyến đi qua căn bếp",
  description:
    "Cuộn chuột để lướt xuyên một nhà bếp thật — từ quầy bar, dãy bếp nóng tới cảnh tĩnh dần giấy ghi chú. Hành trình hướng nghiệp đầu bếp cho học sinh lớp 9. Có bản đọc tĩnh cho mọi thiết bị.",
  path: "/",
});

export default function HomePage() {
  return <ScrollCinema home />;
}
