/**
 * Tờ giấy lật của "Hộp mẫu biến mất" dùng chung engine LeafThrough với
 * "Chiếc thớt vạn năng" (truyện 2): giấy phồng ở gáy, nếp gập nghiêng theo
 * điểm cầm, rung nhẹ khác biệt mỗi lượt, nhấc khi rê chuột và bóng đổ khi lật.
 *
 * `LeafThroughObject` được đặt nằm trên mặt bàn của sân khấu hiện có, còn các
 * texture trang (đã bake chữ/bong bóng) được truyền dưới dạng THREE.Texture cố
 * định để vẽ lại tại chỗ mà không dựng lại sách.
 */
import * as THREE from "three";
import { LeafThroughObject } from "leafthrough";
import { PAGE_H, PAGE_W } from "@/data/comic/hop-mau-bien-mat";

export interface LeafPageTexture {
  /** Thứ tự trang đọc: cover, e1, p1, p2, …, p16, e2 (19 mặt = 10 lá). */
  pages: THREE.Texture[];
}

export interface LeafBookOptions extends LeafPageTexture {
  renderer: THREE.WebGLRenderer;
  camera: THREE.Camera;
  domElement: HTMLElement;
  reducedMotion: boolean;
  /** Cần vẽ lại một khung hình (input/hiệu ứng của LeafThrough). */
  onChange: () => void;
}

export interface LeafActiveTurn {
  leaf: number;
  from: 0 | 1;
  p: number;
  kind: "auto" | "drag" | "spring" | "debug";
}

export interface LeafBookHandle {
  root: THREE.Group;
  next(): boolean;
  prev(): boolean;
  jumpTo(position: number): void;
  get position(): number;
  get turning(): boolean;
  /** Tiến độ lượt lật đang chạy (dùng cho âm thanh / debug), null khi đứng yên. */
  activeTurn(): LeafActiveTurn | null;
  /** Đóng băng một tờ ở tiến độ p để chụp ảnh kiểm thử (debug). */
  snapTurn(p: number): void;
  /** Giữ tiến độ đã snap qua các khung hình tiếp theo. */
  holdSnap(): void;
  setReducedMotion(value: boolean): void;
  tick(now: number): boolean;
  dispose(): void;
}

/** Trục đèn chính của sân khấu đổi sang toạ độ cục bộ của tạp chí (đã nằm ngang). */
const SUN_POSITION: [number, number, number] = [-1.2, -1.7, 2.9];

/**
 * Chất liệu giấy: giữ nguyên chuyển động & độ phồng của LeafThrough như truyện 2,
 * nhưng chỉnh thông số bề mặt cho khớp sân khấu đèn mạnh của truyện 1 để chữ không bị
 * phản xạ làm mờ:
 * - `wrinkles: 0`: camera nghiêng của truyện 1 biến nếp nhăn gáy thành vết khuyết mép trang.
 * - `roughness: 0.86, inkGloss: 0`: giấy nhám, mực không bóng loáng dưới đèn điểm mạnh.
 * - `metalness: 0.17`: giữ độ đậm của mực tương đương bản sách cũ.
 * - `showThrough: 0`: không trộn mực mặt sau làm giảm tương phản mặt trước.
 */
const PAPER = {
  backColor: "#fffaf0",
  grainStrength: 0.06,
  showThrough: 0,
  inkGloss: 0,
  roughness: 0.86,
  metalness: 0.17,
  wrinkles: 0,
};

function motion(reducedMotion: boolean) {
  return { reducedMotion } as const;
}

/** Truy cập engine nội bộ chỉ cho hook gỡ lỗi (__comicDebug). */
interface InternalEngine {
  current: number;
  sheets: Array<{ progress: number; direction: number; directionSmooth: number; curve: { arc: number; angleDeg: number }; curveTarget: { arc: number; angleDeg: number } }>;
  flights: Array<{ index: number; from: number; to: number; direction: number }>;
  drag: { index: number; forward: boolean; progress: number } | null;
  dirty: boolean;
  applyUniforms(sheet: InternalEngine["sheets"][number]): void;
  jumpTo(position: number): void;
  wake(): void;
}

function internalEngine(magazine: LeafThroughObject): InternalEngine | null {
  return ((magazine as unknown as { view?: { engine?: InternalEngine } }).view?.engine) ?? null;
}

export function createLeafBook(options: LeafBookOptions): LeafBookHandle {
  const { renderer, camera, domElement, pages, reducedMotion, onChange } = options;
  let lastPosition = 0;
  let snap: { leaf: number; from: 0 | 1; p: number } | null = null;

  const magazine = new LeafThroughObject(
    { renderer, camera, domElement },
    {
      pages,
      layout: "spread",
      pageAspect: PAGE_H / PAGE_W,
      loop: false,
      preload: Infinity,
      paper: PAPER,
      lighting: {
        shadows: true,
        sun: { position: SUN_POSITION },
      },
      motion: motion(reducedMotion),
      // Bàn phím do ComicBook / ComicEngine điều khiển để giữ đúng focus scope.
      interaction: { keyboard: false },
      onPageChange: (detail) => {
        // LeafThrough đổi vị trí ngay khi bắt đầu lật; engine chỉ áp dụng sau khi lật xong.
        lastPosition = Math.ceil((detail.visiblePages[0] ?? 0) / 2);
      },
    },
  );

  // Nằm ngang trên mặt bàn: trục y của trang (-PAGE_H/2..+PAGE_H/2) → ∓z thế giới,
  // mặt trước (+z cục bộ) ngước lên +y thế giới. Không dịch z để vùng nhận kéo/chạm
  // khớp đúng hình chiếu của trang trên bàn.
  magazine.rotation.x = -Math.PI / 2;
  magazine.position.set(0, 0.004, 0);
  magazine.addEventListener("change", onChange);

  const holdSnap = () => {
    if (!snap) return;
    const engine = internalEngine(magazine);
    const sheet = engine?.sheets[snap.leaf];
    if (!sheet) return;
    sheet.progress = snap.p;
    sheet.direction = snap.from === 0 ? 1 : -1;
    sheet.curve.arc = sheet.curveTarget.arc;
    sheet.curve.angleDeg = sheet.curveTarget.angleDeg;
    engine!.applyUniforms(sheet);
    engine!.dirty = true;
  };

  return {
    root: magazine,
    next: () => {
      snap = null;
      return magazine.next();
    },
    prev: () => {
      snap = null;
      return magazine.prev();
    },
    jumpTo: (position: number) => {
      snap = null;
      const pos = Math.min(Math.max(0, Math.round(position)), Math.ceil(magazine.pageCount / 2));
      // goTo nhận số trang (0-based), spread position = ceil(page/2):
      // position 0 → trang 0; position k ≥ 1 → trang 2k−1.
      magazine.goTo(pos === 0 ? 0 : 2 * pos - 1);
      lastPosition = pos;
    },
    get position() {
      return lastPosition;
    },
    get turning() {
      return snap !== null || magazine.turning;
    },
    activeTurn(): LeafActiveTurn | null {
      if (snap) return { ...snap, kind: "debug" };
      const engine = internalEngine(magazine);
      if (!engine) return null;
      if (engine.drag) {
        const d = engine.drag;
        return {
          leaf: d.index,
          from: d.forward ? 0 : 1,
          p: d.progress,
          kind: "drag",
        };
      }
      const f = engine.flights[0];
      if (!f) return null;
      const sheet = engine.sheets[f.index];
      return {
        leaf: f.index,
        from: f.direction > 0 ? 0 : 1,
        p: sheet?.progress ?? (f.from + f.to) / 2,
        kind: "auto",
      };
    },
    snapTurn: (p: number) => {
      const engine = internalEngine(magazine);
      if (!engine) return;
      if (!(p > 0 && p < 1)) {
        snap = null;
        engine.jumpTo(engine.current);
        return;
      }
      const leaf = Math.min(engine.current, engine.sheets.length - 1);
      const sheet = engine.sheets[leaf];
      if (!sheet) return;
      engine.flights.length = 0;
      engine.drag = null;
      engine.current = leaf;
      sheet.progress = p;
      sheet.direction = sheet.directionSmooth = 1;
      sheet.curve.arc = sheet.curveTarget.arc;
      sheet.curve.angleDeg = sheet.curveTarget.angleDeg;
      engine.applyUniforms(sheet);
      engine.wake();
      snap = { leaf, from: 0, p };
    },
    holdSnap,
    setReducedMotion: (value: boolean) => {
      magazine.update({ motion: motion(value) });
    },
    tick: (now: number) => {
      const moved = magazine.tick(now);
      holdSnap();
      return moved || snap !== null;
    },
    dispose: () => {
      magazine.removeEventListener("change", onChange);
      magazine.dispose();
    },
  };
}
