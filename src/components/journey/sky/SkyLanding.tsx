"use client";

import { useJourney } from "@/components/layout/JourneyShell";
import { SkyHero } from "./SkyHero";
import { SkyChapterMap } from "./SkyChapterMap";
import "@/components/journey/sky/sky.css";

/** Trang mở đầu chung cho "/" và "/hanh-trinh": Hero đảo nổi + bản đồ 5 đảo. */
export function SkyLanding() {
  const { blueprint, statuses, completedCount } = useJourney();
  const nextChapter = statuses.find((s) => !s.done);
  const startRoute =
    nextChapter?.route ?? blueprint.chapters[0]?.route ?? "/muc-01-hieu-minh";

  return (
    <>
      <SkyHero startRoute={startRoute} completedCount={completedCount} />
      <SkyChapterMap blueprint={blueprint} statuses={statuses} />
    </>
  );
}
