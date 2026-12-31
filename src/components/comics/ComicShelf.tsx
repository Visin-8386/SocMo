"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { Check, Sparkles } from "lucide-react";
import { withBasePath } from "@/lib/base-path";
import { FlipbookComic } from "./FlipbookComic";
import { ThotComicPanel } from "./ThotComicPanel";

type StoryId = "hop-mau" | "thot";

interface Story {
  id: StoryId;
  title: string;
  blurb: string;
  meta: string;
  engine: string;
  cover: string;
  coverAlt: string;
}

const STORIES: Story[] = [
  {
    id: "hop-mau",
    title: "Hộp mẫu biến mất",
    blurb: "Ba hộp mẫu lưu qua đêm, sáng lại còn hai. Ai đã lấy mẫu thứ ba?",
    meta: "16 trang · 2–3 phút",
    engine: "Sách 3D",
    cover: withBasePath("/comic/art/panel-1-900.webp"),
    coverAlt: "Sóc Dẻ trong bếp đêm cùng ba hộp mẫu canh, rau, thịt kho",
  },
  {
    id: "thot",
    title: "Chiếc thớt vạn năng",
    blurb: "Chú Tám dùng một chiếc thớt cho mọi thứ, cho tới khi Bống lên tiếng…",
    meta: "19 trang · 3–4 phút",
    engine: "LeafThrough 3D",
    cover: withBasePath("/thot/pages/01.webp"),
    coverAlt: "Chú Tám giơ cao chiếc thớt cũ, Bống lo lắng nhìn theo",
  },
];

/** Kệ chọn truyện trong mục 2.2: hai cuốn cùng chủ đề bếp, hai trải nghiệm lật trang 3D. */
export function ComicShelf() {
  const [selected, setSelected] = useState<StoryId>("hop-mau");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (index + (e.key === "ArrowRight" ? 1 : STORIES.length - 1)) % STORIES.length;
    setSelected(STORIES[next].id);
    tabRefs.current[next]?.focus();
  };

  const active = STORIES.find((s) => s.id === selected) ?? STORIES[0];

  return (
    <>
      <header className="mb-7 max-w-[68ch]">
        <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-accent-deep">
          2.2 / Truyện tranh lật trang
        </p>
        <h2 className="mt-3 font-display text-[clamp(1.75rem,4.2vw,2.7rem)] font-medium leading-[1.12] text-ink">
          Hai câu chuyện <span className="italic text-accent">trong bếp</span>
        </h2>
        <p className="mt-3 text-[15.5px] leading-[1.65] text-ink-muted sm:text-base">
          Chọn một cuốn rồi lật từng trang giấy: một đêm lưu mẫu bỗng thiếu hộp, và một chiếc
          thớt “vạn năng” gây ra chuyện gì trong bếp chú Tám?
        </p>
      </header>

      <div
        role="tablist"
        aria-label="Chọn truyện tranh"
        className="mb-6 grid gap-3 sm:grid-cols-2"
      >
        {STORIES.map((story, i) => {
          const isActive = story.id === selected;
          return (
            <button
              key={story.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`comic-tab-${story.id}`}
              aria-selected={isActive}
              aria-controls="comic-panel"
              tabIndex={isActive ? 0 : -1}
              onClick={() => setSelected(story.id)}
              onKeyDown={(e) => onTabKeyDown(e, i)}
              className={[
                "group flex items-center gap-4 rounded-[22px] border p-3 text-left transition-all duration-200 sm:p-4",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                isActive
                  ? "border-accent bg-paper shadow-[0_22px_48px_-30px_rgba(169,68,5,0.55)] ring-1 ring-accent/35"
                  : "border-hairline bg-paper/65 hover:-translate-y-0.5 hover:border-control hover:bg-paper",
              ].join(" ")}
            >
              <div className="relative w-20 shrink-0 overflow-hidden rounded-[14px] border border-hairline bg-linen sm:w-24">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={story.cover}
                  alt={story.coverAlt}
                  className="aspect-[4/5] w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
                {isActive ? (
                  <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-accent text-white shadow-sm">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                  </span>
                ) : null}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={
                      isActive
                        ? "inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-white"
                        : "inline-flex items-center gap-1 rounded-full bg-linen px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted"
                    }
                  >
                    {isActive ? <Sparkles className="h-3 w-3" aria-hidden="true" /> : null}
                    {isActive ? "Đang đọc" : "Chọn để đọc"}
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-[clamp(1.15rem,2vw,1.45rem)] leading-tight text-ink">
                  {story.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-ink-muted">
                  {story.blurb}
                </p>
                <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.08em] text-accent-deep">
                  {story.meta} · {story.engine}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div
        id="comic-panel"
        role="tabpanel"
        aria-labelledby={`comic-tab-${active.id}`}
        key={active.id}
        className="comic-shelf-panel"
      >
        {active.id === "hop-mau" ? <FlipbookComic /> : <ThotComicPanel />}
      </div>
    </>
  );
}
