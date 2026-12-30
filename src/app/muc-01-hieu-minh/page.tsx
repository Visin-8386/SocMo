import type { Metadata } from "next";
import { Section01SelfDiscovery } from "@/components/journey/Section01SelfDiscovery";
import { NextChapterBar } from "@/components/layout/NextChapterBar";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Mục 01 · Hiểu mình — Viết lên ước mơ",
  description:
    "Trắc nghiệm khám phá tố chất đầu bếp, biểu đồ Radar 5 tố chất và lưới điểm mạnh hiện có cho học sinh lớp 9.",
  path: "/muc-01-hieu-minh",
});

export default function Page() {
  return (
    <>
      <Section01SelfDiscovery />
      <NextChapterBar currentIndex={0} />
    </>
  );
}
