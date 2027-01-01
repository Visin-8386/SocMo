import { describe, expect, it } from "vitest";
import {
  END_RULES,
  PAGES,
  PAGE_H,
  PANELS,
  PRINTED_PAGES,
  SHEET_COUNT,
  SPEAKER_NAMES,
  SPREADS,
  STORY,
  TOTAL_TURNS,
  artCropHeight,
  effectiveCrop,
  folioLabelForSpread,
  pageAnnouncementForPage,
  pageIdsForSpread,
  pageLabelForPage,
  spreadIndexForTurned,
  type PageId,
  type PanelId,
} from "./hop-mau-bien-mat";

const PRINTED: PageId[] = Array.from({ length: 16 }, (_, i) => `p${i + 1}` as PageId);

describe("dữ liệu truyện Hộp mẫu biến mất", () => {
  it("có đủ 16 trang in, 9 spread và 9 lượt lật", () => {
    expect(PRINTED_PAGES).toBe(16);
    expect(SHEET_COUNT).toBe(8);
    expect(TOTAL_TURNS).toBe(9);
    expect(PAGE_H).toBe(1.35);
    expect(SPREADS).toHaveLength(9);
    for (const id of PRINTED) expect(PAGES[id]).toBeDefined();
    expect(PAGES.e1).toBeDefined();
    expect(PAGES.e2).toBeDefined();
  });

  it("trình tự spread phủ đúng e1, p1..p16, e2 không trùng sót", () => {
    const expected = ["e1", "p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9", "p10", "p11", "p12", "p13", "p14", "p15", "p16", "e2"];
    const seen = SPREADS.flatMap((s) => s.pages);
    expect(seen).toEqual(expected);
    expect(new Set(seen).size).toBe(18);
    for (let k = 0; k < SPREADS.length; k++) {
      expect(pageIdsForSpread(k)).toEqual(SPREADS[k].pages);
    }
    // Trang trái luôn ở nửa trái, trang phải ở nửa phải.
    for (const s of SPREADS) {
      const [l, r] = s.pages;
      expect(PAGES[l]?.side ?? (l === "e2" ? "right" : "left")).toBe("left");
      expect(PAGES[r]?.side ?? (r === "e2" ? "right" : "left")).toBe("right");
    }
  });

  it("số folio khớp p1..p16", () => {
    PRINTED.forEach((id, i) => {
      expect(PAGES[id]?.folio).toBe(i + 1);
    });
    expect(PAGES.p13?.kind).toBe("rules");
    expect(PAGES.p14?.kind).toBe("end");
    expect(PAGES.p15?.kind).toBe("colophon");
    expect(PAGES.p16?.kind).toBe("notes");
    expect(PAGES.p1?.kind).toBe("title");
  });

  it("nhãn folio và ánh xạ turned → spread", () => {
    expect(folioLabelForSpread(-1)).toBe("Bìa");
    expect(folioLabelForSpread(0)).toBe("Trang 1 / 16");
    expect(folioLabelForSpread(1)).toBe("Trang 2–3 / 16");
    expect(folioLabelForSpread(8)).toBe("Trang 16 / 16");
    expect(SPREADS.map((_, i) => spreadIndexForTurned(i + 1))).toEqual([...Array(9).keys()]);
    expect(spreadIndexForTurned(0)).toBe(-1);
  });

  it("mọi bong bóng thoại ngắn gọn (≤ 18 từ) và có tên người nói", () => {
    let bubbleCount = 0;
    for (const id of Object.keys(PAGES) as PageId[]) {
      const page = PAGES[id]!;
      for (const b of page.bubbles ?? []) {
        bubbleCount++;
        expect(SPEAKER_NAMES[b.who]).toBeTruthy();
        const words = b.text.trim().split(/\s+/).filter(Boolean);
        expect(words.length, `${id}: ${b.text}`).toBeLessThanOrEqual(18);
        expect(b.text.trim().length).toBeGreaterThan(0);
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.w).toBeLessThanOrEqual(1.0001);
      }
    }
    expect(bubbleCount).toBeGreaterThanOrEqual(8);
  });

  it("art dùng đúng 6 panel, crop và khung nằm trong trang, không méo ảnh", () => {
    const used = new Set<PanelId>();
    for (const id of PRINTED) {
      const page = PAGES[id]!;
      if (!page.art) continue;
      const a = page.art;
      used.add(a.panel);
      expect(PANELS[a.panel]).toBeDefined();
      expect(a.crop[0]).toBeGreaterThanOrEqual(0);
      expect(a.crop[1]).toBeGreaterThanOrEqual(0);
      expect(a.crop[2]).toBeLessThanOrEqual(1);
      expect(a.crop[3]).toBeLessThanOrEqual(1);
      expect(a.crop[2] - a.crop[0]).toBeGreaterThan(0.2);
      expect(a.crop[3] - a.crop[1]).toBeGreaterThan(0.2);
      const [x, y, w, h] = a.frame;
      expect(w).toBeGreaterThan(0.5);
      expect(h).toBeGreaterThan(0.5);
      expect(x).toBeGreaterThanOrEqual(0.04);
      expect(y).toBeGreaterThanOrEqual(0.04);
      expect(x + w).toBeLessThanOrEqual(0.96);
      expect(y + h).toBeLessThanOrEqual(1.2);
      // effectiveCrop phải giữ đúng tỉ lệ khung (ảnh nguồn 4:3, trang 1:1,35).
      const ec = effectiveCrop(a.crop, w, h, a.focus);
      expect(ec[0]).toBeGreaterThanOrEqual(a.crop[0] - 1e-6);
      expect(ec[1]).toBeGreaterThanOrEqual(a.crop[1] - 1e-6);
      expect(ec[2]).toBeLessThanOrEqual(a.crop[2] + 1e-6);
      expect(ec[3]).toBeLessThanOrEqual(a.crop[3] + 1e-6);
      const cropAspect = ((ec[2] - ec[0]) * 4) / ((ec[3] - ec[1]) * 3);
      expect(cropAspect).toBeCloseTo(w / h, 3);
      // Giữ nguyên hàm cũ để đối chiếu độ cao tự nhiên khi cần.
      expect(artCropHeight(a.crop, w)).toBeGreaterThan(0);
    }
    expect([...used].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("đuôi bong bóng luôn hướng đúng miệng người nói", () => {
    let checked = 0;
    for (const id of PRINTED) {
      const page = PAGES[id]!;
      if (!page.art) continue;
      const ec = effectiveCrop(page.art.crop, page.art.frame[2], page.art.frame[3], page.art.focus);
      for (const b of page.bubbles ?? []) {
        if (!b.mouth || !b.tail) continue;
        checked++;
        const u = (b.mouth[0] - ec[0]) / (ec[2] - ec[0]);
        const v = (b.mouth[1] - ec[1]) / (ec[3] - ec[1]);
        const mouthX = page.art.frame[0] + u * page.art.frame[2];
        const mouthY = page.art.frame[1] + v * page.art.frame[3];
        const dist = Math.hypot(b.tail[0] - mouthX, b.tail[1] - mouthY);
        expect(dist, `${id}: đuôi lệch miệng ${dist.toFixed(3)}`).toBeLessThan(0.02);
      }
    }
    expect(checked).toBeGreaterThanOrEqual(6);
  });

  it("giữ nguyên dữ kiện an toàn thực phẩm, không thêm số liệu lạ", () => {
    expect(END_RULES).toEqual([
      "Giữ mẫu lưu đủ 24 giờ.",
      "Bảo quản trong tủ mát 2–8°C.",
      "Mất mẫu phải báo ngay, không giấu.",
    ]);
    const allText: string[] = [];
    const visit = (v: unknown) => {
      if (typeof v === "string") allText.push(v);
      else if (Array.isArray(v)) v.forEach(visit);
      else if (v && typeof v === "object") Object.values(v).forEach(visit);
    };
    // Bỏ dòng colophon khỏi phạm vi quét số liệu truyện vì đó là trích dẫn số hiệu văn bản.
    visit({ PAGES, SPREADS, STORY: { ...STORY, colophon: [] } });
    const joined = allText.join("\n");
    expect(joined).toContain("24 giờ");
    expect(joined).toContain("2–8°C");
    expect(joined).toContain("Ba điều");
    expect(joined).toContain("22 giờ");
    expect(joined).toContain("6 giờ 30");
    expect(joined).toContain("Ba mươi bảy độ");
    // Các con số chỉ thuộc phạm vi truyện (số trang, giờ, nhiệt độ, số điều), không có lương/tiền.
    const nums = (joined.match(/\b\d+([.,]\d+)?\b/g) ?? []).map((x) => Number(x.replace(",", ".")));
    expect(nums.length).toBeGreaterThan(5);
    for (const n of nums) {
      expect(Number.isFinite(n)).toBe(true);
      expect(n).toBeLessThanOrEqual(37);
      expect(n).toBeGreaterThanOrEqual(1);
    }
    expect(joined).not.toMatch(/lương|USD|VND|triệu|nghìn/i);
    expect(STORY.colophon.join(" ")).toContain("Quyết định 1246/QĐ-BYT");
  });

  it("chế độ một trang có nhãn và lời đọc riêng cho đúng trang đang hiện", () => {
    expect(pageLabelForPage("cover")).toBe("Bìa");
    expect(pageLabelForPage("e1")).toBe("Bìa trong");
    expect(pageLabelForPage("e2")).toBe("Trang lót cuối");
    for (const id of PRINTED) {
      expect(pageLabelForPage(id), id).toMatch(/^Trang \d+ \/ 16$/);
    }
    expect(pageLabelForPage("p1")).toBe("Trang 1 / 16");
    expect(pageLabelForPage("p2")).toBe("Trang 2 / 16");
    expect(pageLabelForPage("p16")).toBe("Trang 16 / 16");

    // Lời đọc một trang chỉ chứa nội dung của trang đó, giữ nguyên văn lời kể/thoại.
    for (const id of PRINTED) {
      const page = PAGES[id]!;
      const announce = pageAnnouncementForPage(id);
      expect(announce, id).toContain(`Trang ${page.folio}.`);
      if (page.caption) expect(announce, id).toContain(page.caption.text);
      for (const b of page.bubbles ?? []) {
        expect(announce, id).toContain(`${SPEAKER_NAMES[b.who]}: ${b.text}`);
      }
      if (page.sfx) expect(announce, id).toContain(page.sfx.text);
      if (!page.caption && !(page.bubbles?.length ?? 0) && !page.sfx) {
        expect(announce, id).toContain(page.alt);
      }
    }
    const p2 = pageAnnouncementForPage("p2");
    const p3 = pageAnnouncementForPage("p3");
    expect(p2).toContain("22 giờ, tan ca. Sóc Mơ dặn với theo một câu.");
    expect(p2).not.toContain("Ba hộp này là mẫu lưu đấy.");
    expect(p3).toContain("Sóc Mơ: Ba hộp này là mẫu lưu đấy.");
    expect(p3).not.toContain("22 giờ, tan ca.");
    expect(pageAnnouncementForPage("p13")).toContain("24 giờ");
    expect(pageAnnouncementForPage("e1")).toBe(PAGES.e1!.alt);
    expect(pageAnnouncementForPage("e2")).toBe(PAGES.e2!.alt);
  });

  it("lời kể không mâu thuẫn ngôi nhân vật và blurb nhất quán", () => {
    const p6 = PAGES.p6!.caption!.text;
    expect(p6).not.toContain("Chú khựng lại");
    expect(p6).toContain("Em khựng lại");
    expect(SPREADS[3].announce).toContain("Em khựng lại");
    expect(STORY.blurb).toContain("22 giờ tan ca");
    expect(STORY.blurb).toContain("vẫn đang lưu");
    expect(STORY.coverAlt).not.toContain("ba hộp mẫu");
    expect(PAGES.e1!.alt).toContain("ô trống");
  });

  it("story có đủ trường cho bìa, trang tiêu đề, kết, ghi chú xuất bản", () => {
    expect(STORY.title).toBe("Hộp mẫu biến mất");
    expect(STORY.cast).toHaveLength(3);
    expect(STORY.colophon[0]).toContain("Hộp mẫu biến mất");
    expect(STORY.notesPrompts).toHaveLength(3);
    expect(STORY.coverAlt.length).toBeGreaterThan(20);
    for (const s of SPREADS) {
      expect(s.announce.length).toBeGreaterThan(10);
      expect(s.label.length).toBeGreaterThan(2);
    }
  });
});
