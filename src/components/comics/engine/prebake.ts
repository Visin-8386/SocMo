/**
 * Lập kế hoạch bake trước (prebake) texture cho bộ đệm LRU của engine.
 * Hàm thuần, không đụng DOM/Three — dùng chung với unit test.
 *
 * Nguyên tắc:
 * - Chỉ chọn các trang sao cho tổng số trang được ghim + trang cần cho lượt tới
 *   không vượt quá `residentPages`, tránh việc bake trước đẩy chính trang sắp dùng
 *   ra khỏi cache (nhất là tier low/mid chỉ giữ 4 trang).
 * - Ưu tiên lượt lật tới (phía trước) và trang lộ ra sau lượt đó; lượt lùi chỉ
 *   được bake khi còn chỗ trống.
 */
import type { PageId } from "@/data/comic/hop-mau-bien-mat";

export interface PrebakePlanInput {
  /** Số lá đã nằm bên trái ở trạng thái nghỉ (0 = bìa đóng). */
  restTurned: number;
  /** Lá đang lật (nếu có) — các trang của lá này được ghim cùng trạng thái nghỉ. */
  activeLeaf: number | null;
  /** Số trang tối đa giữ trong cache texture của tier hiện tại. */
  residentPages: number;
  /** Tổng số lá có thể lật (SHEET_COUNT + 1). */
  totalTurns: number;
  /** Các trang đã có texture trong cache. */
  cached: Iterable<PageId>;
  restPages: (turned: number) => PageId[];
  turnPages: (leaf: number) => PageId[];
}

function uniquePush(target: PageId[], seen: Set<PageId>, ids: readonly PageId[]): void {
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    target.push(id);
  }
}

export function planPrebake(input: PrebakePlanInput): PageId[] {
  const { restTurned, activeLeaf, residentPages, totalTurns, cached, restPages, turnPages } = input;

  const pinned = new Set<PageId>(restPages(restTurned));
  if (activeLeaf != null) {
    for (const id of turnPages(activeLeaf)) pinned.add(id);
  }
  if (pinned.size >= residentPages) return [];

  const forward: PageId[] = [];
  const forwardSeen = new Set<PageId>();
  const backward: PageId[] = [];
  const backwardSeen = new Set<PageId>();

  if (restTurned === 0) {
    // Mở bìa (lá 0) rồi sang spread đầu tiên (lá 1).
    uniquePush(forward, forwardSeen, turnPages(0));
    uniquePush(forward, forwardSeen, restPages(1));
    uniquePush(forward, forwardSeen, turnPages(1));
    uniquePush(forward, forwardSeen, restPages(2));
  } else {
    if (restTurned < totalTurns) {
      uniquePush(forward, forwardSeen, turnPages(restTurned));
      uniquePush(forward, forwardSeen, restPages(restTurned + 1));
    }
    uniquePush(backward, backwardSeen, turnPages(restTurned - 1));
    uniquePush(backward, backwardSeen, restPages(restTurned - 1));
  }

  // Chọn "tổng thể" các trang sẽ nằm trong cache: ghim → lượt tới → lượt lùi,
  // dừng khi đủ residentPages. Trang đã cache vẫn chiếm chỗ trong tổng thể.
  const selected = new Set<PageId>(pinned);
  const order: PageId[] = [];
  for (const list of [forward, backward]) {
    for (const id of list) {
      if (selected.has(id)) continue;
      if (selected.size >= residentPages) break;
      selected.add(id);
      order.push(id);
    }
  }

  const have = new Set<PageId>(cached);
  return order.filter((id) => !have.has(id));
}
