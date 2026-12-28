import type { Metadata } from "next";
import { ScrollCinema } from "@/components/demo/ScrollCinema";

export const metadata: Metadata = {
  title: "Demo · Một chuyến đi qua căn bếp — Việt Nên Ước Mơ",
  description:
    "Demo hiệu ứng cuộn điện ảnh: cuộn chuột để lướt xuyên một nhà bếp thật — từ quầy bar, dãy bếp nóng tới cánh tủ dán giấy ghi chú. Có bản đọc tĩnh cho mọi thiết bị.",
  robots: { index: false, follow: true },
};

export default function DemoCuonPage() {
  // Trang demo hiệu ứng: xuất tĩnh kèm noindex (xem KE-HOACH-DEMO-CUON.md §10);
  // bản quyền clip nguồn chưa chốt nên không lập chỉ mục, không dùng ngoài demo.
  return <ScrollCinema />;
}
