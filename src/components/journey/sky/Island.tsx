"use client";

import { withBasePath } from "@/lib/base-path";

export type IslandLandmark =
  | "none"
  | "castle"
  | "fine-dining"
  | "bakery"
  | "school"
  | "food-truck"
  | "heart"
  | "pass"
  | "signpost"
  | "backpack"
  | "trophy";

export type IslandTheme =
  | "quan-an"
  | "anh-dao"
  | "mua-dong"
  | "bien"
  | "sa-mac"
  | "phep-thuat"
  | "mua-thu"
  | "khung-long"
  | "keo-ngot";

/** Ánh xạ vai trò trong giao diện → hòn đảo 3D low-poly tương ứng. */
const LANDMARK_TO_THEME: Record<IslandLandmark, IslandTheme> = {
  none: "quan-an",
  castle: "quan-an",
  "fine-dining": "quan-an",
  bakery: "keo-ngot",
  school: "mua-thu",
  "food-truck": "bien",
  heart: "anh-dao",
  pass: "quan-an",
  signpost: "sa-mac",
  backpack: "mua-thu",
  trophy: "keo-ngot",
};

interface IslandProps {
  landmark?: IslandLandmark;
  /** Chỉ định trực tiếp tên đảo (ưu tiên hơn landmark). */
  theme?: IslandTheme;
  /** Giữ tương thích API cũ (ảnh 3D đã sẵn cây/cỏ/thác nước). */
  decorate?: boolean;
  waterfall?: boolean;
  className?: string;
  label?: string;
}

/**
 * Hòn đảo bay 3D low-poly từ bộ "Quần Đảo Bay 3D" (render nền trong suốt),
 * dùng chung cho Hero, 3 thẻ tính năng, 5 đảo chặng, banner chặng, Footer và 404.
 */
export function Island({
  landmark = "none",
  theme,
  className = "",
  label,
}: IslandProps) {
  const id = theme ?? LANDMARK_TO_THEME[landmark];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={withBasePath(`/islands/${id}.webp`)}
      className={`sky-island-svg ${className}`}
      alt={label ?? ""}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      loading="lazy"
      decoding="async"
    />
  );
}
