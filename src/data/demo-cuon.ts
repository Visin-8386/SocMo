/**
 * Dữ liệu trang demo /demo-cuon — nguồn sự thật duy nhất cho cả SSR (chế độ đọc)
 * và engine cuộn (chế độ chiếu phim). Số khung lấy từ manifest của
 * public/media/cuon (sinh bởi scripts/build-cuon-frames.py).
 *
 * Hai trục tiến độ tách nhau có chủ đích:
 *  - `fromFrame`/`toFrame`: khoảng khung hình [from, to) của clip nguồn.
 *  - `fromP`/`toP`: khoảng tiến độ cuộn [fromP, toP) trên runway (0..1).
 * `CINEMA_SEGMENTS` nối hai trục bằng ánh xạ tuyến tính từng đoạn, nhờ đó mỗi
 * cảnh có "thời lượng đọc" tối thiểu trên runway thay vì ăn theo độ dài khung.
 */

/**
 * Nguồn: Restaurant Massimo FPV Flythrough (4K, 24 fps), cắt [8 s, 17 s) = 216 khung
 * (khung 192…407 của video gốc). Ảnh trong public/media/cuon sinh bởi
 * scripts/build-cuon-frames.py từng ứng khung 0…215.
 */
export const CINEMA_SOURCE = {
  fps: 24,
  frameCount: 216,
  width: 3840,
  height: 2160,
  duration: 9,
  clipStart: 8,
  clipEnd: 17,
} as const;

export const CINEMA_ASSET_BASE = "/media/cuon";
/** Phiên bản bộ asset — đổi khi thay khung/still để không trúng cache cũ (SW, CDN). */
export const CINEMA_ASSET_VERSION = 3;

/** URL đầy đủ (có version) cho một file tương đối trong public/media/cuon. */
export function cuonAssetUrl(rel: string): string {
  const path = rel.startsWith("/") ? rel : `${CINEMA_ASSET_BASE}/${rel}`;
  return `${path}?v=${CINEMA_ASSET_VERSION}`;
}

export const CINEMA_RUNWAY_SVH = {
  desktop: 560,
  mobile: 420,
} as const;

const LAST_FRAME = CINEMA_SOURCE.frameCount - 1;

export const CINEMA_END_FROM_FRAME = 204;
/** Thẻ kết chiếm 10% cuối runway (p ∈ [0.90, 1]). */
export const CINEMA_END_FROM_P = 0.9;

/**
 * Dải "seam" che đoạn chuyển khung 186 → 192 (camera quay gắt từ khu bàn sơ chế /
 * khay nguyên liệu sang cánh tủ inox dán giấy ghi chú) bằng một nhịp tối hoàn toàn
 * (đỉnh 1.0) — người xem không thấy hình nhảy.
 */
export const CINEMA_SEAM = {
  fromP: 0.73,
  toP: 0.76,
  peakOpacity: 1,
} as const;

export const CINEMA_INTRO = {
  kicker: "Hồ sơ nghề · Đầu bếp",
  title: "Một chuyến đi qua căn bếp",
  lede: "9 giây lướt xuyên một nhà bếp thật. Cuộn chuột hoặc vuốt nhẹ — từng khung hình trôi theo tay bạn, chậm hay nhanh tuỳ bạn.",
  meta: "6 cảnh · không âm thanh · có bản đọc tĩnh",
  /** Ở chế độ chiếu phim, tiêu đề nằm trên khung hình đầu (title card) rồi mờ dần. */
  fadeFromP: 0.02,
  fadeToP: 0.05,
} as const;

export const CINEMA_TOP_LABEL = "Việt Nên Ước Mơ · Demo tương tác";

/** Gợi ý cuộn: giữ qua hết title card và cảnh 01 rồi mới tắt. */
export const CINEMA_HINT = {
  holdUntilP: 0.08,
  goneByP: 0.17,
  fine: "CUỘN ĐỂ BƯỚC VÀO BẾP",
  coarse: "VUỐT ĐỂ BƯỚC VÀO BẾP",
} as const;

export const CINEMA_TUNING = {
  /** Hằng số thời gian damping (giây) — đạt 95% sau ~0,25 s. */
  tau: 0.085,
  /** Damping khi nhảy cảnh bằng nút (mượt hơn). */
  tauJump: 0.12,
  enter: 0.1,
  exit: 0.86,
  scaleFrom: 1.03,
  keyStep: 12,
  windowBack: 8,
  windowForward: 16,
  concurrency: 6,
  maxFailRatio: 0.1,
  settleEpsilon: 0.0003,
  endInertFromP: 0.94,
} as const;

export type CinemaTier = "hd" | "md" | "sm";

/**
 * Kích thước canvas theo tier (khớp manifest.json):
 *  - hd: 1600×900 — màn Retina / rộng ≥ 1900 CSS px; thu nhỏ từ nguồn 4K + unsharp nhẹ, q=80.
 *  - md: 1280×720 — laptop phổ thông DPR 1; thu nhỏ từ nguồn 4K + unsharp nhẹ, q=76.
 *  - sm: 852×480 — 216 khung gọn nhẹ, q=72; điện thoại / mạng 3G.
 * `cacheSize` là số bitmap giải mã giữ trong LRU (RAM ≈ cacheSize × width × height × 4 byte).
 */
export const CINEMA_TIERS: Record<
  CinemaTier,
  { width: number; height: number; pad: number; bytes: number; cacheSize: number }
> = {
  hd: { width: 1600, height: 900, pad: 3, bytes: 14_628_006, cacheSize: 16 },
  md: { width: 1280, height: 720, pad: 3, bytes: 9_798_290, cacheSize: 20 },
  sm: { width: 852, height: 480, pad: 3, bytes: 5_024_680, cacheSize: 24 },
};

export const CINEMA_TIER_NAMES: readonly CinemaTier[] = ["hd", "md", "sm"];

/** Kích thước ảnh poster (khớp poster.webp) và ảnh tĩnh chế độ đọc (khớp still/*.webp). */
export const CINEMA_POSTER = { width: 1600, height: 900 } as const;
export const CINEMA_STILL = { width: 1280, height: 720 } as const;

export type CinemaCopyLayout = "left" | "right" | "center";
export type CinemaCopySize = "md" | "lg";

export interface CinemaBeat {
  id: string;
  kicker: string;
  title: string;
  body: string;
  /** Một dòng cụ thể hơn: nghề đầu bếp dạy được gì ở cảnh này. */
  note: string;
  /** Khoảng khung hình [fromFrame, toFrame). */
  fromFrame: number;
  toFrame: number;
  /** Khoảng tiến độ cuộn [fromP, toP). */
  fromP: number;
  toP: number;
  still: string;
  stillAlt: string;
  enter: number;
  exit: number;
  /** Bố cục lớp chữ trong chế độ chiếu phim (đặt theo vùng tối của từng khung). */
  layout: CinemaCopyLayout;
  size: CinemaCopySize;
}

export interface CinemaSegment {
  fromP: number;
  toP: number;
  fromFrame: number;
  toFrame: number;
}

/**
 * Thứ tự cảnh + thời lượng đọc trên runway:
 *  title card [0, 0.05] → 01 [0.05, 0.17] → 02 [0.17, 0.31] → 03 [0.31, 0.45]
 *  → 04 [0.45, 0.59] → 05 [0.59, 0.73] → seam [0.73, 0.76] → 06 [0.76, 0.90]
 *  → thẻ kết [0.90, 1].
 * Không cảnh nào dưới 12% runway; cảnh 05 (ngắn nhất trong clip) được 14%.
 * Thứ tự cảnh bám theo mạch hình của đoạn clip 8–17 s (quầy bar → bếp nóng → bàn sơ chế
 * → ra đĩa → khay nguyên liệu / tủ lạnh → bước ra ánh sáng); tiêu đề & nội dung giữ nguyên.
 */
const BEAT_SEEDS: CinemaBeat[] = [
  {
    id: "01",
    kicker: "01 / QUẦY PASS",
    title: "Món ăn bắt đầu từ phía sau cánh cửa",
    body: "Mỗi đĩa thức ăn đi qua đây trước khi tới bàn. Người đầu bếp đứng giữa nhịp gọi món và ánh đèn vàng.",
    note: "Học được gì: giữ nhịp phối hợp giữa các bộ phận.",
    fromFrame: 0,
    toFrame: 30,
    fromP: 0.05,
    toP: 0.17,
    still: "still/f-000.webp",
    stillAlt:
      "Quầy bar nhìn về phía bếp mở: ly treo trên kệ, tủ kính ánh xanh, màn hình POS và rèm nhựa dẫn vào gian bếp.",
    enter: 0.1,
    exit: 0.86,
    layout: "left",
    size: "lg",
  },
  {
    id: "02",
    kicker: "02 / KHU BẾP NÓNG",
    title: "Nơi lửa, hơi nước và tiếng dao cùng lúc",
    body: "Bếp nóng không có chỗ cho sự vội vàng. Tay nghề lớn lên từ những buổi đứng bếp hàng giờ, canh đúng lửa, đúng nhịp.",
    note: "Học được gì: bình tĩnh canh lửa và làm chủ thời gian.",
    fromFrame: 30,
    toFrame: 104,
    fromP: 0.17,
    toP: 0.31,
    still: "still/f-001.webp",
    stillAlt:
      "Dãy bếp ga trong bếp mở: người đầu bếp đứng canh chảo trên ngọn lửa xanh, phía sau là quầy pass, đèn hắt màu đồng và kệ ly treo.",
    enter: 0.1,
    exit: 0.86,
    layout: "right",
    size: "md",
  },
  {
    id: "03",
    kicker: "03 / BÀN SƠ CHẾ",
    title: "Mọi món ngon bắt đầu từ một lát cắt",
    body: "Con dao đúng, thớt sạch, đôi tay điềm tĩnh. Ở đây, sự tỉ mỉ được tính bằng milimét.",
    note: "Học được gì: kỹ thuật dao cơ bản — nền của mọi món.",
    fromFrame: 104,
    toFrame: 136,
    fromP: 0.31,
    toP: 0.45,
    still: "still/f-002.webp",
    stillAlt:
      "Đầu bếp đội mũ đen, đeo tạp dề làm việc bên thớt gỗ, thố inox và rổ nguyên liệu ở quầy pass; bên trái là dãy bếp inox, trên cao là hút mùi và đèn thả.",
    enter: 0.1,
    exit: 0.86,
    layout: "left",
    size: "md",
  },
  {
    id: "04",
    kicker: "04 / RA ĐĨA",
    title: "Khi công việc trở thành tác phẩm",
    body: "Một đĩa thức ăn hoàn thiện trước khi rời bếp. Đằng sau nó là cả một ê-kíp đã chuẩn bị từ nhiều giờ trước.",
    note: "Học được gì: gu trình bày và lòng tự hào với sản phẩm.",
    fromFrame: 136,
    toFrame: 162,
    fromP: 0.45,
    toP: 0.59,
    still: "still/f-003.webp",
    stillAlt:
      "Đầu bếp đeo tạp dề đen đang bày món trên quầy pass với thớt gỗ, thố inox và khay nguyên liệu, dưới ánh đèn thả màu đồng.",
    enter: 0.1,
    exit: 0.86,
    layout: "left",
    size: "lg",
  },
  {
    id: "05",
    kicker: "05 / TỦ LẠNH & NGUYÊN LIỆU",
    title: "Từng khay là một lời hứa",
    body: "Giấy ghi chú dán kín cánh tủ inox: ngày nhập, hạn dùng, người phụ trách. An toàn thực phẩm nằm ở những chi tiết nhỏ nhất.",
    note: "Học được gì: kỷ luật ghi chép, kiểm soát từng nguyên liệu.",
    fromFrame: 162,
    toFrame: 186,
    fromP: 0.59,
    toP: 0.73,
    still: "still/f-004.webp",
    stillAlt:
      "Tủ lạnh inox dán kín giấy ghi chú, trước tủ là khay thịt và hộp trứng; phía sau, đầu bếp đeo tạp dề xanh làm việc trên mặt bàn trước cửa sổ sáng.",
    enter: 0.1,
    exit: 0.86,
    layout: "right",
    size: "md",
  },
  {
    id: "06",
    kicker: "06 / BƯỚC RA ÁNH SÁNG",
    title: "Phía cuối hành lang là một ca làm mới",
    body: "Bếp khép lại phía sau, hành lang mở ra phía trước. Một ngày làm nghề luôn kết thúc bằng việc chuẩn bị cho ngày mai.",
    note: "Học được gì: thói quen chuẩn bị cho ca làm tiếp theo.",
    fromFrame: 192,
    toFrame: 204,
    fromP: 0.76,
    toP: 0.9,
    still: "still/f-005.webp",
    stillAlt:
      "Cánh tủ inox dán giấy ghi chú ở tiền cảnh; phía sau, đầu bếp đeo tạp dề xanh đang với lên kệ trên cao trước hàng cửa sổ sáng.",
    enter: 0.1,
    exit: 0.86,
    layout: "right",
    size: "md",
  },
];

export const CINEMA_BEATS: CinemaBeat[] = BEAT_SEEDS;

/**
 * Ánh xạ tiến độ cuộn p ↔ khung hình (tuyến tính từng đoạn, đơn điệu tăng):
 *  - đoạn mở đầu giữ khung 0 làm title card;
 *  - mỗi cảnh trải đúng khoảng [fromP, toP] của nó;
 *  - dải seam nối khung cuối cảnh 05 tới khung đầu cảnh 06;
 *  - thẻ kết trải từ khung 204 tới khung cuối 215.
 */
export const CINEMA_SEGMENTS: CinemaSegment[] = [
  { fromP: 0, toP: CINEMA_BEATS[0].fromP, fromFrame: 0, toFrame: 0 },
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
  title: "Bếp không chỉ là nơi nấu ăn.",
  body: "Đó là nơi một người trẻ học cách kiên nhẫn, làm việc nhóm và yêu cái nghề mình chọn.",
  cta: [
    { href: "/muc-02-kham-pha", label: "Khám phá nghề Đầu bếp", variant: "primary" as const },
    { href: "/", label: "Về trang chủ", variant: "ghost" as const },
  ],
  replayLabel: "Xem lại từ đầu",
} as const;

/** Phần sau thẻ kết: chỉ là ghi chú/credits — không lặp lại CTA của thẻ kết. */
export const CINEMA_OUTRO = {
  kicker: "SAU KHUNG HÌNH CUỐI",
  title: "Bạn vừa đi qua một ca làm việc.",
  body: "Nghề đầu bếp không chỉ có ánh đèn và món ngon. Nó bắt đầu từ sự chỉn chu ở những việc không ai nhìn thấy.",
  note: `Trang demo kỹ thuật · ${CINEMA_SOURCE.frameCount} khung hình từ một clip ${CINEMA_SOURCE.duration.toFixed(1)} giây · Không âm thanh · Dựng bằng canvas, không trình phát video`,
  brand: "Việt Nên Ước Mơ — Hành trình hướng nghiệp",
} as const;
