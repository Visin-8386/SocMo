"use client";

import { forwardRef, useMemo } from "react";
import { LeafThrough, type LeafThroughHandle, type PageDescriptor } from "leafthrough/react";
import { THOT_PAGES } from "@/data/comic/chieu-thot-van-nang";

export interface ThotMagazineProps {
  onPageChange?: (page: number) => void;
  /** "global" cho trang đọc riêng; mặc định chỉ nhận phím khi khung được focus. */
  keyboard?: "global" | boolean;
}

/** Tạp chí 3D LeafThrough cho "Chiếc thớt vạn năng" (tách riêng để dynamic import khi cần). */
export const ThotMagazine = forwardRef<LeafThroughHandle, ThotMagazineProps>(function ThotMagazine(
  { onPageChange, keyboard = true },
  ref
) {
  const pages = useMemo<PageDescriptor[]>(() => THOT_PAGES, []);
  return (
    <LeafThrough
      ref={ref}
      pages={pages}
      layout="auto"
      pageAspect={1.2}
      loop
      label="Chiếc thớt vạn năng — truyện tranh lật trang 3D"
      interaction={{ keyboard }}
      paper={{ backColor: "#fffaf0", grainStrength: 0.06, roughness: 0.62 }}
      lighting={{
        ambient: { sky: "#fffdf7", ground: "#d9c4a5", intensity: 1.75 },
        sun: { color: "#fff4de", intensity: 1.25, position: [1.2, 1.8, 2.4] },
        shadows: true,
        floorShadow: 0.18,
      }}
      style={{ width: "100%", height: "100%" }}
      onPageChange={(detail) => onPageChange?.(detail.page)}
    />
  );
});
