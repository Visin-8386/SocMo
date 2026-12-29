import type { Metadata } from "next";
import type { PropsWithChildren } from "react";

export const metadata: Metadata = {
  title: "Bản đồ hành trình — Việt Nên Ước Mơ",
  description:
    "Năm chặng khám phá nghề nghiệp: hiểu mình, khám phá nghề, hành trang, bản đồ tương lai và hành động. Tiến độ tự lưu trên máy này.",
};

export default function HanhTrinhLayout({ children }: PropsWithChildren) {
  return children;
}
