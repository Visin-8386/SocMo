import type { CareerBlueprint, JourneyState } from "@/types/career";
import {
  buildPosterLines,
  posterCompletion,
  posterDisplayName,
  posterReviewSources,
} from "./buildSummary";
import { PosterSeal } from "./PosterSeal";

interface PosterA4Props {
  blueprint: CareerBlueprint;
  state: JourneyState;
}

const GOLD = "#A66A1F";
const GOLD_DARK = "#8C4A12";
const FRAME_INK = "#33241A";

/**
 * Hồ sơ A4 in đúng 1 trang, trình bày như một chứng chỉ/hồ sơ trang trọng:
 * khung kép có góc trang trí, phân cấp tiêu đề ở giữa, dòng trao cho học sinh,
 * dải trạng thái hoàn thành, bảng dòng theo chặng, con dấu Sóc Dẻ,
 * đường ký tên và ngày lập hồ sơ. Vùng này có id="print-root" —
 * @media print chỉ in phần tử này.
 */
export function PosterA4({ blueprint, state }: PosterA4Props) {
  const lines = buildPosterLines(blueprint, state);
  const displayName = posterDisplayName(state);
  const reviewSources = posterReviewSources(blueprint, state);
  const completion = posterCompletion(blueprint, state);
  const now = new Date();
  const dateLine = `Ngày ${now.getDate()} tháng ${now.getMonth() + 1} năm ${now.getFullYear()}`;

  return (
    <div
      id="print-root"
      className="dream-poster-a4 relative flex aspect-[210/297] w-full flex-col overflow-hidden bg-[#FBF6EC] text-ink shadow-[0_30px_80px_-40px_rgba(28,25,23,0.55)]"
      style={{ containerType: "size" }}
    >
      {/* Sắc giấy ấm ở các góc */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(60rem 60rem at 0% 0%, rgba(166,106,31,0.10), transparent 55%), radial-gradient(60rem 60rem at 100% 100%, rgba(166,106,31,0.10), transparent 55%)",
        }}
      />
      {/* Khung chứng chỉ kép */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[3.2%] border-2"
        style={{ borderColor: FRAME_INK }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[4.4%] border"
        style={{ borderColor: `${GOLD}B3` }}
      />
      {/* Đinh góc kim cương trên khung ngoài */}
      {[
        "left-[3.2%] top-[3.2%]",
        "right-[3.2%] top-[3.2%]",
        "left-[3.2%] bottom-[3.2%]",
        "right-[3.2%] bottom-[3.2%]",
      ].map((pos) => (
        <span
          key={pos}
          aria-hidden="true"
          className={`absolute ${pos} z-[2] h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border bg-[#FBF6EC]`}
          style={{ borderColor: FRAME_INK }}
        />
      ))}

      <div className="relative flex flex-1 flex-col px-[9.5%] pb-[7.5%] pt-[8.5%]">
        <header className="text-center">
          <p className="font-mono text-[1.8cqw] uppercase tracking-[0.3em] text-accent-deep">
            ★ Viết lên ước mơ · Chủ đề số {blueprint.edition} ★
          </p>
          <h3 className="mt-[3.5%] font-display text-[8cqw] font-medium uppercase leading-[1.05] tracking-[0.04em]">
            Hồ sơ ước mơ
          </h3>
          <p className="mt-[1.5%] font-display text-[3.4cqw] italic leading-snug text-accent-deep">
            {blueprint.hero.titleLines.join(" ")}
          </p>

          {/* Đường kẻ trang trí có kim cương ở giữa */}
          <div aria-hidden="true" className="mx-auto mt-[4%] flex w-[44%] max-w-[240px] items-center gap-2">
            <span className="h-px flex-1" style={{ backgroundColor: GOLD }} />
            <span
              className="block h-[7px] w-[7px] rotate-45 border"
              style={{ borderColor: GOLD, backgroundColor: GOLD }}
            />
            <span className="h-px flex-1" style={{ backgroundColor: GOLD }} />
          </div>

          <p className="mt-[3.5%] text-[2.2cqw] italic leading-relaxed text-ink-muted">
            Trao cho học sinh
          </p>
          <p className="mx-auto mt-[1%] line-clamp-2 max-w-[92%] font-display text-[5.2cqw] font-medium leading-[1.12]">
            {displayName}
          </p>
          <p className="mt-[1.5%] text-[2.3cqw] leading-relaxed text-ink-muted">
            Đã ghi lại hành trình khám phá nghề {blueprint.careerName.toLowerCase()} qua{" "}
            {blueprint.chapters.length} chặng
          </p>

          <p
            className="mx-auto mt-[3%] inline-block rounded-full px-[4cqw] py-[1.2cqw] font-mono text-[1.8cqw] uppercase tracking-[0.18em]"
            style={
              completion.complete
                ? { backgroundColor: GOLD_DARK, color: "#FFF8EA" }
                : { border: `1px solid ${FRAME_INK}59`, color: "#5C4A3A" }
            }
          >
            {completion.complete
              ? `Hoàn thành hành trình · ${completion.done}/${completion.total} chặng`
              : `Đang trên hành trình · ${completion.done}/${completion.total} chặng`}
          </p>
        </header>

        <dl className="mt-[5.5%] flex-1 divide-y divide-hairline border-y border-hairline">
          {lines.map((line) => {
            const pending = line.value.startsWith("Chưa khám phá");
            return (
              <div key={line.no} className="grid grid-cols-[27%_minmax(0,1fr)] items-start gap-[5%] py-[2.9%]">
                <dt>
                  <span
                    className="block font-display text-[3.6cqw] font-medium leading-none"
                    style={{ color: pending ? "#7A5C3E" : GOLD_DARK }}
                  >
                    {line.no}
                  </span>
                  <span className="mt-1.5 block font-mono text-[1.7cqw] uppercase leading-[1.5] tracking-[0.14em] text-accent-deep">
                    {line.label}
                  </span>
                </dt>
                <dd
                  className={`line-clamp-4 text-[2.4cqw] leading-[1.6] ${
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
          <p className="mt-[3%] text-center text-[1.8cqw] italic leading-relaxed text-ink-muted">
            Thông tin lộ trình tham chiếu: {reviewSources.join(" · ")} — cần giáo viên/phụ huynh duyệt trước
            khi dùng chính thức.
          </p>
        ) : null}

        <footer className="relative mt-[4%] flex items-end justify-between gap-[6%]">
          <p className="max-w-[40ch] text-[1.8cqw] leading-relaxed text-ink-muted">
            Hồ sơ này do chính học sinh tạo trong hành trình “Viết lên ước mơ”. Dữ liệu chỉ được lưu trên thiết
            bị của học sinh và không gửi đi nơi khác.
          </p>
          <div className="shrink-0 text-center">
            <p className="font-mono text-[1.6cqw] uppercase tracking-[0.14em] text-ink-muted">{dateLine}</p>
            <p className="mt-[6%] font-display text-[2.9cqw] italic leading-none text-ink/80">
              {displayName}
            </p>
            <div
              aria-hidden="true"
              className="mx-auto mt-[3%] w-[38cqw] max-w-full border-b border-dotted pt-[0.5em]"
              style={{ borderColor: `${FRAME_INK}80` }}
            />
            <p className="mt-1.5 font-mono text-[1.6cqw] uppercase tracking-[0.14em] text-ink-muted">
              Chữ ký của em
            </p>
          </div>
          <span className="w-[16%] shrink-0" aria-hidden="true" />
        </footer>

        {/* Con dấu chứng chỉ đè lên góc dưới-phải */}
        <PosterSeal className="absolute bottom-[4.2%] right-[5.5%] z-[3] w-[18%] -rotate-6" />
      </div>
    </div>
  );
}
