import Link from "next/link";
import { ArrowUpRight, BookOpenText } from "lucide-react";
import type { CareerBlueprint } from "@/types/career";
import { Island, type IslandTheme } from "@/components/journey/sky/Island";

interface FooterProps {
  blueprint: CareerBlueprint;
  islandTheme?: IslandTheme;
}

/**
 * Footer "bầu trời về nhà": giữ nguyên các đường dẫn chặng và khe mở rộng
 * cho Chủ đề nghề 02, 03 (Multi-Career Engine), nhưng chuyển sang tông đảo nổi.
 */
export function Footer({ blueprint, islandTheme = "quan-an" }: FooterProps) {
  return (
    <footer className="relative z-[2] overflow-hidden border-t-[3px] border-white/80 bg-gradient-to-b from-[#c9ecff] via-[#e4f6ff] to-[#f4fbff] text-ink">
      <div className="mx-auto w-full max-w-wide px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-12 sm:px-5 lg:px-8 lg:pt-16">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent-deep">
              Khép lại hành trình hôm nay
            </p>
            <h2 className="mt-3 font-display text-[clamp(2rem,6vw,3.75rem)] font-medium leading-[1.08] text-[#164a74]">
              Ước mơ không đến từ
              <span className="block italic text-accent">một cú nhảy vọt.</span>
            </h2>
            <p className="mt-4 max-w-[62ch] text-[15px] leading-[1.65] text-ink-muted lg:text-base">
              Nó đến từ những bước nhỏ được lặp lại mỗi tuần: một món ăn tử tế, một
              cuốn sổ ghi chép, một cuộc trò chuyện thẳng thắn với người lớn mình tin tưởng.
            </p>
          </div>
          <div className="w-[min(210px,42vw)] shrink-0" aria-hidden="true">
            <Island theme={islandTheme} />
          </div>
        </div>

        <nav aria-label="Các chặng hành trình" className="mt-10 grid gap-2 rounded-3xl border-2 border-white bg-white/75 p-3 shadow-[0_10px_24px_-14px_rgba(20,92,142,0.3)] backdrop-blur sm:grid-cols-2 lg:grid-cols-5">
          {blueprint.chapters.map((chapter) => (
            <Link
              key={chapter.id}
              href={chapter.route}
              className="group flex min-h-11 items-center justify-between gap-2 rounded-2xl px-3 text-left transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-linen"
            >
              <span>
                <span className="block font-mono text-[11px] tracking-[0.12em] text-accent-deep">{chapter.no}</span>
                <span className="mt-0.5 block text-sm font-medium text-ink">{chapter.label}</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-faint transition-transform group-active:scale-95" strokeWidth={1.5} aria-hidden="true" />
            </Link>
          ))}
        </nav>

        <div className="mt-6 grid gap-4 md:grid-cols-2" aria-label="Các chủ đề nghề tiếp theo">
          {[
            { no: "02", label: "Chủ đề nghề tiếp theo", note: "Đang được biên soạn dựa trên cùng khung hành trình 5 chặng." },
            { no: "03", label: "Chủ đề nghề tiếp theo nữa", note: "Khung hành trình 5 chặng đã sẵn sàng để mở thêm chủ đề nghề mới." },
          ].map((item) => (
            <div
              key={item.no}
              className="flex items-center gap-4 rounded-2xl border border-hairline bg-white/80 px-5 py-4"
            >
              <BookOpenText className="h-6 w-6 shrink-0 text-accent" strokeWidth={1.5} aria-hidden="true" />
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  Số {item.no} · {item.label}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{item.note}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-6">
          <p className="font-display text-lg italic text-[#164a74]">
            Viết nên ước mơ <span className="not-italic text-accent">— Hành trình trở thành {blueprint.careerName.toLowerCase()}.</span>
          </p>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
            Dành cho học sinh lớp 9 · Không lưu dữ liệu lên máy chủ
          </p>
        </div>
      </div>
    </footer>
  );
}
