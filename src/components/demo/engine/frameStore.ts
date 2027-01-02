/**
 * Kho khung hình cho chế độ chiếu phim: tải WebP theo thứ tự ưu tiên dưới dạng Blob,
 * giải mã thành ImageBitmap sớm quanh vị trí đang hiển thị và giữ trong FrameLRU
 * (kích thước theo tier) để vẽ tức thì.
 *
 * Quan trọng: `createImageBitmap(HTMLImageElement)` chặn main thread ~7–8ms mỗi khung
 * (decode đồng bộ) — đủ để hụt vsync trên màn 144Hz/60Hz và gây cảm giác khựng khi cuộn.
 * Vì vậy khung được tải bằng `fetch` → `Blob` → `createImageBitmap(Blob)`: phần gọi
 * đồng bộ chỉ ~0,1ms, còn decode chạy ngoài main thread; bitmap được giải mã trước
 * vài khung phía trước theo chiều cuộn nên lúc vẽ không phải chờ.
 *
 * Chỉ tải cửa sổ quanh vị trí hiện tại + khung "chìa" cho tới khi người dùng thực sự
 * cuộn (setEager) — không kéo cả bộ ảnh ngay khi mở trang.
 *
 * Không phụ thuộc React. Chỉ dùng DOM khi thực sự chạy trong trình duyệt.
 */
import { FrameLRU } from "./lru";
import { CINEMA_TUNING } from "@/data/demo-cuon";

export interface FrameStoreOptions {
  baseUrl: string;
  tier: "hd" | "md" | "sm";
  frameCount: number;
  /** Bước chỉ số file asset cho mỗi khung runtime (2 = chỉ tải khung thật chẵn f-000, f-002, …). */
  assetFrameStep?: number;
  /** Số khung logic trên một khung tải thật (2 = tier sm dùng 108 khung 12 fps phủ 216 khung logic). */
  frameDivisor?: number;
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
  /** Chỉ số khung thực sự được trả về (có thể là khung gần nhất trong LRU). */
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
  /** Tổng byte ảnh đã tải xong (chỉ dùng cho debug/đo băng thông thực tế). */
  bytes: number;
}

const STATE_NONE = 0;
const STATE_LOADING = 1;
const STATE_LOADED = 2;
const STATE_FAILED = 3;

function closeSource(source: CanvasImageSource): void {
  const maybe = source as { close?: () => void };
  if (typeof maybe.close === "function") maybe.close();
}

export class CinemaFrameStore {
  private readonly opts: Required<FrameStoreOptions>;
  /** Tổng số khung logic (trục p/cảnh, 216). */
  private readonly logicalTotal: number;
  /** Tổng số khung tải thật (logicalTotal / frameDivisor). */
  private readonly total: number;
  private readonly divisor: number;
  private readonly keyStepEffective: number;
  private readonly windowBackEffective: number;
  private readonly windowForwardEffective: number;
  private readonly state: Uint8Array;
  // Blob WebP đã tải (chưa giải mã): giữ suốt phiên cinema để tạo lại bitmap khi bị LRU
  // đuổi. Nén nên nhẹ (~5MB cho md) hơn nhiều so với bitmap đã giải mã.
  private readonly blobs: Array<Blob | null>;
  private readonly lru: FrameLRU<CanvasImageSource>;
  /** URL object cho fallback HTMLImageElement (khi không có createImageBitmap) để thu hồi. */
  private readonly objectUrls = new WeakMap<CanvasImageSource, string>();
  private readonly controllers = new Set<AbortController>();
  private readonly creating = new Set<number>();
  private readonly decodeAhead: number;
  private readonly decodeBehind: number;
  private disposed = false;
  private active = false;
  private eager = false;
  private keyDelayPassed = false;
  private keyTimer: ReturnType<typeof setTimeout> | null = null;
  private fatal = false;
  private focus = 0;
  private demand = 0;
  private direction = 1;
  private inFlight = 0;
  private failedCount = 0;
  private decodedCount = 0;
  private loadedBytes = 0;
  private readonly bitmapFailed = new Set<number>();
  private readonly retryTried = new Set<number>();

  constructor(options: FrameStoreOptions) {
    this.opts = {
      assetVersion: 1,
      assetFrameStep: 1,
      frameDivisor: 1,
      pad: 3,
      concurrency: CINEMA_TUNING.concurrency,
      cacheSize: 16,
      keyStep: CINEMA_TUNING.keyStep,
      windowBack: CINEMA_TUNING.windowBack,
      windowForward: CINEMA_TUNING.windowForward,
      ...options,
    };
    this.logicalTotal = Math.max(1, options.frameCount);
    this.divisor = Math.max(1, Math.floor(this.opts.frameDivisor));
    this.total = Math.ceil(this.logicalTotal / this.divisor);
    this.keyStepEffective = Math.max(1, Math.round(this.opts.keyStep / this.divisor));
    this.windowBackEffective = Math.max(1, Math.round(this.opts.windowBack / this.divisor));
    this.windowForwardEffective = Math.max(1, Math.round(this.opts.windowForward / this.divisor));
    this.state = new Uint8Array(this.total);
    this.blobs = new Array<Blob | null>(this.total).fill(null);
    this.lru = new FrameLRU<CanvasImageSource>(this.opts.cacheSize, (source) => this.releaseSource(source));
    // Cửa sổ giải mã trước/sau quanh vị trí đang hiển thị, vừa trong LRU để bitmap
    // giải mã sớm không đẩy chính khung đang vẽ ra ngoài (hd cache 16 → 8+3+1=12).
    this.decodeAhead = Math.max(4, Math.floor(this.opts.cacheSize / 2));
    this.decodeBehind = Math.max(2, Math.floor(this.opts.cacheSize / 5));
  }

  /** Bắt đầu (hoặc tạm dừng) tải. Gọi khi section gần viewport. */
  setActive(active: boolean): void {
    if (this.disposed) return;
    this.active = active;
    if (active) {
      if (!this.eager && !this.keyDelayPassed && this.keyTimer === null) {
        this.keyTimer = setTimeout(() => {
          this.keyTimer = null;
          if (this.disposed) return;
          this.keyDelayPassed = true;
          this.pump();
        }, CINEMA_TUNING.keyPrefetchDelayMs);
      }
      this.pump();
    } else if (this.keyTimer !== null) {
      clearTimeout(this.keyTimer);
      this.keyTimer = null;
    }
  }

  /**
   * Bật tải toàn bộ khung (khi người dùng đã thực sự cuộn).
   * Trước đó chỉ tải cửa sổ quanh vị trí hiện tại + các khung "chìa" để nhảy cảnh.
   */
  setEager(eager: boolean): void {
    if (this.disposed || this.eager === eager) return;
    this.eager = eager;
    if (eager) {
      this.keyDelayPassed = true;
      if (this.keyTimer !== null) {
        clearTimeout(this.keyTimer);
        this.keyTimer = null;
      }
      this.pump();
    }
  }

  /**
   * Người dùng chủ động bật lại cinema sau khi store đã hạ cấp vì lỗi khung:
   * xóa trạng thái fatal, đặt lại các khung hỏng để tải lại từ đầu.
   */
  retryAll(): void {
    if (this.disposed || !this.fatal) return;
    this.fatal = false;
    this.failedCount = 0;
    this.retryTried.clear();
    for (let i = 0; i < this.total; i += 1) {
      if (this.state[i] === STATE_FAILED) {
        this.state[i] = STATE_NONE;
        this.blobs[i] = null;
      }
    }
    this.pump();
  }

  setFocus(frame: number): void {
    const next = Math.min(this.total - 1, Math.max(0, Math.floor(frame / this.divisor)));
    if (next === this.focus) return;
    if (next > this.focus) this.direction = 1;
    else if (next < this.focus) this.direction = -1;
    this.focus = next;
    this.pump();
  }

  /**
   * Lấy nguồn vẽ tốt nhất cho khung `frame`:
   *  - bitmap đúng khung trong LRU;
   *  - nếu chưa có: bitmap gần nhất trong LRU (vừa giải mã xong trong lúc chờ);
   *  - đồng thời kích hoạt giải mã trước cửa sổ quanh vị trí đang hiển thị.
   */
  resolve(frame: number, advanceDemand = true): ResolvedFrame | null {
    if (this.disposed) return null;
    const logicalFrame = Math.min(this.logicalTotal - 1, Math.max(0, frame));
    const target = Math.min(this.total - 1, Math.max(0, Math.floor(logicalFrame / this.divisor)));
    if (advanceDemand) {
      if (target > this.demand) this.direction = 1;
      else if (target < this.demand) this.direction = -1;
      this.demand = target;
      this.ensureAround(target);
    }
    const exact = this.lru.get(target);
    if (exact !== undefined) return { source: exact, frame: logicalFrame, exact: true };

    // Bitmap gần nhất trong LRU (không dùng HTMLImageElement: drawImage ảnh chưa decode
    // có thể kéo decode đồng bộ vào đúng nhịp vẽ → hụt vsync).
    const nearLru = this.nearestLru(target);
    if (nearLru) {
      return {
        source: nearLru.source,
        frame: Math.min(this.logicalTotal - 1, nearLru.frame * this.divisor),
        exact: false,
      };
    }
    return null;
  }

  private nearestLru(frame: number): { source: CanvasImageSource; frame: number; dist: number } | null {
    let bestKey = -1;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const key of this.lru.keys()) {
      const dist = Math.abs(key - frame);
      if (dist < bestDist) {
        bestDist = dist;
        bestKey = key;
      }
    }
    if (bestKey < 0) return null;
    const source = this.lru.get(bestKey);
    return source ? { source, frame: bestKey, dist: bestDist } : null;
  }

  stats(): FrameStoreStats {
    return {
      cache: this.lru.size,
      loaded: this.countState(STATE_LOADED),
      failed: this.failedCount,
      inFlight: this.inFlight,
      decoded: this.decodedCount,
      eager: this.eager,
      bytes: this.loadedBytes,
    };
  }

  dispose(): void {
    this.disposed = true;
    this.active = false;
    if (this.keyTimer !== null) {
      clearTimeout(this.keyTimer);
      this.keyTimer = null;
    }
    for (const controller of this.controllers) controller.abort();
    this.controllers.clear();
    this.lru.clear();
    this.creating.clear();
    this.bitmapFailed.clear();
    this.retryTried.clear();
    this.blobs.fill(null);
  }

  // ---------------------------------------------------------------- nội bộ

  private releaseSource(source: CanvasImageSource): void {
    const url = this.objectUrls.get(source);
    if (url && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
      URL.revokeObjectURL(url);
      this.objectUrls.delete(source);
    }
    closeSource(source);
  }

  private urlFor(frame: number): string {
    const base = this.opts.baseUrl.replace(/\/+$/, "");
    const assetIndex = frame * this.opts.assetFrameStep * this.divisor;
    return `${base}/${this.opts.tier}/f-${String(assetIndex).padStart(this.opts.pad, "0")}.webp?v=${this.opts.assetVersion}`;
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
   * Chưa eager: ưu tiên khung trong cửa sổ quanh focus (phía trước theo chiều cuộn
   * dài hơn phía sau), rồi mới tới các khung "chìa" (keyStep) để có ảnh thay thế khi nhảy xa.
   * Đã eager: khung gần focus nhất trước (theo chiều cuộn), rồi phủ dần ra — không tải
   * khung chìa khắp phim trước những khung ngay trước mắt người xem.
   */
  private pickNext(): number {
    // Khung hỏng tạm thời (rớt một request) gần focus: thử lại đúng một lần.
    for (let d = 0; d <= 4; d += 1) {
      const candidates = d === 0 ? [this.focus] : [this.focus + d, this.focus - d];
      for (const f of candidates) {
        if (f >= 0 && f < this.total && this.state[f] === STATE_FAILED && !this.retryTried.has(f)) {
          this.retryTried.add(f);
          this.state[f] = STATE_NONE;
          return f;
        }
      }
    }
    if (!this.eager) {
      const back = this.direction > 0 ? this.windowBackEffective : this.windowForwardEffective;
      const fwd = this.direction > 0 ? this.windowForwardEffective : this.windowBackEffective;
      const lo = Math.max(0, this.focus - back);
      const hi = Math.min(this.total - 1, this.focus + fwd);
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
      if (!this.keyDelayPassed) return -1;
      for (let f = 0; f < this.total; f += this.keyStepEffective) {
        if (this.state[f] === STATE_NONE) return f;
      }
      return -1;
    }
    // Eager: khung trên đoạn demand→focus trước (chắc chắn sẽ hiện trong vài nhịp tới),
    // rồi ưu tiên HẾT phía trước theo chiều cuộn (lookahead), chỉ tải phía sau khi phía
    // trước đã có đủ. Xen kẽ trước/sau như bản cũ làm mất một nửa băng thông vào các khung
    // đã cuộn qua, khiến khung sắp tới không kịp về khi cuộn nhanh trên mạng chậm.
    {
      const dir = this.focus >= this.demand ? 1 : -1;
      for (let f = this.demand; dir > 0 ? f <= this.focus : f >= this.focus; f += dir) {
        if (this.state[f] === STATE_NONE) return f;
      }
    }
    for (let d = 1; d < this.total; d += 1) {
      const ahead = this.focus + this.direction * d;
      if (ahead >= 0 && ahead < this.total && this.state[ahead] === STATE_NONE) return ahead;
    }
    for (let d = 1; d < this.total; d += 1) {
      const behind = this.focus - this.direction * d;
      if (behind >= 0 && behind < this.total && this.state[behind] === STATE_NONE) return behind;
    }
    return -1;
  }

  private startLoad(frame: number): void {
    if (typeof fetch !== "function" || typeof AbortController !== "function") {
      // Không qua fail() ở đây: fail() gọi pump() → startLoad() → đệ quy vô hạn.
      this.state[frame] = STATE_FAILED;
      this.failedCount += 1;
      if (this.failedCount > this.total * CINEMA_TUNING.maxFailRatio && !this.fatal) {
        this.fatal = true;
        this.opts.onFatal();
      }
      return;
    }
    this.state[frame] = STATE_LOADING;
    this.inFlight += 1;
    const controller = new AbortController();
    this.controllers.add(controller);
    const settle = () => {
      this.controllers.delete(controller);
      this.inFlight = Math.max(0, this.inFlight - 1);
    };
    // Trong giai đoạn nạp nền trước khi người dùng cuộn, xếp khung sau HTML/JS/CSS/font
    // để hydration và khung vẽ đầu không bị cạnh tranh băng thông; khi đã eager (đang cuộn)
    // dùng độ ưu tiên bình thường để bám tay nhanh nhất.
    const init: RequestInit & { priority?: "low" | "high" | "auto" } = {
      signal: controller.signal,
    };
    if (!this.eager) init.priority = "low";
    fetch(this.urlFor(frame), init)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (this.disposed) return;
        settle();
        if (this.state[frame] === STATE_FAILED) return;
        this.state[frame] = STATE_LOADED;
        this.blobs[frame] = blob;
        this.loadedBytes += blob.size;
        // Blob đã có quanh vị trí đang hiển thị → giải mã bitmap ngay (không chặn main thread).
        const rel = (frame - this.demand) * this.direction;
        if (rel >= -this.decodeBehind && rel <= this.decodeAhead) this.ensureAround(this.demand);
        this.opts.onDirty();
        this.pump();
      })
      .catch(() => {
        if (this.disposed || controller.signal.aborted) return;
        settle();
        if (this.state[frame] === STATE_FAILED) return;
        this.fail(frame);
      });
  }

  private fail(frame: number): void {
    this.state[frame] = STATE_FAILED;
    // Thử lại (retryTried) hỏng lần hai không tính thêm vào tỉ lệ lỗi lãng phí.
    if (!this.retryTried.has(frame)) this.failedCount += 1;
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

  /**
   * Giải mã bitmap cho cửa sổ quanh `frame`: khung đang hiển thị trước, rồi lần lượt
   * các khung phía trước theo chiều cuộn (xa dần), rồi vài khung phía sau. Giới hạn
   * số tác vụ đồng thời bằng `concurrency`; xong một khung sẽ gọi lại để lấp đầy cửa sổ.
   */
  private ensureAround(frame: number): void {
    if (this.disposed) return;
    this.tryDecode(frame);
    const maxD = Math.max(this.decodeAhead, this.decodeBehind);
    for (let d = 1; d <= maxD; d += 1) {
      if (d <= this.decodeAhead) this.tryDecode(frame + this.direction * d);
      if (d <= this.decodeBehind) this.tryDecode(frame - this.direction * d);
    }
    // Mạng chậm: blob đã tải có thể tụt ra ngoài cửa sổ giải mã (ví dụ cuộn nhanh hơn
    // tốc độ tải), khiến LRU toàn khung cũ và hình đứng rồi nhảy cóc khi khung mới về.
    // Khi cửa sổ quanh vị trí hiện tại trống hoàn toàn, giải mã nốt khung đã tải gần nhất
    // (mỗi lúc một khung) để hình bám sát vị trí cuộn nhất có thể.
    if (this.creating.size > 0) return;
    const lo = Math.max(0, frame - this.decodeBehind);
    const hi = Math.min(this.total - 1, frame + this.decodeAhead);
    for (let f = lo; f <= hi; f += 1) {
      if (this.lru.has(f) || this.state[f] === STATE_LOADED || this.creating.has(f)) return;
    }
    let lruDist = Number.POSITIVE_INFINITY;
    for (const key of this.lru.keys()) {
      const dist = Math.abs(key - frame);
      if (dist < lruDist) lruDist = dist;
    }
    let best = -1;
    let bestDist = lruDist;
    for (let f = 0; f < this.total; f += 1) {
      if (this.state[f] !== STATE_LOADED || !this.blobs[f]) continue;
      if (this.lru.has(f) || this.creating.has(f) || this.bitmapFailed.has(f)) continue;
      const dist = Math.abs(f - frame);
      if (dist < bestDist) {
        bestDist = dist;
        best = f;
      }
    }
    if (best >= 0) this.tryDecode(best);
  }

  private tryDecode(frame: number): void {
    if (frame < 0 || frame >= this.total) return;
    if (this.creating.size >= this.opts.concurrency) return;
    if (this.lru.has(frame) || this.creating.has(frame) || this.bitmapFailed.has(frame)) return;
    if (this.state[frame] !== STATE_LOADED || !this.blobs[frame]) return;
    this.ensureBitmap(frame);
  }

  private ensureBitmap(frame: number): void {
    if (this.disposed || this.lru.has(frame) || this.creating.has(frame) || this.bitmapFailed.has(frame)) return;
    const blob = this.blobs[frame];
    if (!blob) return;
    this.creating.add(frame);
    let pending: Promise<CanvasImageSource | null>;
    try {
      pending = this.makeBitmap(blob);
    } catch {
      this.creating.delete(frame);
      this.bitmapFailed.add(frame);
      if (!this.disposed) this.opts.onDirty();
      return;
    }
    pending
      .then((source) => {
        this.creating.delete(frame);
        if (this.disposed || !source) {
          if (source) this.releaseSource(source);
          else this.bitmapFailed.add(frame);
          return;
        }
        // Nếu LRU đã có khung này (do một yêu cầu khác vừa xong) thì set() tự đóng bản thừa
        // và bản mới không được tính là decoded.
        const isNew = !this.lru.has(frame);
        // Đuổi khung xa vị trí đang hiển thị (demand) nhất — không lấy focus dự đoán
        // phía trước, nếu không các khung đang/ sắp hiện ngay trước mắt bị đẩy khỏi LRU.
        this.lru.set(frame, source, this.demand);
        if (isNew) this.decodedCount += 1;
        // Vừa xong một khung → lấp tiếp cửa sổ giải mã trước nếu còn thiếu.
        this.ensureAround(this.demand);
        this.opts.onDirty();
      })
      .catch(() => {
        this.creating.delete(frame);
        // Không giải mã được bitmap: đánh dấu để không thử lại vô hạn.
        this.bitmapFailed.add(frame);
        if (!this.disposed) this.opts.onDirty();
      });
  }

  private makeBitmap(blob: Blob): Promise<CanvasImageSource | null> {
    if (typeof createImageBitmap === "function") {
      // Blob: phần đồng bộ ~0,1ms, decode thật chạy ngoài main thread (khác hẳn
      // createImageBitmap(HTMLImageElement) chặn ~7–8ms). Nếu trình duyệt không hỗ trợ
      // Blob/WebP thì rơi xuống HTMLImageElement từ object URL.
      return createImageBitmap(blob).catch(() => this.makeImageFallback(blob));
    }
    return this.makeImageFallback(blob);
  }

  private makeImageFallback(blob: Blob): Promise<CanvasImageSource | null> {
    if (typeof Image === "undefined" || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
      return Promise.resolve(null);
    }
    const url = URL.createObjectURL(blob);
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        this.objectUrls.set(img, url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    });
  }
}
