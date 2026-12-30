import type { RefObject } from "react";
import type { CareerBlueprint, JourneyState } from "@/types/career";
import {
  buildPosterLines,
  posterCompletion,
  posterDisplayName,
  posterReviewSources,
} from "./buildSummary";
import { PosterSeal } from "./PosterSeal";

interface PosterWideProps {
  blueprint: CareerBlueprint;
  state: JourneyState;
  /** Ref tới node chụp ảnh 1920×1080 (clone phẳng được tạo từ node này khi xuất PNG). */
  captureRef?: RefObject<HTMLDivElement | null>;
}

const GOLD = "#A66A1F";
const FRAME_INK = "#33241A";

/**
 * Poster ngang 16:9 để xuất PNG 1920×1080 (trình chiếu/chia sẻ màn hình rộng),
 * cùng ngôn ngữ chứng chỉ với bản A4: khung kép đinh góc, cột trái là danh hiệu
 * và người nhận, cột phải là bảng 5 chặng, con dấu ở góc dưới-phải.
 * Chiều dọc 16:9 rất chật nên thang chữ/khoảng cách được thu gọn riêng:
 * nhãn chặng nằm ngang hàng với số chặng, cột phải chừa lề phải cho con dấu.
 * Kích thước chữ tính bằng đơn vị container (cqw) như bản 9:16.
 */
export function PosterWide({ blueprint, state, captureRef }: PosterWideProps) {
  const lines = buildPosterLines(blueprint, state);
  const displayName = posterDisplayName(state);
  const reviewSources = posterReviewSources(blueprint, state);
  const completion = posterCompletion(blueprint, state);
  const now = new Date();
  const dateLine = `Ngày ${now.getDate()} tháng ${now.getMonth() + 1} năm ${now.getFullYear()}`;

  return (
    <div
      ref={captureRef}
      data-poster-wide="true"
      className="relative flex aspect-[16/9] w-full flex-col overflow-hidden bg-[#FBF6EC] text-ink"
      style={{ containerType: "size" }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(60% 90% at 0% 0%, rgba(166,106,31,0.10), transparent 55%), radial-gradient(60% 90% at 100% 100%, rgba(166,106,31,0.10), transparent 55%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[2cqw] border-[0.28cqw]"
        style={{ borderColor: FRAME_INK }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[3cqw] border-[0.14cqw]"
        style={{ borderColor: `${GOLD}B3` }}
      />
      {[
        "left-[2cqw] top-[2cqw]",
        "right-[2cqw] top-[2cqw]",
        "left-[2cqw] bottom-[2cqw]",
        "right-[2cqw] bottom-[2cqw]",
      ].map((pos) => (
        <span
          key={pos}
          aria-hidden="true"
          className={`absolute ${pos} z-[2] h-[1.1cqw] w-[1.1cqw] -translate-x-1/2 -translate-y-1/2 rotate-45 border bg-[#FBF6EC]`}
          style={{ borderColor: FRAME_INK, borderWidth: "0.14cqw" }}
        />
      ))}

      <div className="relative flex flex-1 px-[5cqw] py-[2.6cqw]">
        {/* Cột trái: danh hiệu + người nhận + chữ ký */}
        <div className="flex w-[31%] shrink-0 flex-col">
          <p
            className="font-mono text-[1.35cqw] uppercase tracking-[0.1em] text-accent-deep"
            style={{ whiteSpace: "nowrap" }}
          >
            Viết lên ước mơ · Số {blueprint.edition}
          </p>
          <h3 className="mt-[1.6cqw] whitespace-nowrap font-display text-[3.4cqw] font-medium uppercase leading-[1.05] tracking-[0.03em]">
            Hồ sơ ước mơ
          </h3>
          <p className="mt-[1cqw] line-clamp-2 font-display text-[1.8cqw] italic leading-[1.3] text-accent-deep">
            {blueprint.hero.titleLines.join(" ")}
          </p>
          <div aria-hidden="true" className="mt-[1.8cqw] flex w-[62%] items-center gap-[0.8cqw]">
            <span className="h-px flex-1" style={{ backgroundColor: GOLD }} />
            <span className="block h-[0.8cqw] w-[0.8cqw] rotate-45" style={{ backgroundColor: GOLD }} />
            <span className="h-px flex-1" style={{ backgroundColor: GOLD }} />
          </div>

          <p className="mt-[2.4cqw] text-[1.8cqw] italic leading-relaxed text-ink-muted">Trao cho học sinh</p>
          <p className="mt-[0.7cqw] line-clamp-2 font-display text-[2.5cqw] font-medium leading-[1.15]">
            {displayName}
          </p>
          <p className="mt-[1cqw] line-clamp-2 text-[1.75cqw] leading-[1.45] text-ink-muted">
            Đã ghi lại hành trình khám phá nghề {blueprint.careerName.toLowerCase()} qua{" "}
            {blueprint.chapters.length} chặng
          </p>
          <p className="mt-[1.6cqw]">
            <span
              className="inline-block whitespace-nowrap rounded-full px-[2.6cqw] py-[1cqw] font-mono text-[1.6cqw] uppercase tracking-[0.14em]"
              style={
                completion.complete
                  ? { backgroundColor: "#8C4A12", color: "#FFF8EA" }
                  : { border: `0.14cqw solid ${FRAME_INK}59`, color: "#5C4A3A" }
              }
            >
              {completion.complete
                ? `Hoàn thành · ${completion.done}/${completion.total} chặng`
                : `Đang dở · ${completion.done}/${completion.total} chặng`}
            </span>
          </p>

          <div className="mt-auto w-[92%]">
            <p className="font-display text-[2.1cqw] italic leading-none text-ink/80">{displayName}</p>
            <div className="mt-[1.1cqw] flex items-end gap-[2cqw]">
              <span
                aria-hidden="true"
                className="mb-[0.9cqw] flex-1 border-b border-dotted"
                style={{ borderColor: `${FRAME_INK}80` }}
              />
              <span className="font-mono text-[1.5cqw] uppercase tracking-[0.14em] text-ink-muted">
                Chữ ký của em
              </span>
            </div>
            <p
              className="mt-[0.8cqw] whitespace-nowrap font-mono text-[1.35cqw] uppercase tracking-[0.1em] text-ink-muted"
            >
              {dateLine}
            </p>
          </div>
        </div>

        <div aria-hidden="true" className="mx-[2.4cqw] w-px shrink-0 bg-hairline" />

        {/* Cột phải: bảng 5 chặng + ghi chú nguồn (chừa lề phải cho con dấu) */}
        <div className="flex min-w-0 flex-1 flex-col pr-[11cqw]">
          <p className="font-mono text-[1.7cqw] uppercase tracking-[0.22em] text-accent-deep">
            Hành trình {blueprint.chapters.length} chặng
          </p>
          <dl className="mt-[1cqw] flex-1 divide-y divide-hairline border-y border-hairline">
            {lines.map((line) => {
              const pending = line.value.startsWith("Chưa khám phá");
              return (
                <div
                  key={line.no}
                  className="grid grid-cols-[24%_minmax(0,1fr)] items-start gap-[4%] py-[0.95cqw]"
                >
                  <dt className="flex flex-wrap items-baseline gap-x-[1cqw]">
                    <span
                      className="font-display text-[2cqw] font-medium leading-none"
                      style={{ color: pending ? "#7A5C3E" : "#8C4A12" }}
                    >
                      {line.no}
                    </span>
                    <span className="font-mono text-[1.35cqw] uppercase leading-[1.4] tracking-[0.13em] text-accent-deep">
                      {line.label}
                    </span>
                  </dt>
                  <dd
                    className={`line-clamp-3 leading-[1.4] ${
                      line.value.length > 170
                        ? "text-[1.35cqw]"
                        : line.value.length > 110
                          ? "text-[1.45cqw]"
                          : "text-[1.55cqw]"
                    } ${
                      pending ? "italic text-ink-muted" : "font-medium text-ink"
                    }`}
                  >
                    {line.value}
                  </dd>
                </div>
              );
            })}
          </dl>

          {reviewSources.length > 0 ? (
            <p className="mt-[1.6cqw] text-[1.6cqw] italic leading-relaxed text-ink-muted">
              Thông tin lộ trình tham chiếu: {reviewSources.join(" · ")} — cần giáo viên/phụ huynh duyệt trước
              khi dùng chính thức.
            </p>
          ) : null}
          <p className="mt-auto line-clamp-2 max-w-[92%] pt-[1.2cqw] text-[1.55cqw] leading-[1.5] text-ink-muted">
            Hồ sơ này do chính học sinh tạo trong hành trình “Viết lên ước mơ”. Dữ liệu chỉ được lưu trên thiết
            bị của học sinh và không gửi đi nơi khác.
          </p>
        </div>
      </div>

      <PosterSeal className="absolute bottom-[1cqw] right-[1.4cqw] z-[3] w-[10.5cqw] -rotate-6" />
    </div>
  );
}
