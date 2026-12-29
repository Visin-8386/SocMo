"use client";

import Link from "next/link";
import { ArrowRight, Check, Gamepad2 } from "lucide-react";
import { useJourney } from "@/components/layout/JourneyShell";
import { HeroSection } from "@/components/journey/HeroSection";
import { MaskReveal } from "@/components/ui/MaskReveal";
import { MascotSocMo } from "@/components/ui/MascotSocMo";
import { cn } from "@/lib/utils";

/**
 * Bản đồ hành trình: Hero + 5 chặng (trang chủ cũ, chuyển sang /hanh-trinh khi
 * trang chủ "/" trở thành trải nghiệm cuộn điện ảnh chính thức).
 * Mỗi chặng là một trang riêng (/muc-01… đến /muc-05…);
 * tiến độ trên thẻ chặng đọc từ state dùng chung của JourneyShell.
 */
export default function JourneyMapPage() {
  const { blueprint, statuses } = useJourney();
  const nextChapter = statuses.find((s) => !s.done);
  const continueRoute = nextChapter?.route ?? blueprint.chapters[blueprint.chapters.length - 1]?.route ?? "/muc-05-hanh-dong";

  return (
    <>
      <HeroSection blueprint={blueprint} />

      <section id="ban-do" className="scroll-mt-20 bg-linen" aria-labelledby="ban-do-title">
        <div className="mx-auto w-full max-w-wide px-4 py-14 sm:px-5 lg:px-8 lg:py-20">
          <header className="max-w-[76ch]">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">
              Bản đồ hành trình
            </p>
            <h2
              id="ban-do-title"
              className="mt-4 font-display text-[clamp(1.9rem,5vw,3.2rem)] font-medium leading-[1.12] text-ink lg:leading-[1.08]"
            >
              <MaskReveal lines={["Năm chặng,", "một con đường"]} accentIndex={1} accentClassName="text-accent italic" inView />
            </h2>
            <p className="mt-4 max-w-[62ch] text-[15.5px] leading-[1.65] text-ink-muted sm:text-base">
              Mỗi chặng là một trang riêng, đi theo thứ tự hoặc nhảy tự do đều được —
              tiến độ tự lưu trên máy này. Bắt đầu từ chặng đầu tiên, hoặc chạm vào thẻ
              của chặng em muốn khám phá ngay.
            </p>
          </header>

          <div data-perch data-perch-side="left" data-perch-mode="peek" className="relative z-[5] mt-10 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {statuses.map((chapter) => (
              <Link
                key={chapter.id}
                href={chapter.route}
                className={cn(
                  "group flex min-h-[190px] flex-col rounded-3xl border bg-paper p-5 transition-all active:scale-[0.99]",
                  chapter.done
                    ? "border-herb/50"
                    : "border-hairline [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-display text-[26px] font-medium leading-none text-accent">
                    {chapter.no}
                  </span>
                  {chapter.done ? (
                    <span className="flex items-center gap-1 rounded-full bg-[#EAF0E4] px-2.5 py-1 text-[11px] font-medium text-herb">
                      <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                      Đã xong
                    </span>
                  ) : (
                    <span className="rounded-full border border-hairline px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                      Chưa làm
                    </span>
                  )}
                </span>
                <span className="mt-4 font-display text-[22px] font-medium leading-tight text-ink">
                  {chapter.label}
                </span>
                <span className="mt-2 flex-1 text-[13.5px] leading-relaxed text-ink-muted">
                  {chapter.description}
                </span>
                {chapter.id === "chapter-2" ? (
                  <span className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 text-[12px] font-medium text-accent-deep">
                    <Gamepad2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    Có mini-game · chơi để hoàn thành chặng
                  </span>
                ) : null}
                <span className="mt-4 flex items-center gap-1.5 text-sm font-medium text-accent-deep">
                  Vào chặng
                  <ArrowRight className="h-4 w-4 transition-transform group-active:translate-x-0.5" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span className="sr-only">
                  {`Chặng ${chapter.no}: ${chapter.label}${chapter.done ? ", đã hoàn thành" : ""}`}
                </span>
              </Link>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-3xl bg-espresso p-6 text-paper sm:p-8 lg:flex-row lg:items-center">
            <div className="flex items-center gap-4">
              <span className="shrink-0 text-accent-dark" aria-hidden="true">
                <MascotSocMo variant="chef" size={64} title="" />
              </span>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-dark">
                  {nextChapter ? "Chặng tiếp theo" : "Hoàn tất hành trình"}
                </p>
                <p className="mt-1.5 font-display text-[22px] font-medium leading-snug">
                  {nextChapter
                    ? `${nextChapter.no} · ${nextChapter.label}`
                    : "Em đã đi hết cả năm chặng!"}
                </p>
                <p className="mt-1 max-w-[52ch] text-sm leading-relaxed text-parchment">
                  {nextChapter
                    ? "Làm tiếp bất cứ lúc nào — dữ liệu của em tự lưu trên máy này."
                    : "Quay lại Mục 05 để mở Hồ sơ ước mơ, hoặc chơi lại trạm kiểm duyệt."}
                </p>
              </div>
            </div>
            <Link
              href={continueRoute}
              className="flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-full bg-paper px-7 text-base font-medium text-ink transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-linen"
            >
              {nextChapter ? "Đi tiếp hành trình" : "Về Mục 05"}
              <ArrowRight className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
