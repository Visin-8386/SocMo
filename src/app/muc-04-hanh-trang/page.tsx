import type { Metadata } from "next";
import { Section04SkillsBackpack } from "@/components/journey/Section04SkillsBackpack";
import { NextChapterBar } from "@/components/layout/NextChapterBar";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Mục 04 · Trang bị hành trang — Viết lên ước mơ",
  description:
    "Balo đầu bếp 3 ngăn với 12 kỹ năng nền của nghề, tự đánh giá mức độ và chọn 2 kỹ năng rèn trước.",
  path: "/muc-04-hanh-trang",
});

export default function Page() {
  return (
    <>
      <Section04SkillsBackpack />
      <NextChapterBar currentIndex={3} />
    </>
  );
}
