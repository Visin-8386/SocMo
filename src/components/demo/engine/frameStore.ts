/**
 * Kho khung hình cho chế độ chiếu phim: tải ảnh WebP theo thứ tự ưu tiên,
 * giữ bitmap đã giải mã trong FrameLRU (kích thước theo tier) để vẽ tức thì.
 * Chỉ tải cửa sổ quanh vị trí hiện tại + khung "chìa" cho tới khi người dùng
 * thực sự cuộn (setEager) — không kéo cả bộ ảnh ngay khi mở trang.
 *
 * Không phụ thuộc React. Chỉ dùng DOM khi thực sự chạy trong trình duyệt.
 */
import { FrameLRU } from "./lru";
import { CINEMA_TUNING } from "@/data/demo-cuon";

export interface FrameStoreOptions {
  baseUrl: string;
  tier: "hd" | "md" | "sm";
  frameCount: number;
  /** Phiên bản asset: gắn `?v=` vào URL để không trúng cache cũ của service worker/CDN. */
  assetVersion?: number;
  pad?: number;
  concurrency?: number;
  cacheSize?: number;
  keyStep?: number;
  /** Số khung tải ưu tiên quanh vị trí hiện tại trước khi tới khung "chìa". */
  windowBack?: number;
  windowForward?: number;
  /** Có gì đó vừa sẵn sàng (ảnh tải xong / bitmap giải mã xong) → nên vẽ lại. */
  onDirty: () => void;
  /** Quá nhiều khung hỏng → hạ cấp sang chế độ đọc. */
  onFatal: () => void;
}

export interface ResolvedFrame {
  source: CanvasImageSource;
  /** Chỉ số khung thực sự được trả về (có thể là khung chìa gần nhất). */
  frame: number;
  exact: boolean;
}

export interface FrameStoreStats {
  cache: number;
  loaded: number;
  failed: number;
  inFlight: number;
  decoded: number;
  eager: boolean;
}

const STATE_NONE = 0;
const STATE_LOADING = 1;
const STATE_LOADED = 2;
const STATE_FAILED = 3;

type BitmapSource = ImageBitmap | HTMLImageElement;

function closeSource(source: CanvasImageSource): void {
  const maybe = source as { close?: () => void };
  if (typeof maybe.close === "function") maybe.close();
}

export class CinemaFrameStore {
  private readonly opts: Required<FrameStoreOptions>;
  private readonly total: number;
  private readonly state: Uint8Array;
  private readonly images: Array<HTMLImageElement | null>;
  private readonly lru: FrameLRU<CanvasImageSource>;
  private readonly creating = new Set<number>();
  private disposed = false;
  private active = false;
  private eager = false;
  private fatal = false;
  private focus = 0;
  private inFlight = 0;
  private failedCount = 0;
  private decodedCount = 0;

  constructor(options: FrameStoreOptions) {
    this.opts = {
      assetVersion: 1,
      pad: 3,
      concurrency: CINEMA_TUNING.concurrency,
      cacheSize: 16,
      keyStep: CINEMA_TUNING.keyStep,
      windowBack: CINEMA_TUNING.windowBack,
      windowForward: CINEMA_TUNING.windowForward,
      ...options,
    };
    this.total = options.frameCount;
    this.state = new Uint8Array(this.total);
    this.images = new Array<HTMLImageElement | null>(this.total).fill(null);
    this.lru = new FrameLRU<CanvasImageSource>(this.opts.cacheSize, closeSource);
  }

  /** Bắt đầu (hoặc tạm dừng) tải. Gọi khi section gần viewport. */
  setActive(active: boolean): void {
    if (this.disposed) return;
    this.active = active;
    if (active) this.pump();
  }

  /**
   * Bật tải toàn bộ khung (khi người dùng đã thực sự cuộn).
   * Trước đó chỉ tải cửa sổ quanh vị trí hiện tại + các khung "chìa" để nhảy cảnh.
   */
  setEager(eager: boolean): void {
    if (this.disposed || this.eager === eager) return;
    this.eager = eager;
    if (eager) this.pump();
  }

  setFocus(frame: number): void {
    const next = Math.min(this.total - 1, Math.max(0, frame));
    if (next === this.focus) return;
    this.focus = next;
    this.pump();
  }

  /**
   * Lấy nguồn vẽ tốt nhất cho khung `frame`:
   *  - bitmap đúng khung trong LRU;
   *  - nếu chưa có: bitmap gần nhất trong LRU;
   *  - nếu chưa có: ảnh đã tải gần nhất (thường là khung chìa).
   * Đồng thời kích hoạt giải mã bitmap cho khung đúng nếu ảnh đã tải xong.
   */
  resolve(frame: number): ResolvedFrame | null {
    if (this.disposed) return null;
    const target = Math.min(this.total - 1, Math.max(0, frame));
    const exact = this.lru.get(target);
    if (exact !== undefined) return { source: exact, frame: target, exact: true };

    if (this.state[target] === STATE_LOADED) this.ensureBitmap(target);

    // Bitmap gần nhất trong LRU
    let bestKey = -1;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const key of this.lru.keys()) {
      const dist = Math.abs(key - target);
      if (dist < bestDist) {
        bestDist = dist;
        bestKey = key;
      }
    }
    if (bestKey >= 0) {
      const source = this.lru.get(bestKey);
      if (source) return { source, frame: bestKey, exact: false };
    }

    // Ảnh đã tải gần nhất
    const imgFrame = this.nearestLoaded(target);
    if (imgFrame >= 0) {
      const img = this.images[imgFrame];
      if (img) {
        this.ensureBitmap(imgFrame);
        return { source: img, frame: imgFrame, exact: false };
      }
    }
    return null;
  }

  stats(): FrameStoreStats {
    return {
      cache: this.lru.size,
      loaded: this.countState(STATE_LOADED),
      failed: this.failedCount,
      inFlight: this.inFlight,
      decoded: this.decodedCount,
      eager: this.eager,
    };
  }

  dispose(): void {
    this.disposed = true;
    this.active = false;
    this.lru.clear();
    this.creating.clear();
  }

  // ---------------------------------------------------------------- nội bộ

  private urlFor(frame: number): string {
    const base = this.opts.baseUrl.replace(/\/+$/, "");
    return `${base}/${this.opts.tier}/f-${String(frame).padStart(this.opts.pad, "0")}.webp?v=${this.opts.assetVersion}`;
  }

  private countState(want: number): number {
    let n = 0;
    for (let i = 0; i < this.total; i += 1) if (this.state[i] === want) n += 1;
    return n;
  }

  private pump(): void {
    if (this.disposed || !this.active || this.fatal) return;
    while (this.inFlight < this.opts.concurrency) {
      const next = this.pickNext();
      if (next < 0) break;
      this.startLoad(next);
    }
  }

  /**
   * Chưa eager: ưu tiên khung trong cửa sổ quanh focus (gần nhất trước), rồi mới
   * tới các khung "chìa" (keyStep) để có ảnh thay thế khi nhảy xa.
   * Đã eager: khung chìa trước, rồi phủ dần gần focus nhất (ưu tiên phía trước).
   */
  private pickNext(): number {
    if (!this.eager) {
      const lo = Math.max(0, this.focus - this.opts.windowBack);
      const hi = Math.min(this.total - 1, this.focus + this.opts.windowForward);
      let near = -1;
      let nearDist = Number.POSITIVE_INFINITY;
      for (let f = lo; f <= hi; f += 1) {
        if (this.state[f] !== STATE_NONE) continue;
        const dist = Math.abs(f - this.focus);
        if (dist < nearDist) {
          nearDist = dist;
          near = f;
        }
      }
      if (near >= 0) return near;
      for (let f = 0; f < this.total; f += this.opts.keyStep) {
        if (this.state[f] === STATE_NONE) return f;
      }
      return -1;
    }
    for (let f = 0; f < this.total; f += this.opts.keyStep) {
      if (this.state[f] === STATE_NONE) return f;
    }
    let best = -1;
    let bestScore = Number.POSITIVE_INFINITY;
    for (let f = 0; f < this.total; f += 1) {
      if (this.state[f] !== STATE_NONE) continue;
      const score = f >= this.focus ? f - this.focus : (this.focus - f) * 4 + 24;
      if (score < bestScore) {
        bestScore = score;
        best = f;
      }
    }
    return best;
  }

  private startLoad(frame: number): void {
    if (typeof Image === "undefined") {
      this.fail(frame);
      return;
    }
    this.state[frame] = STATE_LOADING;
    this.inFlight += 1;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (this.disposed) return;
      this.inFlight = Math.max(0, this.inFlight - 1);
      if (this.state[frame] === STATE_FAILED) return;
      this.state[frame] = STATE_LOADED;
      this.images[frame] = img;
      // Khung vừa tải xong nằm trong cửa sổ quanh focus → giải mã ngay
      if (Math.abs(frame - this.focus) <= CINEMA_TUNING.windowForward + 4) this.ensureBitmap(frame);
      this.opts.onDirty();
      this.pump();
    };
    img.onerror = () => {
      if (this.disposed) return;
      this.inFlight = Math.max(0, this.inFlight - 1);
      if (this.state[frame] !== STATE_FAILED) this.fail(frame);
    };
    img.src = this.urlFor(frame);
  }

  private fail(frame: number): void {
    this.state[frame] = STATE_FAILED;
    this.failedCount += 1;
    if (this.failedCount > this.total * CINEMA_TUNING.maxFailRatio) {
      if (!this.fatal) {
        this.fatal = true;
        this.opts.onFatal();
      }
      return;
    }
    this.opts.onDirty();
    this.pump();
  }

  private ensureBitmap(frame: number): void {
    if (this.disposed || this.lru.has(frame) || this.creating.has(frame)) return;
    const img = this.images[frame];
    if (!img) return;
    this.creating.add(frame);
    this.makeBitmap(img)
      .then((source) => {
        this.creating.delete(frame);
        if (this.disposed || !source) {
          if (source) closeSource(source);
          return;
        }
        this.decodedCount += 1;
        // Nếu LRU đã có khung này (do một yêu cầu khác vừa xong) thì set() tự đóng bản thừa
        this.lru.set(frame, source, this.focus);
        this.opts.onDirty();
      })
      .catch(() => {
        this.creating.delete(frame);
        if (!this.disposed) this.fail(frame);
      });
  }

  private makeBitmap(img: HTMLImageElement): Promise<BitmapSource | null> {
    if (typeof createImageBitmap === "function") {
      return createImageBitmap(img).catch(() => img);
    }
    return Promise.resolve(img);
  }

  private nearestLoaded(frame: number): number {
    for (let d = 0; d < this.total; d += 1) {
      const left = frame - d;
      if (left >= 0 && this.state[left] === STATE_LOADED) return left;
      const right = frame + d;
      if (d !== 0 && right < this.total && this.state[right] === STATE_LOADED) return right;
    }
    return -1;
  }
}
