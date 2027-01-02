"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from "motion/react";
import { BookOpen, ChevronDown, Volume2, VolumeX } from "lucide-react";
import type { CareerBlueprint } from "@/types/career";
import type { ChapterStatus } from "@/lib/scoring";
import { MascotSocMo } from "@/components/ui/MascotSocMo";
import { cn } from "@/lib/utils";
import { withBasePath } from "@/lib/base-path";
import { islandThemeClass } from "@/components/journey/sky/island-themes";

interface HeaderProps {
  blueprint: CareerBlueprint;
  statuses: ChapterStatus[];
  completedCount: number;
  soundOn: boolean;
  onToggleSound: () => void;
  onOpenNotebook: () => void;
}

/**
 * Header sticky 56px (mobile) / 64px (desktop):
 * - Từ 640px: thanh tiến độ 5 chặng bấm từng mục, Sóc Mơ nét mực trượt theo tiến độ.
 * - Dưới 640px: toàn bộ thanh tiến độ gộp thành MỘT nút mở danh sách chặng
 *   (5 nút 44px + 2 nút chức năng không thể nhét vừa màn hình 320px).
 * Đường signature line ở đáy header vẽ theo tiến trình cuộn trang.
 */
export function Header({
  blueprint,
  statuses,
  completedCount,
  soundOn,
  onToggleSound,
  onOpenNotebook,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ left: number; top: number; width: number } | null>(null);
  const mobileMenuRef = useRef<HTMLUListElement | null>(null);
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  const pathname = usePathname();
  const normalizedPath = pathname && pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  const nextChapter = statuses.find((c) => !c.done) ?? statuses[statuses.length - 1];

  // Sóc Mơ "đi theo" người học: vị trí trên thanh tiến độ đi theo nhịp cuộn trong
  // trang hiện tại và nối liên tục giữa các trang.
  // - Ở trang chặng i (0–4): sóc ở nodo chặng i (% = i*25) và đi tới nodo tiếp theo
  //   khi cuộn xuống cuối trang ((i + scrollFraction) * 25).
  // - Ở trang chủ: sóc đứng ở chặng chưa làm đầu tiên, nhích nhẹ theo nhịp cuộn.
  const currentChapterIndex = blueprint.chapters.findIndex((c) => c.route === normalizedPath);
  // Trên trang một chặng, pill mobile hiển thị đúng chặng đang đứng thay vì chặng chưa làm đầu tiên.
  const pillChapter = currentChapterIndex >= 0 ? statuses[currentChapterIndex] ?? nextChapter : nextChapter;
  const firstIncompleteIndex = Math.max(
    0,
    statuses.findIndex((s) => !s.done) === -1 ? blueprint.chapters.length - 1 : statuses.findIndex((s) => !s.done),
  );
  const travelStart = currentChapterIndex >= 0 ? currentChapterIndex * 25 : firstIncompleteIndex * 25;
  const travelEnd = currentChapterIndex >= 0 ? travelStart + 25 : travelStart + 6;
  const travelMV = useTransform(scrollYProgress, [0, 1], [travelStart, travelEnd]);
  const travelSpring = useSpring(travelMV, { stiffness: 90, damping: 18, mass: 0.6 });
  const squirrelLeft = useTransform(travelSpring, (v) => `calc(${v}% - 14px)`);
  const travelBarWidth = useTransform(travelSpring, (v) => `${v}%`);

  // Đóng menu mobile bằng Escape ở bất kỳ vị trí focus nào, và đóng khi sang màn hình ≥640px.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    const mq = window.matchMedia("(min-width: 640px)");
    const onChange = () => setMobileMenuOpen(false);
    document.addEventListener("keydown", onKeyDown);
    mq.addEventListener("change", onChange);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      mq.removeEventListener("change", onChange);
    };
  }, [mobileMenuOpen]);

  const onMenuKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLAnchorElement>('a[role="menuitem"]'));
    if (items.length === 0) return;
    const cur = items.indexOf(document.activeElement as HTMLAnchorElement);
    const next =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? items.length - 1
          : (cur + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    e.preventDefault();
    items[next]?.focus();
  };

  return (
    <header
      className={cn(
        "sky-header sticky top-0 z-50 border-b border-hairline bg-paper/95 supports-[backdrop-filter]:bg-paper/88 supports-[backdrop-filter]:backdrop-blur-md",
        islandThemeClass(normalizedPath),
      )}
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="mx-auto flex h-14 w-full max-w-wide items-center gap-2 px-2 sm:gap-3 sm:px-5 lg:h-16 lg:px-8">
        {/* Trái */}
        <Link
          href="/"
          className="flex min-h-11 shrink-0 items-center gap-2 px-1 text-left sm:px-0"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withBasePath("/avatar-soc-sm.png")}
            alt=""
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 rounded-full border border-hairline bg-paper object-cover"
          />
          <span className="sky-header-word hidden font-mono text-[12px] font-medium tracking-[0.12em] text-accent min-[400px]:inline">
            SỐ {blueprint.edition}
          </span>
          <span className="sky-header-word hidden max-w-[16ch] truncate font-display text-[15px] font-medium italic text-ink md:block">
            {blueprint.careerName}
          </span>
          <span className="sr-only">— về trang chủ</span>
        </Link>

        {/* Giữa — từ 640px: 5 nút chặng */}
        <nav
          aria-label="Tiến trình 5 chặng"
          className="relative mx-2 hidden min-w-0 flex-1 items-center justify-center min-[640px]:flex sm:mx-4"
        >
          <div className="relative w-full max-w-[520px]">
            <svg
              aria-hidden="true"
              className="absolute left-0 right-0 top-3 h-2 w-full -translate-y-1/2 text-ink-faint"
              preserveAspectRatio="none"
              viewBox="0 0 340 8"
            >
              <line x1="0" y1="4" x2="340" y2="4" stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 5" />
            </svg>
            <div className="relative flex items-center justify-between">
              {statuses.map((chapter) => (
                <Link
                  key={chapter.id}
                  href={chapter.route}
                  aria-current={normalizedPath === chapter.route ? "page" : undefined}
                  className={cn(
                    "relative z-[2] flex h-11 min-w-11 flex-col items-center justify-center rounded-full px-1",
                    chapter.done ? "text-herb" : "text-ink-muted",
                    pathname === chapter.route && "font-semibold",
                  )}
                >
                  <span
                    className={cn(
                      "sky-header-node flex h-6 w-6 items-center justify-center rounded-full border bg-paper font-mono text-[12px] tracking-[0.08em] transition-colors",
                      chapter.done ? "border-herb bg-[#EAF0E4] text-herb sky-header-node-done" : "border-hairline",
                    )}
                  >
                    {chapter.done ? "✓" : chapter.no}
                  </span>
                  <span className="mt-0.5 hidden max-w-[104px] text-center font-mono text-[12px] uppercase leading-[1.1] tracking-[0.02em] text-ink-muted lg:block">
                    {chapter.label}
                  </span>
                  <span className="sr-only">
                    {`Đi tới chặng ${chapter.label}${chapter.done ? ", đã hoàn thành" : ""}`}
                  </span>
                </Link>
              ))}
            </div>
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 z-[3] text-accent"
              style={{ left: squirrelLeft }}
            >
              <span className="squirrel-bob block">
                <MascotSocMo variant="run" size={28} title="" />
              </span>
            </motion.span>
          </div>
        </nav>

        {/* Giữa — dưới 640px: một nút duy nhất mở danh sách chặng */}
        <div className="relative mx-1 min-w-0 flex-1 min-[640px]:hidden">
          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-haspopup="menu"
            ref={menuTriggerRef}
            onClick={() => {
              if (mobileMenuOpen) {
                setMobileMenuOpen(false);
                return;
              }
              const r = menuTriggerRef.current?.getBoundingClientRect();
              if (r) {
                const width = Math.min(280, window.innerWidth - 16);
                const left = Math.max(8, Math.min(window.innerWidth - 8 - width, r.left + r.width / 2 - width / 2));
                setMenuPos({ left, top: r.bottom + 8, width });
              }
              setMobileMenuOpen(true);
            }}
            className="flex min-h-11 w-full items-center gap-2 rounded-full border border-hairline bg-paper px-3 transition-transform active:scale-[0.98]"
          >
            <span className="text-accent" aria-hidden="true">
              <MascotSocMo variant="run" size={24} title="" />
            </span>
            <span className="min-w-0 flex-1 text-left">
              <span className="hidden truncate whitespace-nowrap text-[12px] font-medium leading-[1.2] text-ink min-[360px]:block">
                {pillChapter ? `${pillChapter.no} · ${pillChapter.label}` : "5 chặng"}
              </span>
              <span className="relative mt-1 block h-1.5 overflow-hidden rounded-full border border-hairline bg-linen" aria-hidden="true">
                <motion.span
                  className="absolute inset-y-0 left-0 bg-accent"
                  style={{ width: travelBarWidth }}
                />
              </span>
            </span>
            <span className="shrink-0 font-mono text-[12px] text-ink-muted">
              {completedCount}/5
            </span>
            <ChevronDown
              className={cn("h-4 w-4 shrink-0 text-ink-muted transition-transform", mobileMenuOpen && "rotate-180")}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span className="sr-only">
              {`Mở danh sách 5 chặng, đã hoàn thành ${completedCount}/${blueprint.chapters.length}`}
            </span>
          </button>

          <AnimatePresence>
            {mobileMenuOpen ? (
              <motion.ul
                ref={mobileMenuRef}
                role="menu"
                aria-label="Danh sách 5 chặng"
                onKeyDown={onMenuKeyDown}
                style={menuPos ? { left: menuPos.left, top: menuPos.top, width: menuPos.width } : undefined}
                className="fixed z-50 overflow-hidden rounded-2xl border border-hairline bg-paper shadow-[0_24px_50px_-20px_rgba(28,25,23,0.5)]"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {statuses.map((chapter) => (
                  <li key={chapter.id} role="none">
                    <Link
                      href={chapter.route}
                      role="menuitem"
                      aria-current={normalizedPath === chapter.route ? "page" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left transition-colors active:bg-linen [@media(hover:hover)_and_(pointer:fine)]:hover:bg-linen"
                    >
                      <span
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[12px]",
                          chapter.done
                            ? "border-herb bg-[#EAF0E4] text-herb"
                            : "border-hairline text-ink-muted",
                        )}
                        aria-hidden="true"
                      >
                        {chapter.done ? "✓" : chapter.no}
                      </span>
                      <span className="text-sm font-medium text-ink">{chapter.label}</span>
                      {chapter.done ? (
                        <span className="ml-auto text-[12px] text-herb">Xong</span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </motion.ul>
            ) : null}
          </AnimatePresence>
        </div>

        {/* Phải */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundOn}
            aria-label={soundOn ? "Tắt âm thanh nền" : "Bật âm thanh nền"}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-control bg-paper text-ink transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent"
          >
            {soundOn ? (
              <Volume2 className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <VolumeX className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenNotebook}
            aria-label={`Sổ tay ${completedCount}/${blueprint.chapters.length} — mở sổ tay hành trình`}
            className="sky-header-notebook flex min-h-11 items-center gap-2 rounded-full border border-ink bg-ink px-3 text-paper transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-hover sm:px-4"
          >
            <BookOpen className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            <span className="font-mono text-[12px] tracking-[0.12em]">
              <span className="hidden min-[420px]:inline">SỔ TAY </span>
              <span>{completedCount}/{blueprint.chapters.length}</span>
            </span>
          </button>
        </div>
      </div>

      {/* Signature scroll line đáy header */}
      <motion.div
        aria-hidden="true"
        className="absolute bottom-0 left-0 h-[2px] w-full origin-left bg-accent"
        style={{ scaleX }}
      />
    </header>
  );
}
