import type { Metadata } from "next";
import { SkyLanding } from "@/components/journey/sky/SkyLanding";

/**
 * Trang chủ chính thức: thế giới đảo nổi "Chef Journey" với Sóc Mơ 3D,
 * 3 thẻ khám phá và bản đồ 5 hòn đảo tương ứng 5 chặng.
 * Bản phim cuộn điện ảnh qua căn bếp vẫn được giữ tại /demo-cuon.
 */
export const metadata: Metadata = {
  title: "Viết nên ước mơ — Hành trình trở thành đầu bếp",
  description:
    "Khám phá nghề đầu bếp cùng Sóc Mơ trên 5 hòn đảo nổi: hiểu mình, khám phá nghề, vẽ bản đồ tương lai, trang bị hành trang và bắt đầu hành động.",
};

export default function HomePage() {
  return <SkyLanding />;
}
