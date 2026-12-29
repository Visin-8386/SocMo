/**
 * Dữ liệu trang demo /demo-cuon — nguồn sự thật duy nhất cho cả SSR (chế độ đọc)
 * và engine cuộn (chế độ chiếu phim). Số khung lấy từ manifest của
 * public/media/cuon (sinh bởi scripts/build-cuon-frames.py).
 *
 * Hai trục tiến độ tách nhau có chủ đích:
 *  - `fromFrame`/`toFrame`: khoảng khung hình [from, to) của clip nguồn.
 *  - `fromP`/`toP`: khoảng tiến độ cuộn [fromP, toP) trên runway (0..1).
 * `CINEMA_SEGMENTS` nối hai trục bằng ánh xạ tuyến tính từng đoạn. Phân bổ p cho
 * các cảnh được nén theo số khung^0,724 để độ dốc khung/p giữa các đoạn lệch tối đa
 * ~2 lần (bản cũ lệch 6,2 lần: cảnh 02 "vọt", cảnh 06 thành slideshow) — cadence
 * đều theo tay cuộn là ưu tiên khi rạp phim không còn chữ để đọc.
 */

import { withBasePath } from "@/lib/base-path";

/**
 * Nguồn: Restaurant Massimo FPV Flythrough (4K, 24 fps), cắt [8 s, 17 s) = 216 khung
 * thật (khung 192…407 của video gốc). Bộ asset trên đĩa có 431 khung: khung thật ở
 * chỉ số chẵn (0, 2, …, 430), khung nội suy optical-flow ở chỉ số lẻ (nhịp 48 fps).
 * Ảnh trong public/media/cuon sinh bởi scripts/build-cuon-frames.py.
 */
export const CINEMA_SOURCE = {
  fps: 48,
  sourceFps: 24,
  frameCount: 431,
  width: 3840,
  height: 2160,
  duration: 9,
  clipStart: 8,
  clipEnd: 17,
  sourceFrameStart: 192,
  interpolation: 2,
} as const;

/**
 * Bộ khung runtime thực sự tải và vẽ: CHỈ 216 khung thật (chỉ số chẵn của bộ 431).
 * Khung nội suy optical-flow ở chỉ số lẻ vừa mềm/ghost hơn vừa gấp đôi số request và
 * byte tải — trên mạng thật (GitHub Pages, ~5–12 Mbps, RTT 150–250ms) cuộn sẽ đứng
 * hình vì không kịp tải. Engine tự nội suy liên tục bằng hòa khung phân số giữa hai
 * khung thật kề nhau (frac 0..1) ở mọi tốc độ, nên hình vẫn mượt và nét hơn.
 * `assetStep` = chỉ số file trên đĩa = frame runtime × 2 (f-000, f-002, … f-430).
 */
export const CINEMA_DELIVERY = {
  frameCount: 216,
  assetStep: 2,
} as const;
// Lưu ý: tier "sm" còn chia đôi số khung runtime (frameDivisor = 2 → 108 khung
// thật, 12 fps, asset 0, 4, …, 428) để điện thoại / mạng chậm chỉ tải ~1,3 MB;
// engine vẫn hòa khung theo trục logic 216 khung nên ánh xạ cảnh/tiến độ giữ nguyên.

/** Có tiền tố basePath để chạy được cả ở GitHub Pages dạng thư mục con (/SocMo). */
export const CINEMA_ASSET_BASE = withBasePath("/media/cuon");
/** Phiên bản bộ asset — đổi khi thay khung/still để không trúng cache cũ (SW, CDN). */
export const CINEMA_ASSET_VERSION = 5;

/** URL đầy đủ (có version) cho một file tương đối trong public/media/cuon. */
export function cuonAssetUrl(rel: string): string {
  const path = rel.startsWith("/") ? rel : `${CINEMA_ASSET_BASE}/${rel}`;
  return `${path}?v=${CINEMA_ASSET_VERSION}`;
}

export const CINEMA_RUNWAY_SVH = {
  desktop: 680,
  mobile: 500,
} as const;

const LAST_FRAME = CINEMA_DELIVERY.frameCount - 1;

/** Khung runtime (24 fps thật): khung asset 408 → runtime 204. */
export const CINEMA_END_FROM_FRAME = 204;
/** Vùng cuối phim chiếm ~7% cuối runway (p ∈ [0.931, 1]). */
export const CINEMA_END_FROM_P = 0.931;

/**
 * Dải "seam" nối khung cuối cảnh 05 (372) tới khung đầu cảnh 06 (384) — chỉ còn ý nghĩa
 * ánh xạ tiến độ → khung (không còn lớp phủ tối: bản phim 48 fps không có cú cắt cứng).
 */
export const CINEMA_SEAM = {
  fromP: 0.814,
  toP: 0.858,
} as const;

export const CINEMA_INTRO = {
  kicker: "Hồ sơ nghề · Đầu bếp",
  title: "Một chuyến đi qua căn bếp",
  lede: "9 giây đi qua một nhà bếp thật. Cuộn chuột hoặc vuốt nhẹ; khung hình trôi theo tay bạn, chậm hay nhanh tuỳ bạn.",
  meta: "6 cảnh · không âm thanh · có bản đọc tĩnh",
} as const;

export const CINEMA_TOP_LABEL = "Việt Nên Ước Mơ · Demo tương tác";

/** Gợi ý cuộn: hiện lúc mới vào rồi tắt dần hết cảnh 01. */
export const CINEMA_HINT = {
  holdUntilP: 0.04,
  goneByP: 0.1,
  fine: "CUỘN ĐỂ BƯỚC VÀO BẾP",
  coarse: "VUỐT ĐỂ BƯỚC VÀO BẾP",
} as const;

export const CINEMA_TUNING = {
  /** Tần số góc lò xo bám tiến độ cuộn (rad/s). Hạ từ 16 → 12 để vận tốc không tắt
   *  hẳn giữa hai nấc bánh xe cách nhau ~130ms (16 làm mỗi nấc thành một đợt vọt–dừng,
   *  trên màn 60Hz đổi khung thưa–dày thất thường = cảm giác khựng). Vẫn tới hạn,
   *  không vọt quá đích (hệ số feedforward giữ nguyên). */
  springOmega: 12,
  /** Lò xo khi nhảy cảnh bằng nút (chậm rãi hơn). */
  springOmegaJump: 10,
  /** Hệ số feedforward vận tốc đích trong lò xo: <1 để triệt overshoot khi dừng
   *  (đánh đổi ~35ms trễ hằng định lúc đang cuộn). Đo bằng mô phỏng khép kín. */
  feedforwardGain: 0.65,
  /** Dự đoán đích cuộn sau bao nhiêu giây để tải/decode trước (lookahead). */
  lookaheadSec: 0.35,
  /** 216 khung thật (24 fps): bước khung "chìa" 8 ≈ 0,33 s, cửa sổ tải quanh vị trí hiện tại −0,33/+0,83 s. */
  keyStep: 8,
  windowBack: 8,
  windowForward: 20,
  /** Trì hoãn tải trước các khung "chìa" tới khi cửa sổ quanh vị trí hiện tại đã xong
   *  ~1,5 s — giảm byte/request lúc mở trang (LCP), không tranh băng thông với cửa sổ đầu;
   *  nếu người dùng cuộn sớm thì eager đã phủ toàn bộ theo thứ tự ưu tiên. */
  keyPrefetchDelayMs: 1500,
  /** Nhiều kết nối đồng thời hơn (HTTP/2): trên RTT ~150–250ms, 6 kết nối chỉ ~24–40 khung/s. */
  concurrency: 10,
  maxFailRatio: 0.1,
  settleEpsilon: 0.0003,
} as const;

export type CinemaTier = "hd" | "md" | "sm";

/**
 * Kích thước canvas theo tier (khớp manifest.json, v3 — giảm byte để cuộn mượt trên mạng thật):
 *  - hd: 1280×720 q=55 — màn Retina / rộng ≥ 1900 CSS px (bản cũ 1600×900 q=80 quá nặng).
 *  - md: 1024×576 q=55 — laptop phổ thông DPR 1 (bản cũ 1280×720 q=76 → 9,3 MB/216 khung).
 *  - sm: 640×360 q=55 — điện thoại / mạng chậm (bản cũ 852×480 q=72 → 4,8 MB/216 khung).
 * `bytes` là tổng của cả 431 asset trên đĩa; runtime chỉ tải khung thật (≈ một nửa):
 * hd 6,9 MB (216 khung, 24 fps) · md 5,2 MB (216 khung, 24 fps) · sm 1,3 MB
 * (108 khung, 12 fps — `frameDivisor: 2`, asset 0, 4, …, 428).
 * `cacheSize` là số bitmap giải mã giữ trong LRU (RAM ≈ cacheSize × width × height × 4 byte).
 */
export const CINEMA_TIERS: Record<
  CinemaTier,
  { width: number; height: number; pad: number; bytes: number; cacheSize: number; frameDivisor: number }
> = {
  hd: { width: 1280, height: 720, pad: 3, bytes: 12_825_738, cacheSize: 16, frameDivisor: 1 },
  md: { width: 1024, height: 576, pad: 3, bytes: 9_674_218, cacheSize: 20, frameDivisor: 1 },
  sm: { width: 640, height: 360, pad: 3, bytes: 4_792_072, cacheSize: 24, frameDivisor: 2 },
};

/** Kích thước ảnh poster (khớp poster.webp) và ảnh tĩnh chế độ đọc (khớp still/*.webp). */
export const CINEMA_POSTER = { width: 1600, height: 900 } as const;
export const CINEMA_STILL = { width: 1280, height: 720 } as const;

export interface CinemaBeat {
  id: string;
  kicker: string;
  title: string;
  body: string;
  /** Một dòng cụ thể hơn: nghề đầu bếp dạy được gì ở cảnh này. */
  note: string;
  /** Khoảng khung runtime [fromFrame, toFrame) (216 khung thật). */
  fromFrame: number;
  toFrame: number;
  /** Khoảng tiến độ cuộn [fromP, toP). */
  fromP: number;
  toP: number;
  still: string;
  stillAlt: string;
}

export interface CinemaSegment {
  fromP: number;
  toP: number;
  fromFrame: number;
  toFrame: number;
}

/**
 * Thứ tự cảnh + phân bổ tiến độ cuộn trên runway (nén theo số khung^0,724 — xem chú thích đầu tệp).
 * `fromFrame`/`toFrame` tính theo KHUNG RUNTIME (216 khung thật, 24 fps):
 *  01 [0, 0.142] khung 0–30 → 02 [0.142, 0.416] 30–104 → 03 [0.416, 0.565] 104–136
 *  → 04 [0.565, 0.693] 136–162 → 05 [0.693, 0.814] 162–186 → seam [0.814, 0.858]: 186 → 192
 *  → 06 [0.858, 0.931] 192–204 → phần cuối [0.931, 1] 204–215.
 * (tương ứng khung asset 0–60–208–272–324–372–384–408–430, mỗi khung runtime = 2 khung asset).
 * Không còn vùng giữ khung đầu (title card đã bỏ): cuộn là hình chuyển ngay.
 * Không còn lớp chữ nào phủ lên phim: đây thuần là trục cuộn.
 */
const BEAT_SEEDS: CinemaBeat[] = [
  {
    id: "01",
    kicker: "01 / QUẦY PASS",
    title: "Quầy ra món trước cửa bếp",
    body: "Món xong đĩa đều đặt ở quầy này trước khi bưng ra bàn. Bếp trưởng gọi món và kiểm tra từng đĩa tại đây.",
    note: "Học được gì: phối hợp giữa các vị trí trong bếp.",
    fromFrame: 0,
    toFrame: 30,
    fromP: 0,
    toP: 0.142,
    still: "still/f-000.webp",
    stillAlt:
      "Quầy bar nhìn về phía bếp mở: ly treo trên kệ, tủ kính ánh xanh, màn hình POS và rèm nhựa dẫn vào gian bếp.",
  },
  {
    id: "02",
    kicker: "02 / KHU BẾP NÓNG",
    title: "Dãy bếp nóng",
    body: "Chảo, nồi và lửa chạy cùng lúc. Đầu bếp đứng canh lửa, canh thời gian cho từng món.",
    note: "Học được gì: canh lửa và sắp thời gian nấu.",
    fromFrame: 30,
    toFrame: 104,
    fromP: 0.142,
    toP: 0.416,
    still: "still/f-001.webp",
    stillAlt:
      "Dãy bếp ga trong bếp mở: người đầu bếp đứng canh chảo trên ngọn lửa xanh, phía sau là quầy pass, đèn hắt màu đồng và kệ ly treo.",
  },
  {
    id: "03",
    kicker: "03 / BÀN SƠ CHẾ",
    title: "Bàn sơ chế",
    body: "Rửa rau, cắt thịt, cân nguyên liệu trên bàn này trước khi đưa lên bếp. Dao đúng và thớt sạch là việc đầu tiên.",
    note: "Học được gì: kỹ thuật cầm dao và cắt cơ bản.",
    fromFrame: 104,
    toFrame: 136,
    fromP: 0.416,
    toP: 0.565,
    still: "still/f-002.webp",
    stillAlt:
      "Đầu bếp đội mũ đen, đeo tạp dề làm việc bên thớt gỗ, thố inox và rổ nguyên liệu ở quầy pass; bên trái là dãy bếp inox, trên cao là hút mùi và đèn thả.",
  },
  {
    id: "04",
    kicker: "04 / RA ĐĨA",
    title: "Bày món trước khi ra đĩa",
    body: "Trước khi bưng ra, đầu bếp soi lại màu sắc, độ nóng và cách bày trên đĩa.",
    note: "Học được gì: bày món gọn và kiểm tra thành phẩm.",
    fromFrame: 136,
    toFrame: 162,
    fromP: 0.565,
    toP: 0.693,
    still: "still/f-003.webp",
    stillAlt:
      "Đầu bếp đeo tạp dề đen đang bày món trên quầy pass với thớt gỗ, thố inox và khay nguyên liệu, dưới ánh đèn thả màu đồng.",
  },
  {
    id: "05",
    kicker: "05 / TỦ LẠNH & NGUYÊN LIỆU",
    title: "Tủ lạnh và giấy ghi hạn",
    body: "Trên cánh tủ dán giấy ghi ngày nhập, hạn dùng và người phụ trách. Nhờ vậy bếp biết nguyên liệu nào phải dùng trước.",
    note: "Học được gì: ghi chép và kiểm soát nguyên liệu.",
    fromFrame: 162,
    toFrame: 186,
    fromP: 0.693,
    toP: 0.814,
    still: "still/f-004.webp",
    stillAlt:
      "Tủ lạnh inox dán kín giấy ghi chú, trước tủ là khay thịt và hộp trứng; phía sau, đầu bếp đeo tạp dề xanh làm việc trên mặt bàn trước cửa sổ sáng.",
  },
  {
    id: "06",
    kicker: "06 / BƯỚC RA ÁNH SÁNG",
    title: "Ra khỏi bếp sau ca làm",
    body: "Ca vừa xong, bếp đã dọn sẵn và chuẩn bị nguyên liệu cho ca tiếp theo.",
    note: "Học được gì: dọn bếp và chuẩn bị cho ca sau.",
    fromFrame: 192,
    toFrame: 204,
    fromP: 0.858,
    toP: 0.931,
    still: "still/f-005.webp",
    stillAlt:
      "Cánh tủ inox dán giấy ghi chú ở tiền cảnh; phía sau, đầu bếp đeo tạp dề xanh đang với lên kệ trên cao trước hàng cửa sổ sáng.",
  },
];

export const CINEMA_BEATS: CinemaBeat[] = BEAT_SEEDS;

/**
 * Ánh xạ tiến độ cuộn p ↔ khung hình (tuyến tính từng đoạn, đơn điệu tăng):
 *  - mỗi cảnh trải đúng khoảng [fromP, toP] của nó (đã nén để độ dốc lệch ≤ ~2 lần);
 *  - dải seam nối khung cuối cảnh 05 tới khung đầu cảnh 06;
 *  - phần cuối trải từ khung runtime 204 tới khung cuối 215 (asset 408 → 430).
 */
export const CINEMA_SEGMENTS: CinemaSegment[] = [
  ...CINEMA_BEATS.map((beat) => ({
    fromP: beat.fromP,
    toP: beat.toP,
    fromFrame: beat.fromFrame,
    toFrame: beat.toFrame,
  })),
  {
    fromP: CINEMA_SEAM.fromP,
    toP: CINEMA_SEAM.toP,
    fromFrame: CINEMA_BEATS[4].toFrame,
    toFrame: CINEMA_BEATS[5].fromFrame,
  },
  { fromP: CINEMA_END_FROM_P, toP: 1, fromFrame: CINEMA_END_FROM_FRAME, toFrame: LAST_FRAME },
].sort((a, b) => a.fromP - b.fromP);

export const CINEMA_END = {
  fromFrame: CINEMA_END_FROM_FRAME,
  fromP: CINEMA_END_FROM_P,
  kicker: "HẾT CHUYẾN ĐI",
  title: "Một ca bếp đã xong.",
  body: "Từ lúc nhận hàng, sơ chế đến lúc bưng đĩa, mỗi khâu đều cần cẩn thận. Đầu bếp lặp lại nhịp này mỗi ngày.",
  cta: [
    { href: "/muc-02-kham-pha", label: "Khám phá nghề Đầu bếp", variant: "primary" as const },
    { href: "/", label: "Về trang chủ", variant: "ghost" as const },
  ],
} as const;

/** Phần sau thẻ kết: chỉ là ghi chú/credits — không lặp lại CTA của thẻ kết. */
export const CINEMA_OUTRO = {
  kicker: "SAU KHUNG HÌNH CUỐI",
  title: "Hết một ca làm việc.",
  body: "Ngoài nấu món, đầu bếp còn rửa rau, lau quầy, ghi sổ và kiểm tra hạn nguyên liệu. Những việc đó chiếm phần lớn thời gian trong bếp.",
  note: `Trang demo kỹ thuật · ${CINEMA_DELIVERY.frameCount} khung hình thật (${CINEMA_SOURCE.sourceFps} fps, hòa khung phân số khi cuộn) từ một clip ${CINEMA_SOURCE.duration.toFixed(1)} giây · Không âm thanh · Dựng bằng canvas, không trình phát video`,
  brand: "Việt Nên Ước Mơ — Hành trình hướng nghiệp",
} as const;
