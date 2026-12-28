import type { Metadata } from "next";
import { Section02ExploreCareer } from "@/components/journey/Section02ExploreCareer";
import { NextChapterBar } from "@/components/layout/NextChapterBar";

export const metadata: Metadata = {
  title: "Mục 02 · Khám phá nghề đầu bếp — Viết nên ước mơ",
  description:
    "Một ngày trong bếp, bốn môi trường làm việc, cơ hội và thách thức, phim ảnh với thực tế cùng trạm kiểm duyệt cửa bếp.",
};

export default function Page() {
  return (
    <>
      <Section02ExploreCareer />
      <NextChapterBar currentIndex={1} />
    </>
  );
}
