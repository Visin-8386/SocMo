import type { Rect } from "./soc-planner";

/**
 * Hình học trang được đo MỘT LẦN theo toạ độ tài liệu rồi cache.
 * Khi lập kế hoạch chỉ cần trừ scrollY — không đụng DOM trong khung cuộn.
 * Phần tử fixed/sticky lưu nguyên toạ độ viewport (không trừ scrollY).
 */
export interface DocEntry {
  l: number;
  t: number;
  r: number;
  b: number;
  weight: number;
  fixed: boolean;
}

const TEXT_SELECTOR = "h1,h2,h3,h4,h5,h6,p,li,dt,dd,label,span,figcaption,blockquote,td,th,summary";
const INTERACTIVE_SELECTOR = "button,a,input,textarea,select,iframe,[role='button'],[aria-live]";
const MEDIA_SELECTOR = "img,svg,canvas,video";

function isFixedViewport(el: Element): boolean {
  let node: Element | null = el;
  while (node && node !== document.body) {
    const pos = getComputedStyle(node).position;
    if (pos === "fixed" || pos === "sticky") return true;
    node = node.parentElement;
  }
  return false;
}

function skip(el: Element, exclude: Element | null): boolean {
  if (exclude?.contains(el)) return true;
  if (el.closest("header, .sr-only, [aria-hidden='true'], .sky-cloud-layer")) return true;
  // Bỏ nội dung ẩn (dialog chưa mở, tab không active…)
  return getComputedStyle(el).display === "none" || getComputedStyle(el).visibility === "hidden";
}

/** Đo từng dòng chữ thật của chính phần tử (không lặp lại chữ của phần tử con). */
function textLineRects(el: Element): DOMRectList | DOMRect[] {
  const range = document.createRange();
  const rects: DOMRect[] = [];
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
    range.selectNodeContents(node);
    for (const r of Array.from(range.getClientRects())) {
      if (r.width > 2 && r.height > 3) rects.push(r);
    }
  }
  return rects;
}

export function collectGeometry(exclude: Element | null): DocEntry[] {
  const sy = window.scrollY;
  const entries: DocEntry[] = [];
  const push = (r: DOMRect | Rect, weight: number, fixed: boolean) => {
    const t = "top" in r ? r.top : r[1];
    const b = "bottom" in r ? r.bottom : r[3];
    const l = "left" in r ? r.left : r[0];
    const right = "right" in r ? r.right : r[2];
    if (right - l <= 0 || b - t <= 0) return;
    entries.push({
      l,
      r: right,
      t: fixed ? t : t + sy,
      b: fixed ? b : b + sy,
      weight,
      fixed,
    });
  };

  const interactives = document.querySelectorAll(INTERACTIVE_SELECTOR);
  interactives.forEach((el) => {
    if (skip(el, exclude)) return;
    const fixed = isFixedViewport(el);
    push(el.getBoundingClientRect(), 3, fixed);
  });

  const texts = document.querySelectorAll(TEXT_SELECTOR);
  texts.forEach((el) => {
    if (skip(el, exclude)) return;
    const tag = el.tagName.toLowerCase();
    const weight = tag === "h1" || tag === "h2" || tag === "h3" ? 2 : 1;
    const fixed = isFixedViewport(el);
    for (const r of textLineRects(el)) push(r, weight, fixed);
  });

  const media = document.querySelectorAll(MEDIA_SELECTOR);
  media.forEach((el) => {
    if (skip(el, exclude)) return;
    const r = el.getBoundingClientRect();
    if (Math.max(r.width, r.height) < 48) return;
    push(r, 0.5, isFixedViewport(el));
  });

  return entries;
}

/** Chuyển cache toạ độ tài liệu sang toạ độ viewport tại thời điểm lập kế hoạch. */
export function toViewportRects(
  entries: readonly DocEntry[],
  scrollY: number,
  extra: readonly Rect[] = [],
): Rect[] {
  const out: Rect[] = [];
  for (const e of entries) {
    const t = e.fixed ? e.t : e.t - scrollY;
    const b = e.fixed ? e.b : e.b - scrollY;
    out.push([e.l, t, e.r, b, e.weight]);
  }
  for (const r of extra) out.push(r);
  return out;
}
