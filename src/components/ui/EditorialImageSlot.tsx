"use client";

import { useState } from "react";
import { UtensilsCrossed } from "lucide-react";
import { EditorialArt } from "./EditorialArt";
import { cn } from "@/lib/utils";

interface EditorialImageSlotProps {
  /** URL ảnh thật sau này (vd: "/images/hero-chef.webp"). Trống = hiển thị minh họa SVG theo `art`. */
  src?: string;
  /** Khóa cảnh minh họa editorial khi chưa có ảnh thật: fine-dining | bakery | school | eatery | kitchen */
  art?: string;
  alt: string;
  caption?: string;
  credit?: string;
  /** Lớp tỷ lệ giữ chỗ chống CLS, vd "aspect-[4/5]" */
  ratioClassName?: string;
  roundedClassName?: string;
  tone?: "paper" | "linen" | "espresso";
  className?: string;
}

const toneClasses: Record<NonNullable<EditorialImageSlotProps["tone"]>, string> = {
  paper: "border-hairline bg-[linear-gradient(160deg,#F7F1E6_0%,#EFE6D6_55%,#E7DAC3_100%)] text-ink-muted",
  linen: "border-hairline bg-[linear-gradient(160deg,#F1E9DA_0%,#E6DCC6_100%)] text-ink-muted",
  espresso: "border-hairline-dark bg-espresso-soft text-parchment",
};

/**
 * Khung ảnh editorial giữ tỷ lệ cố định (chống nhảy layout).
 * Khi chưa có ảnh thật (hoặc ảnh lỗi tải), hiển thị khung giấy ấm với
 * biểu tượng bếp nét mảnh + chú thích — không bao giờ vỡ giao diện.
 */
export function EditorialImageSlot({
  src,
  art,
  alt,
  caption,
  credit,
  ratioClassName = "aspect-[4/3]",
  roundedClassName = "rounded-2xl",
  tone = "paper",
  className,
}: EditorialImageSlotProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <figure className={cn("w-full", className)}>
      <div
        className={cn(
          "relative w-full overflow-hidden border",
          ratioClassName,
          roundedClassName,
          toneClasses[tone],
        )}
      >
        {showImage ? (
          // Ảnh thật nội bộ về sau dùng next/image; hiện tại là thẻ img thường có sẵn tỷ lệ khung.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
            onError={() => setFailed(true)}
          />
        ) : art ? (
          <>
            <EditorialArt scene={art} />
            <span className="sr-only" role="img" aria-label={alt} />
          </>
        ) : (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center"
            role="img"
            aria-label={alt}
          >
            <UtensilsCrossed aria-hidden="true" className="h-10 w-10 opacity-50" strokeWidth={1.5} />
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] opacity-70">
              Khung ảnh biên tập
            </span>
            <span className="max-w-[34ch] font-display text-[15px] italic leading-snug opacity-80">
              {alt}
            </span>
          </div>
        )}
      </div>
      {caption ? (
        <figcaption className="mt-3 max-w-[62ch]">
          <span className="block text-[13px] leading-relaxed text-ink-muted">{caption}</span>
          {credit ? (
            <span className="mt-1 block font-mono text-[11px] uppercase tracking-[0.12em] text-ink-faint">
              {credit}
            </span>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
