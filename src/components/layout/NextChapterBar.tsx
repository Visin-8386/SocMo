"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useJourney } from "@/components/layout/JourneyShell";
import { MascotSocMo } from "@/components/ui/MascotSocMo";
import { sound } from "@/lib/sound";

/**
 * Dải cuối trang: Sóc Mơ “chờ” ở cuối mỗi chặng và dẫn sang chặng tiếp theo,
 * nối liền hành trình giữa các trang. Ở chặng cuối, dẫn về bản đồ trang chủ.
 */
export function NextChapterBar({ currentIndex }: { currentIndex: number }) {
  const { blueprint } = useJourney();
  const next = blueprint.chapters[currentIndex + 1];
  const isLast = !next;

  return (
    <div className="border-t border-hairline bg-paper">
      <div className="mx-auto flex w-full max-w-wide flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-5 lg:px-8">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="squirrel-bob shrink-0 text-accent" aria-hidden="true">
            <MascotSocMo variant="run" size={44} title="" />
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">
              {isLast ? "Trang chủ" : "Chặng tiếp theo"}
            </p>
            <p className="mt-0.5 truncate font-display text-[19px] font-medium leading-tight text-ink">
              {isLast
                ? "Về bản đồ hành trình"
                : `${next.no} · ${next.label}`}
            </p>
          </div>
        </div>
        <Link
          href={isLast ? "/hanh-trinh#ban-do" : next.route}
          onClick={() => sound.paperRustle()}
          className="flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15px] font-medium text-paper transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-hover"
        >
          {isLast ? "Xem bản đồ 5 chặng" : "Đi tiếp"}
          <ArrowRight className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
