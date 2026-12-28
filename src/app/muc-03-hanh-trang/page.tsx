import type { Metadata } from "next";
import { Section03SkillsBackpack } from "@/components/journey/Section03SkillsBackpack";
import { NextChapterBar } from "@/components/layout/NextChapterBar";

export const metadata: Metadata = {
  title: "Mục 03 · Trang bị hành trang — Viết nên ước mơ",
  description:
    "Balo đầu bếp ba ngăn với mười hai kỹ năng nền của nghề, tự đánh giá mức độ và chọn hai kỹ năng rèn trước.",
};

export default function Page() {
  return (
    <>
      <Section03SkillsBackpack />
      <NextChapterBar currentIndex={2} />
    </>
  );
}
