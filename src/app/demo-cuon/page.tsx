import type { Metadata } from "next";
import { ScrollCinema } from "@/components/demo/ScrollCinema";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Demo · Một chuyến đi qua căn bếp — Viết nên ước mơ",
    description:
      "Demo hiệu ứng cuộn điện ảnh: cuộn chuột để đi qua một nhà bếp thật, từ quầy ra món tới tủ dán giấy ghi hạn. Có bản đọc tĩnh cho mọi thiết bị.",
    path: "/demo-cuon",
  }),
  robots: { index: false, follow: true },
};

export default function DemoCuonPage() {
  // Trang demo hiệu ứng: xuất tĩnh kèm noindex (xem KE-HOACH-DEMO-CUON.md §10);
  // bản quyền clip nguồn chưa chốt nên không lập chỉ mục, không dùng ngoài demo.
  return <ScrollCinema />;
}
