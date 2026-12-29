"use client";

import { Island3D } from "./Island3D";
import type { IslandTheme } from "./Island";

interface IslandChapterBannerProps {
  no: string;
  kicker: string;
  title: string;
  lead: string;
  theme?: IslandTheme;
  islandName?: string;
  titleId?: string;
}

/** Dải mở đầu mỗi chặng: "đáp xuống một hòn đảo 3D mới" trên nền trời riêng. */
export function IslandChapterBanner({
  no,
  kicker,
  title,
  lead,
  theme,
  islandName,
  titleId,
}: IslandChapterBannerProps) {
  return (
    <div className="island-banner">
      <div className="island-banner-cloud island-banner-cloud-1" aria-hidden="true" />
      <div className="island-banner-cloud island-banner-cloud-2" aria-hidden="true" />
      <div className="mx-auto flex w-full max-w-wide flex-col items-center gap-4 px-4 py-8 sm:px-5 md:flex-row md:justify-between md:gap-8 md:py-10 lg:px-8">
        <div className="relative z-[2] min-w-0 flex-1 text-center md:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
            <span className="island-banner-no">{no}</span>
            <span className="island-banner-kicker">{kicker}</span>
            {islandName ? <span className="island-banner-name">🏝 {islandName}</span> : null}
          </div>
          <h1 id={titleId} className="island-banner-title">{title}</h1>
          <p className="island-banner-lead">{lead}</p>
        </div>
        <div className="island-banner-art" aria-hidden="true">
          <Island3D
            theme={theme ?? "quan-an"}
            label={`Hòn đảo 3D đại diện cho chặng ${no}: ${title}`}
          />
        </div>
      </div>
    </div>
  );
}
