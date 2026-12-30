/**
 * Dữ liệu truyện tranh 3D “Hộp mẫu biến mất” (Tập 1).
 *
 * - Toàn bộ lời kể, thoại, SFX, 3 điều tóm tắt giữ nguyên như bản lật trang cũ
 *   (chỉ tách câu dài của Sóc Dẻ thành nhiều bong bóng, không đổi chữ).
 * - Toạ độ tính theo đơn vị BỀ RỘNG TRANG: x ∈ [0, 1], y ∈ [0, 1.35] (trang 1 : 1,35).
 * - Ảnh gốc là 6 panel 4:3 trong public/comic/art; mỗi trang cắt một vùng `crop`
 *   (0..1 trên ảnh nguồn). Các vùng cắt được chọn để KHÔNG lấy chữ tiếng Việt đã
 *   nướng sẵn trong ảnh cũ (biển “MẪU LƯU · CẤM ĂN”, nhãn hộp, “37°C”…); chữ trên
 *   trang do bộ lettering vẽ lúc chạy, còn nhãn vật thể do lớp `props` vẽ.
 */

export type Mood = "cover" | "night" | "dawn" | "honey" | "cream" | "amber" | "sky" | "morning";
export type SpeakerId = "soc" | "em" | "bep-truong";
export type PanelId = 1 | 2 | 3 | 4 | 5 | 6;
export type PageId =
  | "cover"
  | "e1"
  | "p1"
  | "p2"
  | "p3"
  | "p4"
  | "p5"
  | "p6"
  | "p7"
  | "p8"
  | "p9"
  | "p10"
  | "p11"
  | "p12"
  | "p13"
  | "p14"
  | "p15"
  | "p16"
  | "e2";

export const PAGE_W = 1;
export const PAGE_H = 1.35;
export const SHEET_COUNT = 8;
export const PANEL_RATIO = 4 / 3;

export interface ArtPanelSpec {
  panel: PanelId;
  /** Vùng cắt trên ảnh nguồn [x0, y0, x1, y1] (0..1). */
  crop: [number, number, number, number];
  x: number;
  y: number;
  w: number;
}

export interface CaptionSpec {
  text: string;
  x: number;
  y: number;
  w: number;
}

export interface BubbleSpec {
  who: SpeakerId;
  text: string;
  /** Góc trên-trái của ô đặt bong bóng (toạ độ trang). */
  x: number;
  y: number;
  /** Chiều rộng tối đa; bong bóng co theo dòng dài nhất và canh giữa trong ô. */
  w: number;
  /** Điểm đầu đuôi bong bóng (toạ độ trang); null = bong bóng nối tiếp không đuôi. */
  tail?: [number, number] | null;
  /** Vị trí gốc đuôi trên cạnh bong bóng (0..1 theo chiều rộng bong bóng). */
  tailAt?: number;
}

export interface SfxSpec {
  text: string;
  /** Tâm chữ SFX (toạ độ trang). */
  x: number;
  y: number;
  rot: number;
  /** Cỡ chữ theo đơn vị bề rộng trang. */
  size: number;
}

/** Nhãn vật thể được vẽ bằng vector lúc bake (tranh gốc không chứa chữ). */
export type PropSpec =
  | {
      kind: "fridge";
      x: number;
      y: number;
      w: number;
      h: number;
      rot?: number;
      items: [string, string, string];
      note: string;
    }
  | {
      kind: "notebook";
      x: number;
      y: number;
      w: number;
      h: number;
      rot?: number;
      title: string;
      rows: string[];
      note: string;
    };

export interface PageLayout {
  id: PageId;
  /** Số trang in (không có ở endpaper/bìa). */
  folio?: number;
  side: "left" | "right";
  kind: "art" | "title" | "rules" | "end" | "colophon" | "notes" | "endpaper" | "cover";
  art?: ArtPanelSpec;
  caption?: CaptionSpec;
  bubbles?: BubbleSpec[];
  sfx?: SfxSpec;
  props?: PropSpec[];
  /** Nhãn ngắn cho trình đọc màn hình khi trang không có chữ truyện. */
  alt: string;
}

export const PANELS: Record<PanelId, { src: string; alt: string }> = {
  1: {
    src: "panel-1",
    alt: "Đêm ở quầy bếp. Sóc Dẻ chỉ vào ba hộp mẫu lưu: canh, rau, thịt kho, kèm biển cấm ăn.",
  },
  2: {
    src: "panel-2",
    alt: "Bạn phụ bếp toát mồ hôi cạnh tủ lạnh mở. Chỗ hộp thịt kho trống trơn.",
  },
  3: {
    src: "panel-3",
    alt: "Bếp trưởng ngồi ở bàn ăn, ngậm tăm. Trước mặt là hộp thịt kho rỗng, nắp mở.",
  },
  4: {
    src: "panel-4",
    alt: "Bạn phụ bếp mở sổ lưu mẫu, cột nhiệt độ còn để trống.",
  },
  5: {
    src: "panel-5",
    alt: "Bếp trưởng đứng cạnh giá dao, xoa bụng. Hộp nhiệt độ chỉ 37 độ C.",
  },
  6: {
    src: "panel-6",
    alt: "Sóc Dẻ đeo kính, vẫy tay nhắc người đọc.",
  },
};

export const SPEAKER_NAMES: Record<SpeakerId, string> = {
  soc: "Sóc Dẻ",
  em: "Em",
  "bep-truong": "Bếp trưởng",
};

/** Tranh nền + bong bóng + lời kể của từng trang in. */
export const PAGES: Partial<Record<PageId, PageLayout>> = {
  p1: {
    id: "p1",
    folio: 1,
    side: "right",
    kind: "title",
    alt: "Trang tiêu đề: Hộp mẫu biến mất — Truyện tranh an toàn thực phẩm, Tập 1. Ba nhân vật: Sóc Dẻ dẫn truyện, Em phụ bếp, Bếp trưởng người hướng dẫn. Đêm 22 giờ tan ca, ba hộp mẫu lưu phải để đủ 24 tiếng; sáng hôm sau chỉ còn hai hộp.",
  },
  p2: {
    id: "p2",
    folio: 2,
    side: "left",
    kind: "art",
    alt: "Đêm khuya trong bếp: đèn thả vàng bên cửa sổ nhìn ra thành phố.",
    art: { panel: 1, crop: [0, 0, 0.62, 0.64], x: 0.05, y: 0.065, w: 0.9 },
    caption: {
      text: "22 giờ, tan ca. Sóc Dẻ dặn với theo một câu.",
      x: 0.07,
      y: 0.81,
      w: 0.83,
    },
  },
  p3: {
    id: "p3",
    folio: 3,
    side: "right",
    kind: "art",
    alt: "Cận cảnh Sóc Dẻ đeo kính, đội mũ đầu bếp, nơ đỏ, chỉ tay dặn dò.",
    art: { panel: 1, crop: [0.6, 0.27, 1, 0.86], x: 0.2, y: 0.08, w: 0.6 },
    bubbles: [
      {
        who: "soc",
        text: "Ba hộp này là mẫu lưu đấy.",
        x: 0.13,
        y: 0.8,
        w: 0.74,
        tail: [0.48, 0.655],
        tailAt: 0.52,
      },
      {
        who: "soc",
        text: "Đủ 24 tiếng mới được dọn, CẤM ĂN nghe chưa!",
        x: 0.09,
        y: 0.975,
        w: 0.82,
        tail: null,
      },
    ],
  },
  p4: {
    id: "p4",
    folio: 4,
    side: "left",
    kind: "art",
    alt: "Sáng sớm, bạn phụ bếp đứng cạnh cánh tủ bếp đang mở, vẻ mặt lo lắng.",
    art: { panel: 2, crop: [0, 0, 0.52, 1], x: 0.19, y: 0.07, w: 0.62 },
    caption: {
      text: "Sáng hôm sau, 6 giờ 30. Em mở tủ kiểm tra.",
      x: 0.07,
      y: 0.985,
      w: 0.83,
    },
  },
  p5: {
    id: "p5",
    folio: 5,
    side: "right",
    kind: "art",
    alt: "Cận cảnh bạn phụ bếp toát mồ hôi, vẻ mặt lo lắng.",
    art: { panel: 2, crop: [0.2, 0.24, 0.5, 0.7], x: 0.2, y: 0.07, w: 0.6 },
    bubbles: [
      {
        who: "em",
        text: "Chú ơi!!! Hộp mẫu thịt kho đâu mất rồi?",
        x: 0.09,
        y: 0.8,
        w: 0.82,
        tail: [0.48, 0.69],
        tailAt: 0.46,
      },
    ],
    props: [
      {
        kind: "fridge",
        x: 0.58,
        y: 1.03,
        w: 0.34,
        h: 0.215,
        rot: 0.025,
        items: ["CANH", "RAU", "THỊT KHO?"],
        note: "2–8°C",
      },
    ],
  },
  p6: {
    id: "p6",
    folio: 6,
    side: "left",
    kind: "art",
    alt: "Bếp trưởng ngồi ở bàn, Sóc Dẻ đứng bên cạnh, cửa sổ nhìn ra thành phố lúc mặt trời lên.",
    art: { panel: 3, crop: [0, 0, 0.78, 0.78], x: 0.07, y: 0.07, w: 0.86 },
    caption: {
      text: "Bếp trưởng đang ngồi xỉa răng. Chú khựng lại.",
      x: 0.07,
      y: 0.8,
      w: 0.83,
    },
  },
  p7: {
    id: "p7",
    folio: 7,
    side: "right",
    kind: "art",
    alt: "Cận cảnh bếp trưởng ngậm tăm, vẻ mặt tỉnh bơ.",
    art: { panel: 3, crop: [0.38, 0.14, 0.94, 0.8], x: 0.12, y: 0.08, w: 0.76 },
    bubbles: [
      {
        who: "bep-truong",
        text: "…Con cứ ghi là vẫn đang lưu.",
        x: 0.09,
        y: 0.8,
        w: 0.82,
        tail: [0.45, 0.65],
        tailAt: 0.56,
      },
    ],
  },
  p8: {
    id: "p8",
    folio: 8,
    side: "left",
    kind: "art",
    alt: "Bạn phụ bếp đứng trong bếp, bên cạnh bếp chiên và thẻ công thức treo tường.",
    art: { panel: 4, crop: [0.04, 0, 0.77, 0.735], x: 0.08, y: 0.07, w: 0.84 },
    caption: {
      text: "Em mở sổ lưu mẫu, nghiêm mặt hỏi.",
      x: 0.07,
      y: 0.79,
      w: 0.83,
    },
  },
  p9: {
    id: "p9",
    folio: 9,
    side: "right",
    kind: "art",
    alt: "Cận cảnh bạn phụ bếp nghiêm mặt hỏi chuyện.",
    art: { panel: 4, crop: [0.34, 0.06, 0.86, 0.72], x: 0.12, y: 0.075, w: 0.76 },
    bubbles: [
      {
        who: "em",
        text: "Lưu ở đâu ạ? Sổ ghi cả nhiệt độ nữa mà.",
        x: 0.09,
        y: 0.82,
        w: 0.82,
        tail: [0.24, 0.68],
        tailAt: 0.22,
      },
    ],
    props: [
      {
        kind: "notebook",
        x: 0.56,
        y: 1.02,
        w: 0.36,
        h: 0.225,
        rot: -0.025,
        title: "SỔ LƯU MẪU",
        rows: ["MÓN", "NGÀY", "NHIỆT ĐỘ"],
        note: "___ °C",
      },
    ],
  },
  p10: {
    id: "p10",
    folio: 10,
    side: "left",
    kind: "art",
    alt: "Bếp trưởng đứng cạnh giá dao, tay đưa lên phía giá dao, vẻ mặt lúng túng.",
    art: { panel: 5, crop: [0.18, 0.04, 0.88, 0.84], x: 0.08, y: 0.09, w: 0.84 },
    caption: {
      text: "Chú xoa bụng. Im một lúc lâu.",
      x: 0.07,
      y: 0.9,
      w: 0.83,
    },
  },
  p11: {
    id: "p11",
    folio: 11,
    side: "right",
    kind: "art",
    alt: "Cận cảnh bếp trưởng mặt hơi ngượng, bên cạnh giá dao treo tường.",
    art: { panel: 5, crop: [0.4, 0.22, 0.96, 0.78], x: 0.1, y: 0.08, w: 0.8 },
    /* SFX “Ợ~” vẽ tay lúc bake — tranh gốc đã cắt bỏ phần chữ nướng sẵn. */
    bubbles: [
      {
        who: "bep-truong",
        text: "Ba mươi bảy độ.",
        x: 0.08,
        y: 0.78,
        w: 0.54,
        tail: [0.33, 0.635],
        tailAt: 0.52,
      },
    ],
    sfx: { text: "Ợ~", x: 0.7, y: 1.06, rot: -0.14, size: 0.19 },
  },
  p12: {
    id: "p12",
    folio: 12,
    side: "left",
    kind: "art",
    alt: "Cận cảnh Sóc Dẻ đeo kính, giơ tay nhắc nhở.",
    art: { panel: 6, crop: [0.12, 0.15, 0.95, 0.95], x: 0.14, y: 0.13, w: 0.72 },
    caption: {
      text: "Sóc Dẻ chốt lại một câu.",
      x: 0.07,
      y: 0.06,
      w: 0.58,
    },
    bubbles: [
      {
        who: "soc",
        text: "Đừng học chú nha!",
        x: 0.1,
        y: 0.675,
        w: 0.64,
        tail: [0.42, 0.56],
        tailAt: 0.5,
      },
      {
        who: "soc",
        text: "Mẫu lưu phải để tủ mát 2–8°C, ai lại để trong bụng.",
        x: 0.07,
        y: 0.835,
        w: 0.85,
        tail: null,
      },
      {
        who: "soc",
        text: "Mất mẫu thì báo ngay, đừng giấu.",
        x: 0.07,
        y: 1.04,
        w: 0.85,
        tail: null,
      },
    ],
  },
  p13: {
    id: "p13",
    folio: 13,
    side: "right",
    kind: "rules",
    alt: "Trang tổng kết ba điều Sóc Dẻ dặn: giữ mẫu lưu đủ 24 giờ, bảo quản tủ mát 2–8°C, mất mẫu phải báo ngay.",
  },
  p14: {
    id: "p14",
    folio: 14,
    side: "left",
    kind: "end",
    alt: "Trang kết: Hết truyện. Nhớ 3 điều trước khi rời bếp: giữ mẫu lưu đủ 24 giờ; bảo quản trong tủ mát 2–8°C; mất mẫu phải báo ngay, không giấu.",
  },
  p15: {
    id: "p15",
    folio: 15,
    side: "right",
    kind: "colophon",
    alt: "Trang ghi chú xuất bản: ấn phẩm nội bộ phục vụ học sinh của Viết lên ước mơ.",
  },
  p16: {
    id: "p16",
    folio: 16,
    side: "left",
    kind: "notes",
    alt: "Trang ghi chú của em với ba dòng kẻ trống.",
  },
  e1: {
    id: "e1",
    side: "left",
    kind: "endpaper",
    alt: "Trang lót đầu sách: họa tiết dụng cụ nhà bếp và dòng chữ Cuốn truyện của em.",
  },
  e2: {
    id: "e2",
    side: "right",
    kind: "endpaper",
    alt: "Trang lót cuối sách: họa tiết nhà bếp và lời mời lật lại từ đầu.",
  },
};

export interface Spread {
  id: string;
  pages: [PageId, PageId];
  mood: Mood;
  /** Nhãn ngắn cho chỉ báo trang và trình đọc màn hình. */
  label: string;
  /** Lời đọc cho aria-live (kể cả các trang đặc biệt). */
  announce: string;
}

const RULES = [
  "Giữ mẫu lưu đủ 24 giờ.",
  "Bảo quản trong tủ mát 2–8°C.",
  "Mất mẫu phải báo ngay, không giấu.",
];

export const END_RULES = RULES;

export const SPREADS: Spread[] = [
  {
    id: "s0",
    pages: ["e1", "p1"],
    mood: "cover",
    label: "Trang tiêu đề",
    announce:
      "Bìa trong và trang tiêu đề. Hộp mẫu biến mất — Tập 1. Nhân vật: Sóc Dẻ dẫn truyện, Em phụ bếp, Bếp trưởng người hướng dẫn.",
  },
  {
    id: "s1",
    pages: ["p2", "p3"],
    mood: "night",
    label: "Trang 2–3",
    announce:
      "Trang 2 và 3. 22 giờ, tan ca. Sóc Dẻ dặn với theo một câu. Sóc Dẻ: Ba hộp này là mẫu lưu đấy. Đủ 24 tiếng mới được dọn, CẤM ĂN nghe chưa!",
  },
  {
    id: "s2",
    pages: ["p4", "p5"],
    mood: "dawn",
    label: "Trang 4–5",
    announce:
      "Trang 4 và 5. Sáng hôm sau, 6 giờ 30. Em mở tủ kiểm tra. Em: Chú ơi!!! Hộp mẫu thịt kho đâu mất rồi?",
  },
  {
    id: "s3",
    pages: ["p6", "p7"],
    mood: "honey",
    label: "Trang 6–7",
    announce:
      "Trang 6 và 7. Bếp trưởng đang ngồi xỉa răng. Chú khựng lại. Bếp trưởng: …Con cứ ghi là vẫn đang lưu.",
  },
  {
    id: "s4",
    pages: ["p8", "p9"],
    mood: "cream",
    label: "Trang 8–9",
    announce:
      "Trang 8 và 9. Em mở sổ lưu mẫu, nghiêm mặt hỏi. Em: Lưu ở đâu ạ? Sổ ghi cả nhiệt độ nữa mà.",
  },
  {
    id: "s5",
    pages: ["p10", "p11"],
    mood: "amber",
    label: "Trang 10–11",
    announce:
      "Trang 10 và 11. Chú xoa bụng. Im một lúc lâu. Bếp trưởng: Ba mươi bảy độ. Ợ~",
  },
  {
    id: "s6",
    pages: ["p12", "p13"],
    mood: "amber",
    label: "Trang 12–13",
    announce:
      "Trang 12 và 13. Sóc Dẻ chốt lại một câu. Sóc Dẻ: Đừng học chú nha! Mẫu lưu phải để tủ mát 2–8°C, ai lại để trong bụng. Mất mẫu thì báo ngay, đừng giấu. Ba điều cần nhớ: " +
      RULES.join(" "),
  },
  {
    id: "s7",
    pages: ["p14", "p15"],
    mood: "morning",
    label: "Trang 14–15",
    announce:
      "Trang 14 và 15. Hết truyện. Nhớ 3 điều trước khi rời bếp: Giữ mẫu lưu đủ 24 giờ. Bảo quản trong tủ mát 2 đến 8 độ C. Mất mẫu phải báo ngay, không giấu.",
  },
  {
    id: "s8",
    pages: ["p16", "e2"],
    mood: "sky",
    label: "Trang 16",
    announce:
      "Trang 16. Ghi chú của em: ba dòng kẻ trống để em tự ghi điều mình nhớ nhất sau khi đọc truyện. Hết.",
  },
];

export const STORY = {
  title: "Hộp mẫu biến mất",
  series: "Truyện tranh 3D · Tập 1",
  kicker: "Truyện tranh an toàn thực phẩm",
  tagline: "Khám phá nghề đầu bếp",
  publisher: "Viết lên ước mơ",
  cast: [
    {
      who: "soc" as SpeakerId,
      name: "Sóc Dẻ",
      role: "Dẫn truyện",
      panel: 6 as PanelId,
      crop: [0.18, 0.42, 0.72, 0.98] as [number, number, number, number],
    },
    {
      who: "em" as SpeakerId,
      name: "Em",
      role: "Phụ bếp",
      panel: 2 as PanelId,
      crop: [0.16, 0.22, 0.48, 0.68] as [number, number, number, number],
    },
    {
      who: "bep-truong" as SpeakerId,
      name: "Bếp trưởng",
      role: "Người hướng dẫn",
      panel: 5 as PanelId,
      crop: [0.43, 0.24, 0.73, 0.71] as [number, number, number, number],
    },
  ],
  blurb:
    "Đêm đó, 22 giờ tan ca, Sóc Dẻ dặn ba hộp mẫu lưu phải để đủ 24 tiếng. Sáng hôm sau, chỉ còn lại hai hộp. Bếp trưởng ngồi tỉnh bơ bảo “vẫn đang lưu” — em có tin không?",
  coverAlt:
    "Bìa truyện Hộp mẫu biến mất: Sóc Dẻ đeo kính, đội mũ đầu bếp, đứng cạnh ba hộp mẫu lưu.",
  rules: RULES,
  endTitle: "Nhớ 3 điều trước khi rời bếp",
  endKicker: "Hết truyện",
  colophon: [
    "Hộp mẫu biến mất — Tập 1",
    "Truyện tranh 3D · Khám phá nghề đầu bếp",
    "Ấn phẩm nội bộ phục vụ học sinh.",
    "Kiến thức trong truyện: giữ mẫu lưu thức ăn đủ 24 giờ; bảo quản trong tủ mát 2–8°C; mất mẫu phải báo ngay, không giấu.",
  ],
  notesPrompts: [
    "Điều em nhớ nhất sau khi đọc truyện:",
    "Nếu thấy hộp mẫu biến mất, em sẽ làm gì?",
    "Câu hỏi em còn thắc mắc về lưu mẫu thức ăn:",
  ],
} as const;

/** Tổng số trang in (p1–p16). */
export const PRINTED_PAGES = 16;

/** Số lượt lật: mở bìa (lá 0) + 8 tờ giấy (lá 1..8). Trạng thái 0 = đóng, 9 = đã lật hết. */
export const TOTAL_TURNS = 1 + SHEET_COUNT;

/** Trạng thái lật → spread hiển thị. turned = 0 là bìa đóng; turned = 1..9 là spread 0..8. */
export function spreadIndexForTurned(turned: number): number {
  return turned - 1;
}

/** Trang hiển thị trên nửa trái/phải của spread k. */
export function pageIdsForSpread(k: number): [PageId, PageId] {
  if (k < 0 || k >= SPREADS.length) return ["e1", "p1"];
  return SPREADS[k].pages;
}

/** Nhãn ngắn cho một trang đơn ở chế độ hẹp: luôn chỉ rõ trang nào đang hiện. */
export function pageLabelForPage(pageId: PageId): string {
  if (pageId === "cover") return "Bìa";
  if (pageId === "e1") return "Bìa trong";
  if (pageId === "e2") return "Trang lót cuối";
  const page = PAGES[pageId];
  if (page?.folio) return `Trang ${page.folio} / ${PRINTED_PAGES}`;
  return "Bìa";
}

/** Lời đọc cho một trang đơn ở chế độ hẹp (chỉ nội dung của đúng trang đang hiện). */
export function pageAnnouncementForPage(pageId: PageId): string {
  const page = PAGES[pageId];
  if (!page) return "Bìa truyện Hộp mẫu biến mất.";
  const label = page.folio ? `Trang ${page.folio}.` : "";
  const parts: string[] = [];
  if (page.caption) parts.push(page.caption.text);
  for (const bubble of page.bubbles ?? []) {
    parts.push(`${SPEAKER_NAMES[bubble.who]}: ${bubble.text}`);
  }
  if (page.sfx) parts.push(page.sfx.text);
  if (parts.length > 0) return [label, ...parts].filter(Boolean).join(" ");
  // Trang đặc biệt (tiêu đề, 3 điều, kết, ghi chú, lót sách): dùng mô tả đầy đủ của trang.
  return [label, page.alt].filter(Boolean).join(" ");
}

/** Số trang in hiển thị cho chỉ báo "Trang X–Y / 16". */
export function folioLabelForSpread(k: number): string {
  if (k < 0) return "Bìa";
  switch (k) {
    case 0:
      return "Trang 1 / 16";
    case 1:
      return "Trang 2–3 / 16";
    case 2:
      return "Trang 4–5 / 16";
    case 3:
      return "Trang 6–7 / 16";
    case 4:
      return "Trang 8–9 / 16";
    case 5:
      return "Trang 10–11 / 16";
    case 6:
      return "Trang 12–13 / 16";
    case 7:
      return "Trang 14–15 / 16";
    case 8:
      return "Trang 16 / 16";
    default:
      return "Hết";
  }
}

/** Chiều cao ảnh khi đặt trong trang theo bề rộng trang (đơn vị trang). */
export function artCropHeight(crop: [number, number, number, number], pageWidthInPageUnits: number): number {
  const w = (crop[2] - crop[0]) * 4;
  const h = (crop[3] - crop[1]) * 3;
  return (pageWidthInPageUnits * h) / w;
}
