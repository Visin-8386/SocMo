import type { RefObject } from "react";
import type { CareerBlueprint, JourneyState } from "@/types/career";
import {
  buildPosterLines,
  posterCompletion,
  posterDisplayName,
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
          <p className="font-mono text-[2.6cqw] uppercase tracking-[0.28em] text-accent-deep">
            Viết lên ước mơ · Số {blueprint.edition}
          </p>
          <h2 className="mt-[2.5cqw] font-display text-[7.4cqw] font-medium uppercase leading-[1.05] tracking-[0.03em]">
            Hồ sơ ước mơ
          </h2>
          <span aria-hidden="true" className="mx-auto mt-[3cqw] block h-px w-[22cqw] bg-accent" />
          <p className="mt-[3cqw] text-[3.4cqw] leading-relaxed text-ink-muted">
            Trao cho học sinh{" "}
            <span className="block font-display text-[5.6cqw] font-medium leading-tight text-ink">
              {displayName}
            </span>
          </p>
          <p className="mt-[2.2cqw] text-[2.8cqw] leading-relaxed text-ink-muted">
            Hành trình khám phá nghề {blueprint.careerName.toLowerCase()}
          </p>
          <p className="mt-[2.4cqw]">
            <span
              className="inline-block rounded-full px-[4.5cqw] py-[1.2cqw] font-mono text-[2.3cqw] uppercase tracking-[0.18em]"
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
        </header>

        <dl className="mt-[4.5cqw] flex min-h-0 flex-1 flex-col justify-center space-y-[2.6cqw]">
          {lines.map((line) => {
            const pending = line.value.startsWith("Chưa khám phá");
            return (
              <div key={line.no} className="text-center">
                <p className="font-mono text-[2.3cqw] uppercase tracking-[0.2em] text-accent-deep">
                  {line.no} · {line.label}
                </p>
                <p
                  className={`mx-auto mt-[0.8cqw] line-clamp-2 max-w-[86cqw] leading-[1.4] ${
                    line.value.length > 95
                      ? "text-[2.7cqw]"
                      : line.value.length > 60
                        ? "text-[3.0cqw]"
                        : "text-[3.4cqw]"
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

        <footer className="mt-auto flex shrink-0 items-end justify-between gap-[4cqw] pt-[4cqw]">
          <p className="font-mono text-[2.2cqw] uppercase tracking-[0.16em] text-ink-muted">
            Viết lên ước mơ
          </p>
          <PosterSeal className="relative w-[20cqw] shrink-0 -rotate-3" />
        </footer>
      </div>
    </div>
  );
}
