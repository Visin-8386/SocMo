"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, Clock3, Layers, MonitorSmartphone, Pause, Play } from "lucide-react";
import type { CareerBlueprint } from "@/types/career";
import { EditorialImageSlot } from "@/components/ui/EditorialImageSlot";
import { MaskReveal } from "@/components/ui/MaskReveal";
import { sound } from "@/lib/sound";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface HeroSectionProps {
  blueprint: CareerBlueprint;
}

export function HeroSection({ blueprint }: HeroSectionProps) {
  const marqueeRef = useRef<HTMLDivElement | null>(null);
  const [marqueeVisible, setMarqueeVisible] = useState(true);
  const [marqueeHovered, setMarqueeHovered] = useState(false);
  const [marqueePausedByUser, setMarqueePausedByUser] = useState(false);

  useEffect(() => {
    const node = marqueeRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) setMarqueeVisible(entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const marqueeAnimating = marqueeVisible && !marqueeHovered && !marqueePausedByUser;

  const startRoute = blueprint.chapters[0]?.route ?? "/muc-01-hieu-minh";

  return (
    <section id="hero" data-perch data-perch-side="right" className="relative overflow-hidden bg-paper" aria-label="Trang mở đầu hành trình">
      <div className="mx-auto w-full max-w-wide px-4 pb-0 pt-8 sm:px-5 lg:flex lg:min-h-[min(100svh,720px)] lg:flex-col lg:justify-center lg:px-8 lg:py-10">
        <div className="grid items-center gap-10 md:grid-cols-12 md:gap-10 lg:gap-12">
          {/* Khối chữ — 7 cột (hiện ảnh vòm ngay từ màn 768px để không trống nửa phải) */}
          <div className="md:col-span-7">
            <p className="flex items-center gap-3 font-mono text-[12px] uppercase tracking-[0.12em] text-accent">
              <span aria-hidden="true" className="h-px w-10 bg-accent" />
              {blueprint.hero.kicker}
            </p>

            <h1 className="mt-5 font-display text-[clamp(2.55rem,7vw,4.6rem)] font-medium leading-[1.12] text-ink lg:leading-[1.08]">
              <MaskReveal
                lines={blueprint.hero.titleLines}
                accentIndex={blueprint.hero.titleAccentIndex}
              />
            </h1>

            <p className="mt-6 max-w-[62ch] text-[15.5px] leading-[1.65] text-ink-muted sm:text-base lg:text-[17px]">
              {blueprint.hero.lead}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href={startRoute}
                onClick={() => sound.paperRustle()}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-accent px-7 text-base font-medium text-paper transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-hover"
              >
                Bắt đầu hành trình
                <ArrowRight className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </Link>
              <Link
                href="/hanh-trinh#ban-do"
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-ink bg-transparent px-7 text-base font-medium text-ink transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-linen"
              >
                <ArrowDown className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                Xem bản đồ 5 chặng
              </Link>
            </div>

            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[12px] uppercase tracking-[0.12em] text-ink-muted">
              <li className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" /> 5 chặng
              </li>
              <li className="flex items-center gap-1.5">
                <Clock3 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" /> 30–45 phút
              </li>
              <li className="flex items-center gap-1.5">
                <MonitorSmartphone className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                Điện thoại · Máy bảng · Máy chiếu lớp
              </li>
            </ul>
          </div>

          {/* Khung ảnh vòm — 5 cột. Giới hạn bề rộng để chiều cao ảnh vừa viewport laptop thấp (~600–650px). */}
          <div className="relative mx-auto w-full max-w-[440px] md:col-span-5 md:max-w-[400px]">
            <EditorialImageSlot
              art="kitchen"
              alt={blueprint.hero.imageCaption}
              caption={blueprint.hero.imageCaption}
              credit={blueprint.hero.imageCredit}
              ratioClassName="aspect-[4/5]"
              roundedClassName="rounded-t-full rounded-b-3xl"
              tone="paper"
            />
            <p className="mt-3 font-mono text-[12px] uppercase tracking-[0.12em] text-ink-muted">
              Sóc Dẻ 3D đi cùng bạn suốt hành trình. Nắm kéo để đặt sóc chỗ khác, Shift + kéo để xoay, chạm để chơi.
            </p>
          </div>
        </div>
      </div>

      {/* Dải marquee đáy hero */}
      <div
        ref={marqueeRef}
        className="relative mt-10 border-y border-hairline bg-linen/70 py-3 lg:mt-14"
        onMouseEnter={() => setMarqueeHovered(true)}
        onMouseLeave={() => setMarqueeHovered(false)}
      >
        <button
          type="button"
          aria-pressed={marqueePausedByUser}
          aria-label={marqueePausedByUser ? "Chạy lại dải chữ chuyển động" : "Tạm dừng dải chữ chuyển động"}
          onClick={() => setMarqueePausedByUser((v) => !v)}
          className="absolute right-3 top-1/2 z-[5] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-control bg-linen text-ink transition-transform active:scale-[0.95]"
        >
          {marqueePausedByUser ? (
            <Play className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Pause className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          )}
        </button>
        <div className="overflow-hidden pr-14" aria-hidden="true">
          <div
            className={cn("animate-marquee flex w-max whitespace-nowrap", !marqueeAnimating && "[animation-play-state:paused]")}
            style={{ willChange: marqueeAnimating ? "transform" : "auto" }}
          >
            {[0, 1].map((copy) => (
              <span key={copy} className="flex items-center">
                {blueprint.chapters.map((chapter) => (
                  <span
                    key={`${copy}-${chapter.id}`}
                    className="flex items-center font-mono text-[12px] uppercase tracking-[0.12em] text-ink-muted"
                  >
                    <span className="px-4 text-accent">{chapter.no}</span>
                    <span className="pr-4">{chapter.label}</span>
                    <span className="text-accent">·</span>
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
