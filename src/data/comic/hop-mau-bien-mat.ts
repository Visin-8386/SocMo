/**
 * Dữ liệu truyện tranh 3D “Hộp mẫu biến mất” (Tập 1).
 *
 * - Toàn bộ lời kể, thoại, SFX, 3 điều tóm tắt giữ nguyên như bản lật trang cũ
 *   (chỉ tách câu dài của Sóc Mơ thành nhiều bong bóng; sửa một lỗi ngôi nhân vật
 *   ở p6: “Chú khựng lại” → “Em khựng lại” để khớp thái độ tỉnh bơ của bếp trưởng).
 * - Toạ độ tính theo đơn vị BỀ RỘNG TRANG: x ∈ [0, 1], y ∈ [0, 1.35] (trang 1 : 1,35).
 * - Ảnh gốc là 6 panel 4:3 trong public/comic/art. Mỗi trang cắt một vùng `crop`
 *   và đặt vào khung `frame`; `effectiveCrop()` thu hẹp vùng cắt về đúng tỉ lệ khung
 *   theo `focus` để ảnh không bị méo và không bị cắt sai nhân vật. Nhãn trong ảnh gốc
 *   (biển “MẪU LƯU · CẤM ĂN”, “CANH / RAU / THỊT KHO”, “2–8°C”, “SỔ LƯU MẪU”,
 *   “37°C”) sắc nét, đúng chính tả nên được giữ làm chi tiết đạo cụ thật của tranh;
 *   không vẽ thêm prop vector chồng lên làm lệch phong cách.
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
  /** Khung đích trên trang [x, y, w, h] (đơn vị bề rộng trang). */
  frame: [number, number, number, number];
  /** Tâm thu hẹp vùng cắt cho khớp tỉ lệ khung (0..1, mặc định [0.5, 0.5]). */
  focus?: [number, number];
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
  /** Toạ độ miệng người nói trên ảnh nguồn (0..1), để test đuôi bong bóng. */
  mouth?: [number, number];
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

/** Nhãn vật thể được vẽ bằng vector lúc bake (giữ lại cho dữ liệu cũ / Bản chữ). */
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
    alt: "Đêm ở quầy bếp: đèn thả, cửa sổ đêm và ba hộp mẫu lưu canh, rau, thịt kho dưới biển MẪU LƯU · CẤM ĂN; Sóc Mơ chỉ tay dặn dò.",
  },
  2: {
    src: "panel-2",
    alt: "Bình minh trong bếp: Em phụ bếp toát mồ hôi cạnh tủ mát mở, hai hộp canh và rau còn đó, ngăn thịt kho trống với dấu hỏi.",
  },
  3: {
    src: "panel-3",
    alt: "Bếp trưởng ngồi xỉa răng tỉnh bơ giữa bàn ăn, trước mặt là hộp thịt kho rỗng; Sóc Mơ và Em đứng cạnh nhìn sang.",
  },
  4: {
    src: "panel-4",
    alt: "Em mở sổ lưu mẫu trên quầy bếp, nghiêm mặt hỏi; sổ có cột NHIỆT ĐỘ còn để trống.",
  },
 5: {
    src: "panel-5",
    alt: "Bếp trưởng đứng cạnh giá dao, một tay đưa lên, một tay xoa bụng với nét nhấn đỏ và nhãn 37 độ C.",
  },
  6: {
    src: "panel-6",
    alt: "Sóc Mơ đeo kính, đội mũ đầu bếp, nơ đỏ, vẫy tay nhắc người đọc.",
  },
};

export const SPEAKER_NAMES: Record<SpeakerId, string> = {
  soc: "Sóc Mơ",
  em: "Em",
  "bep-truong": "Bếp trưởng",
};

/**
 * Thu hẹp `crop` về đúng tỉ lệ của `frame` (tránh méo ảnh), giữ tâm theo `focus`.
 * Ảnh nguồn 4:3 nên tỉ lệ vật lý của vùng cắt là (cw·4)/(ch·3); khung trang có
 * tỉ lệ w/h (đơn vị x,y cùng quy về bề rộng trang).
 */
export function effectiveCrop(
  crop: [number, number, number, number],
  frameW: number,
  frameH: number,
  focus: [number, number] = [0.5, 0.5],
): [number, number, number, number] {
  const cw = crop[2] - crop[0];
  const ch = crop[3] - crop[1];
  const cropAspect = (cw * 4) / (ch * 3);
  const frameAspect = frameW / frameH;
  if (cropAspect > frameAspect) {
    const nw = Math.min(cw, (frameAspect * ch * 3) / 4);
    const x0 = crop[0] + (cw - nw) * focus[0];
    return [x0, crop[1], x0 + nw, crop[3]];
  }
  const nh = Math.min(ch, (cw * 4) / (3 * frameAspect));
  const y0 = crop[1] + (ch - nh) * focus[1];
  return [crop[0], y0, crop[2], y0 + nh];
}

/** Ánh xạ một điểm trên ảnh nguồn (0..1) sang toạ độ trang qua khung/đã thu hẹp crop. */
export function sourcePointToPage(
  point: [number, number],
  ec: [number, number, number, number],
  frame: [number, number, number, number],
): [number, number] {
  const u = (point[0] - ec[0]) / (ec[2] - ec[0]);
  const v = (point[1] - ec[1]) / (ec[3] - ec[1]);
  return [frame[0] + u * frame[2], frame[1] + v * frame[3]];
}

/** Tranh nền + bong bóng + lời kể của từng trang in. */
export const PAGES: Partial<Record<PageId, PageLayout>> = {
  p1: {
    id: "p1",
    folio: 1,
    side: "right",
    kind: "title",
    alt: "Trang tiêu đề: Hộp mẫu biến mất — Truyện tranh an toàn thực phẩm, Tập 1. Ba nhân vật: Sóc Mơ dẫn truyện, Em phụ bếp, Bếp trưởng người hướng dẫn. Đêm 22 giờ tan ca, ba hộp mẫu lưu phải để đủ 24 tiếng; sáng hôm sau chỉ còn hai hộp.",
  },
  p2: {
    id: "p2",
    folio: 2,
    side: "left",
    kind: "art",
    alt: "Đêm khuya trong bếp: đèn thả vàng, cửa sổ nhìn ra thành phố, biển MẪU LƯU · CẤM ĂN và ba hộp mẫu canh, rau, thịt kho xếp trên quầy.",
    art: {
      panel: 1,
      crop: [0.04, 0.2, 0.615, 0.95],
      frame: [0.07, 0.06, 0.86, 0.76],
      focus: [0.5, 0.52],
    },
    caption: {
      text: "22 giờ, tan ca. Sóc Mơ dặn với theo một câu.",
      x: 0.07,
      y: 0.9,
      w: 0.83,
    },
  },
  p3: {
    id: "p3",
    folio: 3,
    side: "right",
    kind: "art",
    alt: "Cận cảnh Sóc Mơ đeo kính, đội mũ đầu bếp, nơ đỏ, chỉ tay dặn dò.",
    art: {
      panel: 1,
      crop: [0.58, 0.29, 1, 0.92],
      frame: [0.09, 0.06, 0.82, 0.72],
      focus: [0.5, 0.32],
    },
    bubbles: [
      {
        who: "soc",
        text: "Ba hộp này là mẫu lưu đấy.",
        x: 0.13,
        y: 0.82,
        w: 0.74,
        tail: [0.344, 0.596],
        tailAt: 0.5,
        mouth: [0.71, 0.7],
      },
      {
        who: "soc",
        text: "Đủ 24 tiếng mới được dọn, CẤM ĂN nghe chưa!",
        x: 0.09,
        y: 0.985,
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
    alt: "Sáng sớm, Em đứng cạnh tủ mát mở: hai hộp canh và rau còn nguyên, ngăn thịt kho trống có dấu hỏi, nhiệt độ 2–8°C.",
    art: {
      panel: 2,
      crop: [0.16, 0.28, 0.96, 1],
      frame: [0.07, 0.06, 0.86, 0.76],
      focus: [0.42, 0.5],
    },
    caption: {
      text: "Sáng hôm sau, 6 giờ 30. Em mở tủ kiểm tra.",
      x: 0.07,
      y: 0.9,
      w: 0.83,
    },
  },
  p5: {
    id: "p5",
    folio: 5,
    side: "right",
    kind: "art",
    alt: "Cận cảnh Em phụ bếp toát mồ hôi, hai tay chắp trước ngực, vẻ mặt lo lắng.",
    art: {
      panel: 2,
      crop: [0.17, 0.3, 0.47, 0.8],
      frame: [0.1, 0.06, 0.8, 0.72],
      focus: [0.5, 0.35],
    },
    bubbles: [
      {
        who: "em",
        text: "Chú ơi!!! Hộp mẫu thịt kho đâu mất rồi?",
        x: 0.09,
        y: 0.84,
        w: 0.82,
        tail: [0.633, 0.482],
        tailAt: 0.5,
        mouth: [0.37, 0.56],
      },
    ],
  },
  p6: {
    id: "p6",
    folio: 6,
    side: "left",
    kind: "art",
    alt: "Bếp trưởng ngồi xỉa răng tỉnh bơ trước hộp thịt kho rỗng; Sóc Mơ và Em đứng bên cạnh, cửa sổ nhìn ra thành phố lúc mặt trời lên.",
    art: {
      panel: 3,
      crop: [0.04, 0.16, 0.96, 1],
      frame: [0.07, 0.06, 0.86, 0.76],
      focus: [0.38, 0.5],
    },
    caption: {
      text: "Bếp trưởng đang ngồi xỉa răng, tỉnh bơ. Em khựng lại.",
      x: 0.07,
      y: 0.9,
      w: 0.83,
    },
  },
  p7: {
    id: "p7",
    folio: 7,
    side: "right",
    kind: "art",
    alt: "Cận cảnh bếp trưởng ngậm tăm, vẻ mặt tỉnh bơ, bên cạnh hộp thịt kho rỗng.",
    art: {
      panel: 3,
      crop: [0.42, 0.3, 0.95, 1],
      frame: [0.1, 0.06, 0.8, 0.8],
      focus: [0.45, 0.45],
    },
    bubbles: [
      {
        who: "bep-truong",
        text: "…Con cứ ghi là vẫn đang lưu.",
        x: 0.09,
        y: 0.9,
        w: 0.82,
        tail: [0.218, 0.54],
        tailAt: 0.5,
        mouth: [0.5, 0.72],
      },
    ],
  },
  p8: {
    id: "p8",
    folio: 8,
    side: "left",
    kind: "art",
    alt: "Em mở sổ lưu mẫu trên quầy bếp, nghiêm mặt hỏi; sổ có cột NHIỆT ĐỘ còn trống.",
    art: {
      panel: 4,
      crop: [0.18, 0.32, 0.78, 1],
      frame: [0.07, 0.06, 0.86, 0.76],
      focus: [0.55, 0.5],
    },
    caption: {
      text: "Em mở sổ lưu mẫu, nghiêm mặt hỏi.",
      x: 0.07,
      y: 0.9,
      w: 0.83,
    },
  },
  p9: {
    id: "p9",
    folio: 9,
    side: "right",
    kind: "art",
    alt: "Cận cảnh Em nghiêm mặt hỏi chuyện, sổ lưu mẫu mở trước mặt với ô nhiệt độ trống.",
    art: {
      panel: 4,
      crop: [0.28, 0.34, 0.78, 1],
      frame: [0.1, 0.06, 0.8, 0.76],
      focus: [0.45, 0.7],
    },
    bubbles: [
      {
        who: "em",
        text: "Lưu ở đâu ạ? Sổ ghi cả nhiệt độ nữa mà.",
        x: 0.09,
        y: 0.88,
        w: 0.82,
        tail: [0.308, 0.463],
        tailAt: 0.35,
        mouth: [0.41, 0.7],
      },
    ],
  },
  p10: {
    id: "p10",
    folio: 10,
    side: "left",
    kind: "art",
    alt: "Bếp trưởng đứng cạnh giá dao, tay xoa bụng với nét nhấn đỏ và nhãn 37 độ C, im lặng một lúc lâu.",
    art: {
      panel: 5,
      crop: [0.36, 0.3, 0.96, 1],
      frame: [0.07, 0.06, 0.86, 0.76],
      focus: [0.5, 0.5],
    },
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
    alt: "Cận cảnh bếp trưởng mặt hơi ngượng, tay đưa lên cạnh giá dao.",
    art: {
      panel: 5,
      crop: [0.42, 0.3, 0.78, 0.84],
      frame: [0.11, 0.06, 0.78, 0.7],
      focus: [0.5, 0.45],
    },
    /* SFX “Ợ~” vẽ tay lúc bake — tranh gốc đã cắt bỏ phần chữ nướng sẵn. */
    bubbles: [
      {
        who: "bep-truong",
        text: "Ba mươi bảy độ.",
        x: 0.08,
        y: 0.8,
        w: 0.54,
        tail: [0.283, 0.63],
        tailAt: 0.5,
        mouth: [0.5, 0.7],
      },
    ],
    sfx: { text: "Ợ~", x: 0.7, y: 1.06, rot: -0.14, size: 0.19 },
  },
  p12: {
    id: "p12",
    folio: 12,
    side: "left",
    kind: "art",
    alt: "Cận cảnh Sóc Mơ đeo kính, giơ tay nhắc nhở.",
    art: {
      panel: 6,
      crop: [0.2, 0.32, 0.98, 1],
      frame: [0.09, 0.175, 0.82, 0.52],
      focus: [0.3, 0.5],
    },
    caption: {
      text: "Sóc Mơ chốt lại một câu.",
      x: 0.07,
      y: 0.062,
      w: 0.58,
    },
    bubbles: [
      {
        who: "soc",
        text: "Đừng học chú nha!",
        x: 0.1,
        y: 0.7,
        w: 0.64,
        tail: [0.3, 0.664],
        tailAt: 0.5,
        mouth: [0.4, 0.95],
      },
      {
        who: "soc",
        text: "Mẫu lưu phải để tủ mát 2–8°C, ai lại để trong bụng.",
        x: 0.07,
        y: 0.855,
        w: 0.85,
        tail: null,
      },
      {
        who: "soc",
        text: "Mất mẫu thì báo ngay, đừng giấu.",
        x: 0.07,
        y: 1.065,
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
    alt: "Trang tổng kết ba điều Sóc Mơ dặn: giữ mẫu lưu đủ 24 giờ, bảo quản tủ mát 2–8°C, mất mẫu phải báo ngay.",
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
    alt: "Trang lót đầu sách: họa tiết dụng cụ nhà bếp và ô trống “Cuốn truyện của” để em ghi tên, lớp và ngày đọc.",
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
      "Bìa trong và trang tiêu đề. Hộp mẫu biến mất — Tập 1. Nhân vật: Sóc Mơ dẫn truyện, Em phụ bếp, Bếp trưởng người hướng dẫn.",
  },
  {
    id: "s1",
    pages: ["p2", "p3"],
    mood: "night",
    label: "Trang 2–3",
    announce:
      "Trang 2 và 3. 22 giờ, tan ca. Sóc Mơ dặn với theo một câu. Sóc Mơ: Ba hộp này là mẫu lưu đấy. Đủ 24 tiếng mới được dọn, CẤM ĂN nghe chưa!",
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
      "Trang 6 và 7. Bếp trưởng đang ngồi xỉa răng, tỉnh bơ. Em khựng lại. Bếp trưởng: …Con cứ ghi là vẫn đang lưu.",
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
      "Trang 12 và 13. Sóc Mơ chốt lại một câu. Sóc Mơ: Đừng học chú nha! Mẫu lưu phải để tủ mát 2–8°C, ai lại để trong bụng. Mất mẫu thì báo ngay, đừng giấu. Ba điều cần nhớ: " +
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
      name: "Sóc Mơ",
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
    "Đêm đó, 22 giờ tan ca, Sóc Mơ dặn ba hộp mẫu lưu phải để đủ 24 tiếng. Sáng hôm sau, chỉ còn lại hai hộp. Bếp trưởng ngồi tỉnh bơ bảo “vẫn đang lưu” — em có tin không?",
  coverAlt:
    "Bìa truyện Hộp mẫu biến mất: Sóc Mơ đeo kính, đội mũ đầu bếp, đeo nơ đỏ, vẫy tay chào người đọc.",
  rules: RULES,
  endTitle: "Nhớ 3 điều trước khi rời bếp",
  endKicker: "Hết truyện",
  colophon: [
    "Hộp mẫu biến mất — Tập 1",
    "Truyện tranh 3D · Khám phá nghề đầu bếp",
    "Ấn phẩm nội bộ phục vụ học sinh.",
    "Kiến thức trong truyện: giữ mẫu lưu thức ăn đủ 24 giờ; bảo quản trong tủ mát 2–8°C; mất mẫu phải báo ngay, không giấu.",
    "Tham khảo: Quyết định 1246/QĐ-BYT (2017) — Bộ Y tế.",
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

/** Chiều cao ảnh khi đặt trong trang theo bề rộng trang (đơn vị trang), giữ nguyên cho test/cũ. */
export function artCropHeight(crop: [number, number, number, number], pageWidthInPageUnits: number): number {
  const w = (crop[2] - crop[0]) * 4;
  const h = (crop[3] - crop[1]) * 3;
  return (pageWidthInPageUnits * h) / w;
}
