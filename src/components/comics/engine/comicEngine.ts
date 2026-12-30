/**
 * Engine sách tranh 3D: WebGLRenderer + scene (bàn bếp, đèn, sách) + máy trạng thái lật trang,
 * bộ đệm texture LRU có bake lười, kéo thả bằng con trỏ, bàn phím (qua handle), âm thanh giấy
 * tuỳ chọn, tự hạ tier và đường lui khi mất WebGL context.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  SPREADS,
  TOTAL_TURNS,
  SHEET_COUNT,
  folioLabelForSpread,
  pageAnnouncementForPage,
  pageIdsForSpread,
  pageLabelForPage,
  type Mood,
  type PageId,
  type PanelId,
} from "@/data/comic/hop-mau-bien-mat";
import {
  auditLetteringLayout,
  bakeCoverBase,
  bakeCoverFoil,
  bakePage,
  makeMeasure,
  type ArtImage,
  type ArtLookup,
  type LetteringIssue,
} from "../lettering/bakePage";
import { loadComicFonts, type FontFamilies } from "../lettering/fonts";
import {
  TIERS,
  artUrl,
  downgradeTier,
  readStoredTier,
  resolveInitialTier,
  storeTier,
  type Tier,
  type TierConfig,
} from "./tiers";
import { createStage, type StageHandle } from "./stage";
import {
  createBook,
  restPages,
  turnPages,
  type ActiveTurn,
  type BookHandle,
  type BookSurfaceId,
} from "./book";
import { CameraRig, type CameraRegion } from "./camera";
import { planPrebake } from "./prebake";
import {
  autoTurnProgress,
  clamp01,
  isSpringSettled,
  shouldCommitRelease,
  stepSpring,
  SPRING_COVER,
  SPRING_PAPER,
  type SpringState,
} from "./turn";
import { createPaperSound, type PaperSound } from "./audio";

export type DisplayMode = "spread" | "narrow";
export type FocusSide = "left" | "right";

export interface ComicEngineState {
  /** Số lá đã nằm bên trái ở trạng thái nghỉ: 0 = bìa đóng, 1..9 = spread 0..8. */
  turned: number;
  /** -1 khi bìa đóng, 0..8 là chỉ số spread. */
  spread: number;
  mode: DisplayMode;
  side: FocusSide;
  page: PageId;
  label: string;
  announce: string;
  progress: number;
  canPrev: boolean;
  canNext: boolean;
  isTurning: boolean;
  mood: Mood;
  tier: Tier;
  soundEnabled: boolean;
  reducedMotion: boolean;
}

export interface ComicStats {
  frames: number;
  p50Ms: number;
  p95Ms: number;
  fps: number;
  drawCalls: number;
  triangles: number;
  textures: number;
  geometries: number;
  programs: number;
  lastRenderMs: number;
}

export interface ComicDebug {
  state: ComicEngineState;
  spread: number;
  page: PageId;
  progress: number;
  tier: Tier;
  mode: DisplayMode;
  restTurned: number;
  active: { leaf: number; from: 0 | 1; p: number; kind: string } | null;
  /** Camera còn đang lia tới vùng đích hay đã đứng yên. */
  cameraMoving: boolean;
  renderInfo: {
    calls: number;
    triangles: number;
    textures: number;
    geometries: number;
    programs: number;
  };
  stats: () => ComicStats;
  /** Các trang đang giữ trong cache texture (để kiểm thử rò rỉ/đuổi nhầm). */
  textureIds: () => PageId[];
  /** Lỗi bake trang (nếu có) - trang lỗi sẽ hiện giấy trắng. */
  textureErrors: () => Partial<Record<PageId, string>>;
  /** Kiểm tra hộp caption/bong bóng bằng metrics canvas thật ở cả 3 cỡ bake. */
  auditLettering: () => { widths: number[]; issues: LetteringIssue[] };
  snapTurn: (p: number) => void;
  goToSpread: (spread: number) => void;
  setTier: (tier: Tier) => Promise<void>;
  simulateContextLoss: () => boolean;
  restoreContext: () => boolean;
}

export interface ComicEngineOptions {
  container: HTMLElement;
  basePath?: string;
  tier?: Tier;
  allowDowngrade?: boolean;
  soundEnabled?: boolean;
  exposeDebug?: boolean;
  onState?: (state: ComicEngineState) => void;
  onReady?: () => void;
  onContextLost?: () => void;
}

export interface ComicEngineHandle {
  readonly canvas: HTMLCanvasElement;
  next(): void;
  prev(): void;
  openCover(): void;
  restart(): void;
  goToSpread(spread: number): void;
  setSoundEnabled(on: boolean): void;
  setReducedMotion(value: boolean): void;
  setTier(tier: Tier): Promise<void>;
  resize(): void;
  getState(): ComicEngineState;
  getDebug(): ComicDebug;
  dispose(): void;
}

export class ComicWebGLError extends Error {
  code = "webgl-unavailable" as const;
  constructor(message = "Trình duyệt không hỗ trợ WebGL") {
    super(message);
    this.name = "ComicWebGLError";
  }
}

const NARROW_MIN_ASPECT = 1.15;
const COVER_REGION: CameraRegion = { cx: 0.5, halfW: 0.64, halfD: 0.82 };
const SPREAD_REGION: CameraRegion = { cx: 0, halfW: 1.05, halfD: 0.7 };
const TURN_PULLBACK_REGION: CameraRegion = { cx: 0, halfW: 1.12, halfD: 0.92 };
const AUDIO_TURN_MS = 660;
const AUDIO_COVER_MS = 900;

function narrowPageRegion(cx: number): CameraRegion {
  return { cx, halfW: 0.54, halfD: 0.7, limitX: 0.94, limitTop: 0.84, limitBottom: -0.68 };
}

function clampNumber(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function readGpuRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext): string {
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (ext) return String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? "");
    return String(gl.getParameter(gl.RENDERER) ?? "");
  } catch {
    return "";
  }
}

type LiveKind = "auto" | "drag" | "spring" | "debug";

interface LiveTurn {
  leaf: number;
  from: 0 | 1;
  forward: boolean;
  p: number;
  kind: LiveKind;
  target: number;
  startP: number;
  elapsedMs: number;
  durationMs: number;
  spring: SpringState | null;
  velocity: number;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  startT: number;
  lastX: number;
  lastT: number;
  lastP: number;
  forward: boolean;
  moved: boolean;
  rejected: boolean;
  vel: number;
  side: "left" | "right";
}

function emptyDrag(): DragState {
  return {
    pointerId: -1,
    startX: 0,
    startY: 0,
    startT: 0,
    lastX: 0,
    lastT: 0,
    lastP: 0,
    forward: true,
    moved: false,
    rejected: false,
    vel: 0,
    side: "right",
  };
}

export async function createComicEngine(options: ComicEngineOptions): Promise<ComicEngineHandle> {
  const container = options.container;
  const basePath = (options.basePath ?? "").replace(/\/+$/, "");

  /* ----------------------------- WebGL renderer ----------------------------- */
  const canvas = document.createElement("canvas");
  canvas.className = "comic-canvas";
  canvas.style.touchAction = "pan-y";
  canvas.style.userSelect = "none";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Sách truyện tranh 3D “Hộp mẫu biến mất”");
  container.appendChild(canvas);

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch (err) {
    canvas.remove();
    throw new ComicWebGLError(err instanceof Error ? err.message : undefined);
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const gl = renderer.getContext();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  let width = Math.max(1, container.clientWidth || 640);
  let height = Math.max(1, container.clientHeight || 420);
  const aspect0 = width / height;
  const cameraRig = new CameraRig(aspect0);

  // Môi trường PBR nhẹ dựng từ phòng mẫu của three (không tải HDR ngoài).
  let envRT: THREE.WebGLRenderTarget | null = null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    envRT = pmrem.fromScene(room, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.42;
    room.dispose?.();
    pmrem.dispose();
  } catch {
    /* Thiếu PMREM vẫn render được bằng đèn trực tiếp. */
  }

  /* ------------------------------ trạng thái nền ------------------------------ */
  const rmQuery = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  let reducedMotion = rmQuery?.matches ?? false;
  let soundEnabled = options.soundEnabled ?? false;
  let allowDowngrade = options.allowDowngrade ?? true;

  let tier: Tier;
  let tierCfg: TierConfig;
  const overrideTier = options.tier;
  let storedTier: ReturnType<typeof readStoredTier> = null;
  try {
    storedTier = readStoredTier(typeof window !== "undefined" ? window.sessionStorage : null);
  } catch {
    storedTier = null;
  }
  if (overrideTier) {
    tier = overrideTier;
  } else if (storedTier) {
    tier = storedTier;
  } else {
    const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || Boolean(rmQuery && window.matchMedia("(pointer: coarse)").matches);
    tier = resolveInitialTier({
      mobile,
      hardwareConcurrency: navigator.hardwareConcurrency,
      deviceMemory: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
      gpuRenderer: readGpuRenderer(gl),
      reducedMotion,
    });
  }
  tierCfg = TIERS[tier];

  let built = false;
  let disposed = false;
  let stage: StageHandle | null = null;
  let book: BookHandle | null = null;

  let restTurned = 0;
  let focusSide: FocusSide = "right";
  let mode: DisplayMode = aspect0 >= NARROW_MIN_ASPECT ? "spread" : "narrow";
  let active: LiveTurn | null = null;
  let queued: "next" | "prev" | null = null;
  let drag = emptyDrag();

  let pointerX = 0;
  let pointerY = 0;

  let visible = true;
  let docVisible = typeof document !== "undefined" ? !document.hidden : true;
  let rafId = 0;
  let lastFrameTime = 0;
  let timeSec = 0;
  let needsRender = true;
  let lastRenderAt = 0;
  let lastRenderMs = 0;
  let contextLost = false;
  let restoreTimer = 0;

  const renderInfo = { calls: 0, triangles: 0, textures: 0, geometries: 0, programs: 0 };
  const frameTimes: number[] = [];
  const turnFrames: number[] = [];
  let totalFrames = 0;

  let fonts: FontFamilies | null = null;
  const artImages = new Map<PanelId, ArtImage>();
  const artCache = new Map<string, Promise<HTMLImageElement | null>>();
  let loadedArtWidth = 0;
  const audio: PaperSound = createPaperSound();

  /* ----------------------------- texture cache LRU ----------------------------- */
  interface CacheEntry {
    tex: THREE.CanvasTexture;
    lastUsed: number;
  }
  const texCache = new Map<PageId, CacheEntry>();
  let useCounter = 0;
  const prebakeQueue: PageId[] = [];
  let prebakeTimer = 0;

  const lookupArt: ArtLookup = (panel) => artImages.get(panel) ?? null;

  function pinnedPages(): Set<PageId> {
    const set = new Set<PageId>();
    for (const p of restPages(restTurned)) set.add(p);
    if (active) {
      for (const p of turnPages(active.leaf)) set.add(p);
    }
    return set;
  }

  function paintPageCanvas(id: PageId): HTMLCanvasElement {
    const widthPx = tierCfg.bakeWidth;
    if (!fonts) throw new Error("Font chưa sẵn sàng");
    if (id === "cover") {
      const base = bakeCoverBase({ width: widthPx, fonts, art: lookupArt });
      const ctx = base.getContext("2d");
      if (ctx) {
        const foil = bakeCoverFoil({ width: widthPx, fonts });
        ctx.drawImage(foil, 0, 0);
      }
      return base;
    }
    return bakePage(id, { width: widthPx, fonts, art: lookupArt });
  }

  function disposeEntry(entry: CacheEntry): void {
    entry.tex.dispose();
  }

  function evictIfNeeded(): void {
    const pinned = pinnedPages();
    while (texCache.size > tierCfg.residentPages) {
      let oldestId: PageId | null = null;
      let oldest = Infinity;
      for (const [id, entry] of texCache) {
        if (pinned.has(id)) continue;
        if (entry.lastUsed < oldest) {
          oldest = entry.lastUsed;
          oldestId = id;
        }
      }
      if (!oldestId) break;
      const entry = texCache.get(oldestId);
      if (entry) disposeEntry(entry);
      texCache.delete(oldestId);
    }
  }

  function ensureTextureNow(id: PageId): THREE.CanvasTexture {
    const existing = texCache.get(id);
    if (existing) {
      existing.lastUsed = ++useCounter;
      return existing.tex;
    }
    const canvasEl = paintPageCanvas(id);
    const tex = new THREE.CanvasTexture(canvasEl);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = Math.min(tierCfg.maxAnisotropy, maxAniso);
    tex.needsUpdate = true;
    texCache.set(id, { tex, lastUsed: ++useCounter });
    evictIfNeeded();
    return tex;
  }

  const textureErrors: Partial<Record<PageId, string>> = {};

  function resolveTexture(surface: BookSurfaceId): THREE.Texture | null {
    if (surface === "back-cover") return null;
    try {
      const tex = ensureTextureNow(surface);
      delete textureErrors[surface];
      return tex;
    } catch (err) {
      textureErrors[surface] = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
      return null;
    }
  }

  function clearTextures(): void {
    for (const entry of texCache.values()) disposeEntry(entry);
    texCache.clear();
    prebakeQueue.length = 0;
    if (prebakeTimer) {
      window.clearTimeout(prebakeTimer);
      prebakeTimer = 0;
    }
  }

  /* ------------------------------- nạp ảnh/font ------------------------------- */
  function loadPanelImage(panel: PanelId, artWidth: 1600 | 900): Promise<HTMLImageElement | null> {
    const key = `${panel}:${artWidth}`;
    const cached = artCache.get(key);
    if (cached) return cached;
    const promise = new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.decoding = "async";
      let settled = false;
      const fail = () => {
        if (settled) return;
        settled = true;
        // Không giữ promise lỗi trong cache để lần "Thử lại"/đổi tier có thể tải lại ảnh.
        artCache.delete(key);
        resolve(null);
      };
      const settle = () => {
        if (settled) return;
        if (img.naturalWidth > 0) {
          settled = true;
          resolve(img);
        } else {
          fail();
        }
      };
      img.onload = () => {
        if (typeof img.decode === "function") {
          img.decode().then(settle, settle);
        } else {
          settle();
        }
      };
      img.onerror = fail;
      img.src = artUrl(panel, artWidth === 1600 ? "high" : "low", basePath);
    });
    artCache.set(key, promise);
    return promise;
  }

  async function loadArtForWidth(artWidth: 1600 | 900): Promise<void> {
    if (loadedArtWidth === artWidth && artImages.size === 6) return;
    const panels: PanelId[] = [1, 2, 3, 4, 5, 6];
    const imgs = await Promise.all(panels.map((p) => loadPanelImage(p, artWidth)));
    let loaded = 0;
    const next = new Map<PanelId, ArtImage>();
    panels.forEach((panel, i) => {
      const img = imgs[i];
      if (img && img.naturalWidth > 0) {
        next.set(panel, { source: img, width: img.naturalWidth, height: img.naturalHeight });
        loaded++;
      }
    });
    if (loaded > 0) {
      artImages.clear();
      for (const [panel, image] of next) artImages.set(panel, image);
    }
    // Chỉ đánh dấu đã nạp đủ khi cả 6 panel thành công; thiếu panel thì lần sau tải lại phần thiếu.
    loadedArtWidth = loaded === panels.length ? artWidth : 0;
  }

  /* --------------------------------- cảnh --------------------------------- */
  function normalizeSide(): void {
    if (restTurned === 0) {
      focusSide = "right";
    } else if (restTurned === 1) {
      focusSide = "right";
    } else if (restTurned === TOTAL_TURNS) {
      focusSide = "left";
    }
  }

  function computeMood(): Mood {
    let t = restTurned;
    if (active) {
      if (active.forward) {
        t = active.p > 0.45 ? Math.min(TOTAL_TURNS, restTurned + 1) : restTurned;
      } else {
        t = active.p < 0.55 ? Math.max(0, restTurned - 1) : restTurned;
      }
    }
    return t === 0 ? "cover" : SPREADS[t - 1].mood;
  }

  let currentMood: Mood | "" = "";

  function updateMood(immediate: boolean): void {
    if (!stage) return;
    const m = computeMood();
    if (immediate || m !== currentMood) {
      currentMood = m;
      stage.applyMood(m, immediate);
    }
  }

  function targetRegion(): CameraRegion {
    if (active && active.leaf === 0 && active.from === 1) return COVER_REGION;
    if (mode === "narrow") {
      if (active) return TURN_PULLBACK_REGION;
      if (restTurned === 0) return COVER_REGION;
      return narrowPageRegion(focusSide === "left" ? -0.5 : 0.5);
    }
    if (restTurned === 0 && !active) return COVER_REGION;
    if (active) return TURN_PULLBACK_REGION;
    return SPREAD_REGION;
  }

  function updateCameraTarget(immediate: boolean): void {
    cameraRig.setRegion(targetRegion(), immediate);
  }

  function activeToBook(): ActiveTurn | null {
    if (!active) return null;
    return { leaf: active.leaf, from: active.from, p: active.p, velocity: active.velocity };
  }

  function buildScene(): void {
    stage = createStage(scene, tierCfg, reducedMotion);
    book = createBook(resolveTexture, tierCfg);
    scene.add(book.root);
    const ids = new Set<PageId>(restPages(restTurned));
    if (active) for (const p of turnPages(active.leaf)) ids.add(p);
    for (const id of ids) resolveTexture(id);
    currentMood = "";
    updateMood(true);
    updateCameraTarget(true);
    book.apply(restTurned, activeToBook());
    built = true;
  }

  function disposeScene(): void {
    if (book) {
      scene.remove(book.root);
      book.dispose();
      book = null;
    }
    if (stage) {
      stage.dispose();
      stage = null;
    }
    clearTextures();
    built = false;
  }

  function applyRendererTier(): void {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tierCfg.dprCap));
    renderer.shadowMap.enabled = true;
  }

  function applySize(force = false): void {
    const w = Math.max(1, Math.round(container.clientWidth || width));
    const h = Math.max(1, Math.round(container.clientHeight || height));
    if (!force && w === width && h === height) return;
    width = w;
    height = h;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    const newMode: DisplayMode = aspect >= NARROW_MIN_ASPECT ? "spread" : "narrow";
    if (newMode !== mode) {
      mode = newMode;
      if (mode === "narrow") {
        focusSide = restTurned === 9 ? "left" : "right";
      }
    }
    cameraRig.resize(aspect, true);
    updateCameraTarget(true);
    emitState();
    invalidate();
  }

  /* ----------------------------- trạng thái công khai ----------------------------- */
  function computeState(): ComicEngineState {
    let spread = -1;
    let page: PageId = "cover";
    let label = "Bìa";
    let announce = "Bìa truyện Hộp mẫu biến mất. Bấm Mở truyện hoặc nhấn Enter để bắt đầu.";
    let progress = 0;
    let canPrev = false;
    let canNext = true;

    if (restTurned >= 1) {
      spread = restTurned - 1;
      const [leftPage, rightPage] = pageIdsForSpread(spread);
      label = folioLabelForSpread(spread);
      announce = SPREADS[spread]?.announce ?? "";
      if (mode === "narrow") {
        page = focusSide === "left" ? leftPage : rightPage;
        // Ở chế độ một trang, chỉ báo và lời đọc phải khớp đúng trang đang hiện.
        label = pageLabelForPage(page);
        announce = pageAnnouncementForPage(page);
        const pos = restTurned === 1 ? 1 : focusSide === "left" ? (restTurned - 1) * 2 : (restTurned - 1) * 2 + 1;
        progress = clamp01(pos / (2 * SHEET_COUNT));
        canNext = !(restTurned === TOTAL_TURNS);
      } else {
        page = rightPage;
        progress = clamp01(restTurned / TOTAL_TURNS);
        canNext = restTurned < TOTAL_TURNS;
      }
      canPrev = restTurned > 0;
    }

    return {
      turned: restTurned,
      spread,
      mode,
      side: focusSide,
      page,
      label,
      announce,
      progress,
      canPrev,
      canNext,
      isTurning: active !== null,
      mood: computeMood(),
      tier,
      soundEnabled,
      reducedMotion,
    };
  }

  function emitState(): void {
    if (disposed) return;
    const state = computeState();
    canvas.setAttribute("aria-label", `Sách truyện tranh 3D “Hộp mẫu biến mất” — ${state.label}`);
    options.onState?.(state);
  }

  /* ------------------------------ vòng render ------------------------------ */
  function invalidate(): void {
    needsRender = true;
    ensureLoop();
  }

  function stopLoop(): void {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function ensureLoop(): void {
    if (disposed || rafId || contextLost || !visible || !docVisible || !built) return;
    lastFrameTime = 0;
    rafId = requestAnimationFrame(frame);
  }

  function renderOnce(now: number): void {
    if (!book || !stage) return;
    book.apply(restTurned, activeToBook());
    const t0 = performance.now();
    renderer.render(scene, cameraRig.camera);
    const dtRender = performance.now() - t0;
    lastRenderMs = dtRender;
    renderInfo.calls = renderer.info.render.calls;
    renderInfo.triangles = renderer.info.render.triangles;
    renderInfo.textures = renderer.info.memory.textures;
    renderInfo.geometries = renderer.info.memory.geometries;
    renderInfo.programs = renderer.info.programs?.length ?? 0;
    totalFrames++;
    needsRender = false;
    lastRenderAt = now;
  }

  function advance(dt: number): void {
    const turn = active;
    if (turn) {
      if (turn.kind === "auto") {
        turn.elapsedMs += dt * 1000;
        const t = clamp01(turn.elapsedMs / turn.durationMs);
        const eased = autoTurnProgress(turn.elapsedMs, turn.durationMs);
        turn.p = turn.startP + (turn.target - turn.startP) * eased;
        const durSec = turn.durationMs / 1000;
        turn.velocity = ((turn.target - turn.startP) * 3 * (1 - t) * (1 - t)) / durSec;
        if (turn.elapsedMs >= turn.durationMs) {
          turn.p = turn.target;
          settleTurn(turn, turn.target);
        }
      } else if (turn.kind === "spring" && turn.spring) {
        const opts = turn.leaf === 0 ? SPRING_COVER : SPRING_PAPER;
        let spring = turn.spring;
        let rem = Math.min(0.08, Math.max(0.001, dt));
        while (rem > 0.0001) {
          const h = Math.min(rem, 0.02);
          spring = stepSpring(spring, h, opts);
          rem -= h;
        }
        turn.spring = spring;
        turn.p = spring.value;
        turn.velocity = spring.velocity;
        if (isSpringSettled(spring, 0.003)) {
          turn.p = spring.target;
          settleTurn(turn, Math.round(spring.target));
        }
      }
    }
    updateMood(false);
    cameraRig.update(dt, timeSec, { x: pointerX, y: pointerY }, reducedMotion);
    stage?.update(dt, timeSec, pointerX, pointerY, reducedMotion);
  }

  function frame(timestamp: number): void {
    rafId = 0;
    if (disposed || contextLost || !visible || !docVisible || !built) return;
    const prev = lastFrameTime || timestamp;
    const dtMs = Math.max(0, timestamp - prev);
    const dt = Math.min(0.1, dtMs / 1000);
    lastFrameTime = timestamp;
    timeSec += dt;

    const idle = active === null && !cameraRig.isMoving;
    if (idle && reducedMotion && !needsRender) {
      // Chế độ reduced-motion đứng yên: dừng hẳn vòng lặp, chỉ vẽ khi có thay đổi.
      return;
    }
    if (idle && !reducedMotion && !needsRender && lastRenderAt && timestamp - lastRenderAt < 32) {
      rafId = requestAnimationFrame(frame);
      return;
    }

    const rendered = needsRender || !idle || !reducedMotion;
    if (rendered) {
      if (active) {
        turnFrames.push(dtMs);
        if (turnFrames.length > 90) turnFrames.shift();
      }
      advance(dt);
      renderOnce(timestamp);
      if (lastRenderAt && totalFrames > 1) {
        frameTimes.push(dtMs);
        if (frameTimes.length > 150) frameTimes.shift();
      }
    }
    rafId = requestAnimationFrame(frame);
  }

  /* ----------------------------- chuyển trang ----------------------------- */
  function playSoundFor(leaf: number): void {
    if (!soundEnabled || reducedMotion) return;
    audio.playSwish(1, leaf === 0);
  }

  function queuePrebake(ids: PageId[]): void {
    // Thay hàng đợi cũ (sau khi nhảy trang/restart) để không bake những trang đã bỏ qua.
    prebakeQueue.length = 0;
    for (const id of ids) {
      if (texCache.has(id) || prebakeQueue.includes(id)) continue;
      prebakeQueue.push(id);
    }
    if (!prebakeTimer && prebakeQueue.length) {
      prebakeTimer = window.setTimeout(pumpPrebake, 80);
    }
  }

  function pumpPrebake(): void {
    prebakeTimer = 0;
    if (disposed || !visible || document.hidden || !built) return;
    // Chỉ bake lười khi đang rảnh (không kéo/lật) để không giật khung hình.
    if (active && active.kind !== "debug") {
      prebakeTimer = window.setTimeout(pumpPrebake, 60);
      return;
    }
    const id = prebakeQueue.shift();
    if (id) {
      if (!texCache.has(id)) {
        resolveTexture(id);
        invalidate();
      }
    }
    if (prebakeQueue.length) {
      prebakeTimer = window.setTimeout(pumpPrebake, 55);
    }
  }

  function schedulePrebake(): void {
    const ids = planPrebake({
      restTurned,
      activeLeaf: active ? active.leaf : null,
      residentPages: tierCfg.residentPages,
      totalTurns: TOTAL_TURNS,
      cached: texCache.keys(),
      restPages,
      turnPages,
    });
    queuePrebake(ids);
  }

  function finishQueue(): void {
    const q = queued;
    queued = null;
    if (!q || disposed) return;
    if (q === "next") nextInternal();
    else prevInternal();
  }

  function settleTurn(turn: LiveTurn, target: number): void {
    if (active !== turn) return;
    const completed = turn.forward ? target === 1 : target === 0;
    if (completed) {
      if (turn.forward) {
        restTurned = Math.min(TOTAL_TURNS, restTurned + 1);
        focusSide = restTurned === 1 ? "right" : "left";
      } else {
        restTurned = Math.max(0, restTurned - 1);
        focusSide = "right";
      }
    }
    active = null;
    normalizeSide();
    drag = emptyDrag();
    canvas.style.cursor = "";
    updateMood(false);
    updateCameraTarget(false);
    emitState();
    schedulePrebake();
    invalidate();
    measureAdaptive();
    finishQueue();
  }

  function measureAdaptive(): void {
    if (!allowDowngrade || turnFrames.length < 6) {
      turnFrames.length = 0;
      return;
    }
    if (tier === "low") {
      turnFrames.length = 0;
      return;
    }
    const sorted = [...turnFrames].sort((a, b) => a - b);
    const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
    turnFrames.length = 0;
    const next = downgradeTier(tier);
    if (next && p95 > tierCfg.targetFrameMs * 1.6) {
      allowDowngrade = false;
      void rebuildTier(next)
        .catch(() => {
          /* Đổi tier thất bại: giữ tier hiện tại, không làm gián đoạn đọc. */
        })
        .finally(() => {
          allowDowngrade = true;
        });
    }
  }

  function createAutoTurn(forward: boolean): LiveTurn | null {
    if (forward && restTurned >= TOTAL_TURNS) return null;
    if (!forward && restTurned <= 0) return null;
    const leaf = forward ? restTurned : restTurned - 1;
    return {
      leaf,
      from: forward ? 0 : 1,
      forward,
      p: forward ? 0 : 1,
      kind: "auto",
      target: forward ? 1 : 0,
      startP: forward ? 0 : 1,
      elapsedMs: 0,
      durationMs: leaf === 0 ? AUDIO_COVER_MS : AUDIO_TURN_MS,
      spring: null,
      velocity: 0,
    };
  }

  function startAutoTurn(forward: boolean): void {
    const turn = createAutoTurn(forward);
    if (!turn) return;
    if (reducedMotion) {
      // Không hoạt ảnh: đổi trạng thái tức thì nhưng vẫn đảm bảo đủ texture.
      active = turn;
      for (const p of turnPages(turn.leaf)) resolveTexture(p);
      const quick = { ...turn, p: turn.target };
      active = quick;
      settleTurn(quick, quick.target);
      return;
    }
    active = turn;
    for (const p of turnPages(turn.leaf)) resolveTexture(p);
    turnFrames.length = 0;
    playSoundFor(turn.leaf);
    updateMood(false);
    updateCameraTarget(false);
    emitState();
    invalidate();
  }

  function panNarrow(side: FocusSide): void {
    if (restTurned <= 0) return;
    focusSide = side;
    normalizeSide();
    updateCameraTarget(false);
    emitState();
    schedulePrebake();
    invalidate();
  }

  function nextInternal(): void {
    if (mode === "narrow") {
      if (restTurned === 0) {
        startAutoTurn(true);
        return;
      }
      if (focusSide === "left") {
        if (restTurned >= TOTAL_TURNS) return; // đã ở trang cuối p16
        panNarrow("right");
        return;
      }
      startAutoTurn(true);
      return;
    }
    startAutoTurn(true);
  }

  function prevInternal(): void {
    if (mode === "narrow") {
      if (restTurned === 0) return;
      if (focusSide === "right") {
        if (restTurned === 1) {
          startAutoTurn(false); // đóng bìa từ trang tiêu đề p1
          return;
        }
        panNarrow("left");
        return;
      }
      startAutoTurn(false);
      return;
    }
    startAutoTurn(false);
  }

  function next(): void {
    if (disposed) return;
    if (active && active.kind !== "debug") {
      if (queued === null) queued = "next";
      return;
    }
    nextInternal();
  }

  function prev(): void {
    if (disposed) return;
    if (active && active.kind !== "debug") {
      if (queued === null) queued = "prev";
      return;
    }
    prevInternal();
  }

  function openCover(): void {
    if (disposed || restTurned !== 0 || active) return;
    startAutoTurn(true);
  }

  function restart(): void {
    if (disposed) return;
    active = null;
    queued = null;
    drag = emptyDrag();
    turnFrames.length = 0;
    canvas.style.cursor = "";
    restTurned = 0;
    focusSide = "right";
    for (const p of restPages(0)) resolveTexture(p);
    updateMood(false);
    updateCameraTarget(false);
    emitState();
    schedulePrebake();
    invalidate();
  }

  function goToSpread(spreadIndex: number): void {
    if (disposed) return;
    const k = clampNumber(Math.round(spreadIndex), 0, SPREADS.length - 1);
    active = null;
    queued = null;
    drag = emptyDrag();
    turnFrames.length = 0;
    canvas.style.cursor = "";
    restTurned = k + 1;
    focusSide = restTurned === TOTAL_TURNS ? "left" : "right";
    normalizeSide();
    for (const p of restPages(restTurned)) resolveTexture(p);
    updateMood(false);
    updateCameraTarget(false);
    emitState();
    schedulePrebake();
    invalidate();
  }

  /* ------------------------------ kéo / chạm ------------------------------ */
  function forwardTurnAvailable(): boolean {
    if (mode === "narrow") {
      if (restTurned === 0) return true;
      return restTurned < TOTAL_TURNS && focusSide === "right";
    }
    return restTurned < TOTAL_TURNS;
  }

  function backwardTurnAvailable(): boolean {
    if (restTurned <= 0) return false;
    if (mode === "narrow") {
      if (restTurned === 1) return focusSide === "right";
      return focusSide === "left";
    }
    return true;
  }

  function pointerPos(e: PointerEvent): { nx: number; ny: number; relX: number; relY: number } {
    const rect = canvas.getBoundingClientRect();
    const rx = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
    const ry = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5;
    return {
      nx: clampNumber(rx * 2 - 1, -1, 1),
      ny: clampNumber(-(ry * 2 - 1), -1, 1),
      relX: rx,
      relY: ry,
    };
  }

  function startDragTurn(forward: boolean): void {
    if (forward && restTurned >= TOTAL_TURNS) return;
    if (!forward && restTurned <= 0) return;
    const leaf = forward ? restTurned : restTurned - 1;
    const turn: LiveTurn = {
      leaf,
      from: forward ? 0 : 1,
      forward,
      p: forward ? 0 : 1,
      kind: "drag",
      target: forward ? 1 : 0,
      startP: forward ? 0 : 1,
      elapsedMs: 0,
      durationMs: 0,
      spring: null,
      velocity: 0,
    };
    active = turn;
    for (const p of turnPages(leaf)) resolveTexture(p);
    turnFrames.length = 0;
    updateMood(false);
    updateCameraTarget(false);
    emitState();
    invalidate();
  }

  function handleTap(side: "left" | "right", relX: number): void {
    if (mode === "narrow") {
      // Chạm mép trái = lùi; chạm phần còn lại = tiến (lia trang hoặc lật).
      if (relX < 0.3) prevInternal();
      else nextInternal();
      return;
    }
    if (side === "right") nextInternal();
    else prevInternal();
  }

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const pos = pointerPos(e);
    pointerX = pos.nx;
    pointerY = pos.ny;
    if (active && active.kind !== "debug") return;
    const side: "left" | "right" = mode === "narrow" ? (pos.relX < 0.34 ? "left" : "right") : pos.relX < 0.5 ? "left" : "right";
    const forward = side === "right";
    // Chỉ bắt đầu kéo nếu phía đó thực sự có lượt lật; nếu không vẫn ghi nhận để chạm = lật/lia.
    drag = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startT: performance.now(),
      lastX: e.clientX,
      lastT: performance.now(),
      lastP: forward ? 0 : 1,
      forward,
      moved: false,
      rejected: false,
      vel: 0,
      side,
    };
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* bỏ qua */
    }
    invalidate();
  };

  const onPointerMove = (e: PointerEvent) => {
    const pos = pointerPos(e);
    pointerX = pos.nx;
    pointerY = pos.ny;
    if (drag.pointerId !== e.pointerId) {
      invalidate();
      return;
    }
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 7) return;
      // Ở màn hẹp chỉ có một trang: chiều kéo quyết định lật tới (kéo trái) hay lùi (kéo phải).
      // Ở chế độ spread: nửa phải kéo sang trái để lật tới, nửa trái kéo sang phải để lật lui.
      const forward = mode === "narrow" ? dx < 0 : drag.forward;
      const canTurn = forward ? forwardTurnAvailable() : backwardTurnAvailable();
      if (!canTurn) {
        drag.rejected = true;
        return;
      }
      drag.forward = forward;
      drag.moved = true;
      drag.lastP = forward ? 0 : 1;
      drag.lastT = performance.now();
      drag.lastX = e.clientX;
      startDragTurn(forward);
      if (!active) return;
      canvas.style.cursor = "grabbing";
    }
    if (!active || active.kind !== "drag") return;
    const pagePx = Math.max(120, width * (mode === "narrow" ? 0.82 : 0.37));
    const p = drag.forward ? clamp01(-dx / pagePx) : clamp01(1 - dx / pagePx);
    const now = performance.now();
    const dt = (now - drag.lastT) / 1000;
    if (dt > 0.004) {
      const inst = clampNumber((p - drag.lastP) / dt, -6, 6);
      drag.vel = drag.vel * 0.35 + inst * 0.65;
      drag.lastP = p;
      drag.lastT = now;
    }
    drag.lastX = e.clientX;
    active.p = p;
    active.velocity = drag.vel;
    updateMood(false);
    invalidate();
  };

  const endDrag = (e: PointerEvent, cancelled: boolean) => {
    if (drag.pointerId !== e.pointerId) return;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      /* bỏ qua */
    }
    const wasMoved = drag.moved;
    const side = drag.side;
    const forward = drag.forward;
    const pos = pointerPos(e);
    const vel = !cancelled && performance.now() - drag.lastT < 120 ? drag.vel : 0;
    const started = active && active.kind === "drag" ? active : null;
    if (started && wasMoved) {
      const p = started.p;
      let target: number;
      if (cancelled) {
        target = forward ? 0 : 1;
      } else if (forward) {
        target = shouldCommitRelease(p, vel) ? 1 : 0;
      } else {
        target = shouldCommitRelease(1 - p, -vel) ? 0 : 1;
      }
      started.kind = "spring";
      started.target = target;
      started.startP = p;
      started.velocity = vel;
      started.spring = { value: p, target, velocity: vel };
      playSoundFor(started.leaf);
      canvas.style.cursor = "";
      drag = emptyDrag();
      invalidate();
      return;
    }
    const rejected = drag.rejected;
    drag = emptyDrag();
    canvas.style.cursor = "";
    // Kéo theo hướng không có lượt lật (bị từ chối) thì không tính là chạm.
    if (!cancelled && !rejected) {
      handleTap(side, pos.relX);
    }
    invalidate();
  };

  const onPointerUp = (e: PointerEvent) => endDrag(e, false);
  const onPointerCancel = (e: PointerEvent) => endDrag(e, true);
  const onPointerLeave = () => {
    if (drag.pointerId === -1) {
      pointerX = 0;
      pointerY = 0;
      invalidate();
    }
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerCancel);
  canvas.addEventListener("pointerleave", onPointerLeave);

  /* ------------------------- context loss / visibility ------------------------- */
  const onContextLost = (e: Event) => {
    e.preventDefault();
    if (contextLost) return;
    contextLost = true;
    stopLoop();
    if (restoreTimer) window.clearTimeout(restoreTimer);
    restoreTimer = window.setTimeout(() => {
      restoreTimer = 0;
      if (!disposed && contextLost) options.onContextLost?.();
    }, 700);
  };
  const onContextRestored = () => {
    contextLost = false;
    if (restoreTimer) {
      window.clearTimeout(restoreTimer);
      restoreTimer = 0;
    }
    invalidate();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  const onVisibilityChange = () => {
    docVisible = !document.hidden;
    if (docVisible) {
      invalidate();
      if (prebakeQueue.length && !prebakeTimer) prebakeTimer = window.setTimeout(pumpPrebake, 80);
    } else {
      stopLoop();
    }
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  let resizeObserver: ResizeObserver | null = null;
  const onWindowResize = () => applySize();
  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => applySize());
    resizeObserver.observe(container);
  } else {
    window.addEventListener("resize", onWindowResize);
  }

  let intersectionObserver: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== "undefined") {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        visible = entry.isIntersecting;
        if (visible) {
          invalidate();
          if (prebakeQueue.length && !prebakeTimer) prebakeTimer = window.setTimeout(pumpPrebake, 80);
        } else {
          stopLoop();
          if (prebakeTimer) {
            window.clearTimeout(prebakeTimer);
            prebakeTimer = 0;
          }
        }
      },
      { threshold: 0.01 },
    );
    intersectionObserver.observe(canvas);
  }

  const onReducedMotionChange = () => {
    if (rmQuery) setReducedMotion(rmQuery.matches);
  };
  rmQuery?.addEventListener?.("change", onReducedMotionChange);

  /* ---------------------------------- khởi tạo ---------------------------------- */
  try {
    fonts = await loadComicFonts(basePath);
    await loadArtForWidth(tierCfg.artWidth);
    if (disposed) {
      // Component đã unmount trong lúc chờ font/ảnh.
      throw new Error("Engine đã bị huỷ trước khi sẵn sàng");
    }

    applyRendererTier();
    renderer.setSize(width, height, false);
    buildScene();
    applySize(true);
    cameraRig.update(0, 0, { x: 0, y: 0 }, reducedMotion);
    (stage as StageHandle | null)?.update(0, 0, 0, 0, reducedMotion);
    renderOnce(performance.now());
    emitState();
    options.onReady?.();
    schedulePrebake();
    ensureLoop();
  } catch (err) {
    // Khởi tạo dở dang (mạng lỗi, decode ảnh, hết bộ nhớ...): dọn canvas/listener để
    // lần "Thử lại" không bị kẹt sau một canvas cũ trong cùng khung.
    disposed = true;
    releaseResources();
    throw err;
  }

  /* ---------------------------------- API ---------------------------------- */
  function snapTurn(p: number): void {
    if (disposed) return;
    if (!(p > 0 && p < 1)) {
      if (active?.kind === "debug") {
        active = null;
        updateMood(false);
        updateCameraTarget(true);
        emitState();
        invalidate();
      }
      return;
    }
    const leaf = restTurned === 0 ? 0 : restTurned < TOTAL_TURNS ? restTurned : SHEET_COUNT;
    const from: 0 | 1 = restTurned === TOTAL_TURNS ? 1 : 0;
    const forward = from === 0;
    const turn: LiveTurn = {
      leaf,
      from,
      forward,
      p,
      kind: "debug",
      target: 1,
      startP: 0,
      elapsedMs: 0,
      durationMs: 0,
      spring: null,
      velocity: 0,
    };
    active = turn;
    for (const pg of turnPages(leaf)) resolveTexture(pg);
    updateMood(false);
    updateCameraTarget(false);
    emitState();
    invalidate();
  }

  function simulateContextLoss(): boolean {
    try {
      const context = renderer.getContext();
      const ext = context.getExtension("WEBGL_lose_context");
      if (ext) {
        ext.loseContext();
        return true;
      }
      canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
      return true;
    } catch {
      return false;
    }
  }

  function restoreContext(): boolean {
    try {
      const context = renderer.getContext();
      const ext = context.getExtension("WEBGL_lose_context");
      if (ext) {
        ext.restoreContext();
        return true;
      }
      canvas.dispatchEvent(new Event("webglcontextrestored"));
      return true;
    } catch {
      return false;
    }
  }

  function getStats(): ComicStats {
    const sorted = [...frameTimes].sort((a, b) => a - b);
    const at = (q: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] : 0);
    return {
      frames: totalFrames,
      p50Ms: at(0.5),
      p95Ms: at(0.95),
      fps: sorted.length ? 1000 / Math.max(0.001, at(0.5) || 16.7) : 0,
      drawCalls: renderInfo.calls,
      triangles: renderInfo.triangles,
      textures: renderInfo.textures,
      geometries: renderInfo.geometries,
      programs: renderInfo.programs,
      lastRenderMs,
    };
  }

  function auditLettering(): { widths: number[]; issues: LetteringIssue[] } {
    const widths = [TIERS.low.bakeWidth, TIERS.mid.bakeWidth, TIERS.high.bakeWidth];
    if (!fonts) {
      return {
        widths,
        issues: [{ page: "cover", width: 0, kind: "measure", detail: "Font chưa sẵn sàng" }],
      };
    }
    const probe = document.createElement("canvas");
    const ctx = probe.getContext("2d");
    if (!ctx) {
      return {
        widths,
        issues: [{ page: "cover", width: 0, kind: "measure", detail: "Không tạo được canvas 2D" }],
      };
    }
    const measure = makeMeasure(ctx);
    return {
      widths,
      issues: widths.flatMap((width) => auditLetteringLayout(width, fonts!, measure)),
    };
  }

  function getDebug(): ComicDebug {
    const state = computeState();
    return {
      state,
      spread: state.spread,
      page: state.page,
      progress: state.progress,
      tier,
      mode,
      restTurned,
      active: active ? { leaf: active.leaf, from: active.from, p: active.p, kind: active.kind } : null,
      cameraMoving: cameraRig.isMoving,
      renderInfo: { ...renderInfo },
      stats: getStats,
      textureIds: () => Array.from(texCache.keys()),
      textureErrors: () => ({ ...textureErrors }),
      auditLettering,
      snapTurn,
      goToSpread,
      setTier: rebuildTier,
      simulateContextLoss,
      restoreContext,
    };
  }

  function setSoundEnabled(on: boolean): void {
    soundEnabled = on;
    emitState();
  }

  function setReducedMotion(value: boolean): void {
    if (reducedMotion === value) return;
    reducedMotion = value;
    if (reducedMotion) {
      // Hoàn tất ngay lượt đang lật về đích đã chọn.
      if (active && active.kind !== "drag" && active.kind !== "debug") {
        const target = active.kind === "spring" && active.spring ? active.spring.target : active.target;
        active.p = target;
        settleTurn(active, Math.round(target));
      }
    }
    emitState();
    invalidate();
    if (!reducedMotion) ensureLoop();
  }

  let tierSwitching = false;

  async function rebuildTier(nextTier: Tier): Promise<void> {
    if (disposed) return;
    if (nextTier === tier && built) return;
    // Tránh hai lần đổi tier chồng nhau (tự hạ tier + lệnh debug) làm dỡ cảnh hai lần.
    if (tierSwitching) return;
    tierSwitching = true;
    const prevTier = tier;
    const prevCfg = tierCfg;
    let tornDown = false;
    try {
      const nextCfg = TIERS[nextTier];
      if (nextCfg.artWidth !== loadedArtWidth) {
        await loadArtForWidth(nextCfg.artWidth);
      }
      if (disposed) return;
      disposeScene();
      tornDown = true;
      tier = nextTier;
      tierCfg = nextCfg;
      storeTier(typeof sessionStorage !== "undefined" ? sessionStorage : null, tier);
      applyRendererTier();
      applySize(true);
      buildScene();
      updateMood(true);
      updateCameraTarget(true);
      renderOnce(performance.now());
      emitState();
      schedulePrebake();
      invalidate();
    } catch (err) {
      if (!disposed && tornDown) {
        // Dựng lại cảnh với tier cũ để không để trống sân khấu nếu đổi tier thất bại.
        tier = prevTier;
        tierCfg = prevCfg;
        try {
          disposeScene();
          applyRendererTier();
          applySize(true);
          buildScene();
          updateMood(true);
          updateCameraTarget(true);
          renderOnce(performance.now());
          emitState();
          schedulePrebake();
          invalidate();
        } catch {
          /* giữ nguyên lỗi gốc để báo cho nơi gọi */
        }
      }
      throw err instanceof Error ? err : new Error(String(err));
    } finally {
      tierSwitching = false;
    }
  }

  function resize(): void {
    applySize();
    // Kể cả khi kích thước không đổi (vừa bỏ display:none), vẫn vẽ lại khung hình kế tiếp.
    invalidate();
  }

  function releaseResources(): void {
    stopLoop();
    if (prebakeTimer) {
      window.clearTimeout(prebakeTimer);
      prebakeTimer = 0;
    }
    if (restoreTimer) {
      window.clearTimeout(restoreTimer);
      restoreTimer = 0;
    }
    intersectionObserver?.disconnect();
    resizeObserver?.disconnect();
    window.removeEventListener("resize", onWindowResize);
    rmQuery?.removeEventListener?.("change", onReducedMotionChange);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerCancel);
    canvas.removeEventListener("pointerleave", onPointerLeave);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.removeEventListener("webglcontextrestored", onContextRestored);
    disposeScene();
    audio.dispose();
    if (envRT) {
      scene.environment = null;
      envRT.dispose();
      envRT = null;
    }
    try {
      renderer.dispose();
    } catch {
      /* bỏ qua */
    }
    try {
      // Giải phóng hẳn WebGL context (tránh tích luỹ context khi thử lại / đổi tier).
      renderer.forceContextLoss();
    } catch {
      /* bỏ qua */
    }
    canvas.remove();
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    releaseResources();
    const w = window as Window & { __comicDebug?: () => ComicDebug };
    if (w.__comicDebug && (w.__comicDebug as unknown as { __engine?: unknown }).__engine === handle) {
      delete w.__comicDebug;
    }
  }

  const handle: ComicEngineHandle = {
    canvas,
    next,
    prev,
    openCover,
    restart,
    goToSpread,
    setSoundEnabled,
    setReducedMotion,
    setTier: rebuildTier,
    resize,
    getState: computeState,
    getDebug,
    dispose,
  };

  if (options.exposeDebug !== false) {
    const dbg = () => getDebug();
    (dbg as unknown as { __engine?: unknown }).__engine = handle;
    (window as Window & { __comicDebug?: () => ComicDebug }).__comicDebug = dbg;
  }

  return handle;
}
