import type { Metadata } from "next";
import type { PropsWithChildren } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Bản đồ hành trình — Viết lên ước mơ",
  description:
    "Năm chặng khám phá nghề nghiệp: hiểu mình, khám phá nghề, hành trang, bản đồ tương lai và hành động. Tiến độ tự lưu trên máy này.",
  path: "/hanh-trinh",
});

export default function HanhTrinhLayout({ children }: PropsWithChildren) {
  return children;
}
