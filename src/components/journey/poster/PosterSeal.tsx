import { withBasePath } from "@/lib/base-path";

interface PosterSealProps {
  /** Lớp định vị (relative/absolute), định cỡ (chiều rộng) và xoay của con dấu,
   *  vd "absolute right-[5%] bottom-[4%] w-[18%] -rotate-6" hoặc "relative w-[25cqw] -rotate-3". */
  className?: string;
}

const GOLD = "#A66A1F";
const GOLD_DARK = "#8C4A12";

/**
 * Con dấu chứng chỉ: rosette vàng với hai dải ruy băng chéo, tâm là avatar
 * Sóc Mơ thật của web. Chỉ dùng phần tử DOM + ảnh cùng origin để bản in A4
 * và ảnh PNG 9:16 chụp lại đều nguyên vẹn.
 */
export function PosterSeal({ className = "" }: PosterSealProps) {
  return (
    <div aria-hidden="true" className={`aspect-square ${className}`}>
      {/* Dải ruy băng sau con dấu, đuôi thò dài xuống dưới mặt dấu */}
      <span
        className="absolute left-[27%] top-[64%] h-[58%] w-[19%] origin-top -rotate-[24deg]"
        style={{ backgroundColor: GOLD_DARK }}
      />
      <span
        className="absolute left-[54%] top-[64%] h-[58%] w-[19%] origin-top rotate-[24deg]"
        style={{ backgroundColor: GOLD }}
      />
      {/* Mặt dấu */}
      <div
        className="absolute inset-0 rounded-full shadow-[0_10px_24px_-12px_rgba(140,74,18,0.55)]"
        style={{ backgroundColor: "#FBF3DE", border: `0.35rem solid ${GOLD}` }}
      >
        <div
          className="absolute inset-[7%] overflow-hidden rounded-full"
          style={{ border: `0.18rem solid ${GOLD}` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withBasePath("/avatar-soc.png")}
            alt=""
            className="h-full w-full object-cover"
          />
        </div>
        <span
          className="absolute inset-x-0 bottom-[13%] text-center font-semibold tracking-[0.3em]"
          style={{ color: GOLD_DARK, fontSize: "clamp(7px, 1cqw, 11px)" }}
        >
          ★★★
        </span>
      </div>
    </div>
  );
}
