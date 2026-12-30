import type { RefObject } from "react";
import type { CareerBlueprint, JourneyState } from "@/types/career";
import {
  buildPosterLines,
  posterCompletion,
  posterDisplayName,
  posterReviewSources,
} from "./buildSummary";
import { PosterSeal } from "./PosterSeal";

interface PosterStoryProps {
  blueprint: CareerBlueprint;
  state: JourneyState;
  /** Ref tới node chụp ảnh 1080×1920 (clone phẳng được tạo từ node này khi xuất PNG). */
  captureRef?: RefObject<HTMLDivElement | null>;
}

/**
 * Poster dọc 9:16 để xuất PNG.
 * Kích thước chữ tính bằng đơn vị container (cqw) với container-type: size,
 * nên khi node được clone ở khổ 1080px, toàn bộ bố cục phóng theo đúng tỷ lệ.
 * Node chụp không mang PaperGrain, blend hay filter nào.
 */
export function PosterStory({ blueprint, state, captureRef }: PosterStoryProps) {
  const lines = buildPosterLines(blueprint, state);
  const displayName = posterDisplayName(state);
  const reviewSources = posterReviewSources(blueprint, state);
  const completion = posterCompletion(blueprint, state);

  return (
    <div
      ref={captureRef}
      data-poster-story="true"
      className="relative flex aspect-[9/16] w-full flex-col overflow-hidden bg-paper text-ink"
      style={{ containerType: "size" }}
    >
      {/* Viền chứng chỉ kép kèm đinh góc kim cương */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-[3.5cqw] border border-ink/70" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-[4.6cqw] border border-[#A66A1F]/60" />
      {[
        "left-[3.5cqw] top-[3.5cqw]",
        "right-[3.5cqw] top-[3.5cqw]",
        "left-[3.5cqw] bottom-[3.5cqw]",
        "right-[3.5cqw] bottom-[3.5cqw]",
      ].map((pos) => (
        <span
          key={pos}
          aria-hidden="true"
          className={`absolute ${pos} z-[2] h-[1.8cqw] w-[1.8cqw] -translate-x-1/2 -translate-y-1/2 rotate-45 border border-ink/70 bg-paper`}
        />
      ))}

      <div className="relative flex flex-1 flex-col px-[9cqw] pb-[8cqw] pt-[10cqw]">
        <header className="text-center">
          <p className="font-mono text-[2.9cqw] uppercase tracking-[0.28em] text-accent-deep">
            Hồ sơ ước mơ · Số {blueprint.edition}
          </p>
          <h3 className="mt-[4cqw] font-display text-[8.6cqw] font-medium leading-[1.12]">
            {blueprint.hero.titleLines.map((line, i) => (
              <span key={i} className="block">
                {i === blueprint.hero.titleAccentIndex ? (
                  <span className="italic text-accent">{line}</span>
                ) : (
                  line
                )}
              </span>
            ))}
          </h3>
          <p className="mt-[3.5cqw] text-[4cqw] leading-relaxed text-ink-muted">
            Học sinh <span className="font-medium text-ink">{displayName}</span>
          </p>
          <p className="mt-[3cqw]">
            <span
              className="inline-block rounded-full px-[4.5cqw] py-[1.4cqw] font-mono text-[2.6cqw] uppercase tracking-[0.2em]"
              style={
                completion.complete
                  ? { backgroundColor: "#8C4A12", color: "#FFF8EA" }
                  : { border: "1px solid rgba(51,36,26,0.35)", color: "#5C4A3A" }
              }
            >
              {completion.complete
                ? `Hoàn thành · ${completion.done}/${completion.total} chặng`
                : `Đang trên hành trình · ${completion.done}/${completion.total} chặng`}
            </span>
          </p>
          <span aria-hidden="true" className="mx-auto mt-[4cqw] block h-px w-[22cqw] bg-accent" />
        </header>

        <dl className="mt-[7cqw] flex-1 space-y-[4.6cqw]">
          {lines.map((line) => {
            const pending = line.value.startsWith("Chưa khám phá");
            return (
              <div key={line.no} className="text-center">
                <p className="font-mono text-[2.7cqw] uppercase tracking-[0.22em] text-accent-deep">
                  {line.no} · {line.label}
                </p>
                <p
                  className={`mx-auto mt-[1.2cqw] line-clamp-4 max-w-[86cqw] leading-[1.45] ${
                    line.value.length > 170
                      ? "text-[3.1cqw]"
                      : line.value.length > 110
                        ? "text-[3.4cqw]"
                        : "text-[3.9cqw]"
                  } ${
                    pending ? "italic text-ink-muted" : "font-medium text-ink"
                  }`}
                >
                  {line.value}
                </p>
              </div>
            );
          })}
        </dl>

        {reviewSources.length > 0 ? (
          <p className="mt-[4cqw] text-center text-[2.5cqw] leading-relaxed text-ink-muted">
            Thông tin lộ trình tham chiếu {reviewSources.join(" · ")} — cần người lớn duyệt.
          </p>
        ) : null}

        <footer className="mt-auto flex items-end justify-between gap-[4cqw] pt-[5cqw]">
          <p className="max-w-[58cqw] text-left text-[2.6cqw] leading-relaxed text-ink-muted">
            Tự tạo trong hành trình hướng nghiệp “Viết lên ước mơ”. Dữ liệu chỉ nằm trên thiết bị của học sinh.
          </p>
          <PosterSeal className="relative w-[25cqw] shrink-0 -rotate-3" />
        </footer>
      </div>
    </div>
  );
}
