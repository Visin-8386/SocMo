import type { Metadata } from "next";
import { Section05ActionPlan } from "@/components/journey/Section05ActionPlan";
import { NextChapterBar } from "@/components/layout/NextChapterBar";

export const metadata: Metadata = {
  title: "Mục 05 · Bắt đầu hành động — Viết nên ước mơ",
  description:
    "Thử thách bảy ngày tập sự an toàn, khung lập kế hoạch cá nhân và xuất Hồ sơ ước mơ A4 / ảnh 9:16.",
};

export default function Page() {
  return (
    <>
      <Section05ActionPlan />
      <NextChapterBar currentIndex={4} />
    </>
  );
}
