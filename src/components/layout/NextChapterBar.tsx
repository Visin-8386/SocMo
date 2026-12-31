"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useJourney } from "@/components/layout/JourneyShell";
import { MascotSocMo } from "@/components/ui/MascotSocMo";
import { sound } from "@/lib/sound";

/**
 * Dải cuối trang: Sóc Mơ “chờ” ở cuối mỗi chặng và dẫn sang đảo tiếp theo.
 * Ở chặng cuối, dẫn về bản đồ trang chủ.
 */
export function NextChapterBar({ currentIndex }: { currentIndex: number }) {
  const { blueprint } = useJourney();
  const next = blueprint.chapters[currentIndex + 1];
  const isLast = !next;

  return (
    <div className="border-t-2 border-[var(--t-line,#ffffff)] bg-gradient-to-b from-[var(--t-tint,#eaf8ff)] to-[var(--t-card,#f4fbff)]">
      <div className="mx-auto flex w-full max-w-wide flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-5 lg:px-8">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="squirrel-bob shrink-0 text-accent" aria-hidden="true">
            <MascotSocMo variant="run" size={44} title="" />
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-accent-deep">
              {isLast ? "Về đảo chính" : "Đảo tiếp theo"}
            </p>
            <p className="mt-0.5 truncate font-display text-[19px] font-medium leading-tight text-ink">
              {isLast
                ? "Về bản đồ hành trình"
                : `${next.no} · ${next.label}`}
            </p>
          </div>
        </div>
        <Link
          href={isLast ? "/#ban-do" : next.route}
          onClick={() => sound.paperRustle()}
          className="flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-full border-2 border-white bg-gradient-to-b from-[#ffc94f] to-[#f58a1f] px-7 text-[15px] font-semibold text-[#3a1c04] shadow-[0_4px_0_#c25d06] transition-transform active:translate-y-1 [@media(hover:hover)_and_(pointer:fine)]:hover:brightness-105"
        >
          {isLast ? "Xem bản đồ 5 chặng" : "Đi tiếp"}
          <ArrowRight className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
