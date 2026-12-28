import type { Metadata } from "next";
import { Section04FutureMap } from "@/components/journey/Section04FutureMap";
import { NextChapterBar } from "@/components/layout/NextChapterBar";

export const metadata: Metadata = {
  title: "Mục 04 · Vẽ bản đồ tương lai — Viết nên ước mơ",
  description:
    "Ba lộ trình sau THCS, năm bậc thang sự nghiệp từ lớp 9 đến bếp trưởng và bí kíp nói chuyện với bố mẹ.",
};

export default function Page() {
  return (
    <>
      <Section04FutureMap />
      <NextChapterBar currentIndex={3} />
    </>
  );
}
