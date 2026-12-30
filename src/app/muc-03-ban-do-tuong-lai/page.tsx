import type { Metadata } from "next";
import { Section03FutureMap } from "@/components/journey/Section03FutureMap";
import { NextChapterBar } from "@/components/layout/NextChapterBar";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Mục 03 · Vẽ bản đồ tương lai — Viết lên ước mơ",
  description:
    "Ba lộ trình sau THCS, năm bậc thang sự nghiệp từ lớp 9 đến bếp trưởng và bí kíp nói chuyện với bố mẹ.",
  path: "/muc-03-ban-do-tuong-lai",
});

export default function Page() {
  return (
    <>
      <Section03FutureMap />
      <NextChapterBar currentIndex={2} />
    </>
  );
}
