import { describe, expect, it } from "vitest";
import { PAGES, PAGE_H, SPEAKER_NAMES, type PageId } from "@/data/comic/hop-mau-bien-mat";
import { approxMeasure, layoutBubble, placeBubbleBox, wrapText } from "./balloons";
import { auditLetteringLayout } from "./bakePage";
import { FALLBACK_FONTS } from "./fonts";

const BAKE_WIDTHS = [960, 1152, 1536];

describe("wrapText", () => {
  it("không làm mất chữ và mọi dòng ≤ bề rộng tối đa (trừ khi một từ quá dài bị cắt ký tự)", () => {
    const font = "600 30px sans-serif";
    const text = "Mẫu lưu phải để tủ mát 2–8°C, ai lại để trong bụng.";
    for (const maxW of [110, 180, 260, 420]) {
      const lines = wrapText(text, font, maxW, approxMeasure);
      expect(lines.length).toBeGreaterThan(0);
      const joined = lines.join(" ").replace(/\s+/g, " ").trim();
      expect(joined).toBe(text.replace(/\s+/g, " ").trim());
      for (const line of lines) {
        if (!line.includes(" ")) {
          expect(approxMeasure(line, font)).toBeLessThanOrEqual(maxW + 1e-6);
        }
      }
    }
  });

  it("cắt từ quá dài theo ký tự thay vì tràn", () => {
    const font = "600 20px sans-serif";
    const lines = wrapText("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", font, 80, approxMeasure);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) expect(approxMeasure(line, font)).toBeLessThanOrEqual(80);
  });

  it("trả về một dòng rỗng cho chuỗi rỗng", () => {
    expect(wrapText("   ", "600 20px sans-serif", 100, approxMeasure)).toEqual([""]);
  });
});

describe("layout bong bóng trên mọi trang và mọi bề rộng bake", () => {
  const bubblePages = (Object.keys(PAGES) as PageId[]).filter(
    (id) => (PAGES[id]?.bubbles?.length ?? 0) > 0 || Boolean(PAGES[id]?.caption),
  );

  it("có trang chữ để kiểm tra", () => {
    expect(bubblePages.length).toBeGreaterThanOrEqual(10);
    expect(bubblePages.some((id) => (PAGES[id]?.bubbles?.length ?? 0) > 0)).toBe(true);
    expect(bubblePages.some((id) => Boolean(PAGES[id]?.caption))).toBe(true);
  });

  for (const W of BAKE_WIDTHS) {
    it(`W=${W}: caption và bong bóng nằm trong vùng an toàn, không tràn và không chồng nhau`, () => {
      const pageH = PAGE_H * W;
      const bodyPx = 0.036 * W;
      const namePx = 0.0255 * W;
      const lineH = bodyPx * 1.32;
      const padX = 0.031 * W;
      const padY = 0.029 * W;
      const vertical = 0.06 * W;

      for (const id of bubblePages) {
        const page = PAGES[id]!;
        // Vùng an toàn: gáy 8% bề rộng trang, lề ngoài 7%, trên/dưới 6%.
        const safe =
          page.side === "left"
            ? { left: 0.07 * W, right: 0.08 * W, top: vertical, bottom: vertical }
            : { left: 0.08 * W, right: 0.07 * W, top: vertical, bottom: vertical };
        const boxes: Array<{ x: number; y: number; w: number; h: number }> = [];
        if (page.caption) {
          // Hộp caption: cùng công thức với drawCaption (kiểm tra cả lời kể lẫn bong bóng).
          const cap = page.caption;
          const font = `600 ${0.0335 * W}px sans-serif`;
          const capPadX = 0.03 * W;
          const capPadY = 0.025 * W;
          const lineHeight = 0.0335 * W * 1.34;
          const lines = wrapText(cap.text, font, cap.w * W - capPadX * 2, approxMeasure);
          const capBox = {
            x: cap.x * W,
            y: cap.y * W,
            w: cap.w * W,
            h: Math.ceil(capPadY * 2 + lines.length * lineHeight),
          };
          expect(capBox.x, `${id} caption left`).toBeGreaterThanOrEqual(safe.left - 1e-6);
          expect(capBox.y, `${id} caption top`).toBeGreaterThanOrEqual(safe.top - 1e-6);
          expect(capBox.x + capBox.w, `${id} caption right`).toBeLessThanOrEqual(W - safe.right + 1e-6);
          expect(capBox.y + capBox.h, `${id} caption bottom`).toBeLessThanOrEqual(pageH - safe.bottom + 1e-6);
          expect(capBox.y).toBeLessThan(pageH * 0.82);
          boxes.push(capBox);
        }
        for (const bubble of page.bubbles ?? []) {
          const maxW = bubble.w * W;
          const bl = layoutBubble(
            {
              name: SPEAKER_NAMES[bubble.who],
              text: bubble.text,
              maxWidth: maxW,
              fontSize: bodyPx,
              nameFontSize: namePx,
              lineHeight: lineH,
              padX,
              padY,
              minWidth: 0.24 * W,
              fontFamily: "sans-serif",
              textWeight: 600,
              nameWeight: 800,
            },
            approxMeasure,
          );
          expect(bl.width, `${id} width`).toBeLessThanOrEqual(maxW + 1e-6);
          expect(bl.width).toBeGreaterThanOrEqual(0.24 * W - 1e-6);
          expect(bl.lines.length).toBeGreaterThan(0);
          const slotX = bubble.x * W + (maxW - bl.width) / 2;
          const box = placeBubbleBox(bl, slotX, bubble.y * W, safe, W, pageH);
          expect(box.x).toBeGreaterThanOrEqual(safe.left - 1e-6);
          expect(box.y).toBeGreaterThanOrEqual(safe.top - 1e-6);
          expect(box.x + box.w, `${id} right`).toBeLessThanOrEqual(W - safe.right + 1e-6);
          expect(box.y + box.h, `${id} bottom`).toBeLessThanOrEqual(pageH - safe.bottom + 1e-6);
          // Chừa chỗ cho số folio ở góc dưới (0.05 * W từ đáy trở lên) và lề trên.
          expect(box.y).toBeLessThan(pageH * 0.82);
          for (const other of boxes) {
            const overlapX = Math.min(box.x + box.w, other.x + other.w) - Math.max(box.x, other.x);
            const overlapY = Math.min(box.y + box.h, other.y + other.h) - Math.max(box.y, other.y);
            const overlaps = overlapX > 1 && overlapY > 1;
            expect(overlaps, `${id}: hộp chữ chồng nhau (${JSON.stringify(box)} vs ${JSON.stringify(other)})`).toBe(false);
          }
          boxes.push(box);
        }
      }
    });
  }
});

describe("auditLetteringLayout", () => {
  for (const W of BAKE_WIDTHS) {
    it(`W=${W}: không báo lỗi với bộ đo xấp xỉ`, () => {
      expect(auditLetteringLayout(W, FALLBACK_FONTS, approxMeasure)).toEqual([]);
    });
  }

  it("phát hiện tràn/chồng khi bộ đo rộng gấp ba", () => {
    const wide = (text: string, font: string) => approxMeasure(text, font) * 3;
    const issues = auditLetteringLayout(960, FALLBACK_FONTS, wide);
    expect(issues.length).toBeGreaterThan(0);
    expect(issues.some((issue) => issue.kind === "safe-area" || issue.kind === "overlap" || issue.kind === "bubble")).toBe(true);
  });
});
