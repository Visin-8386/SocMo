"use client";

/**
 * Engine của trang demo /demo-cuon:
 *  - chọn chế độ ban đầu (article / cinema) và tier ảnh từ môi trường + lựa chọn trong phiên
 *  - vòng rAF đọc tiến độ cuộn thật (sticky + runway), lò xo tới hạn có feedforward
 *    vận tốc bám đích, vẽ khung (hòa phân số khi cuộn chậm) qua canvas
 *  - điều khiển gợi ý cuộn, thanh tua tiến độ bằng DOM trực tiếp
 *    (không re-render mỗi khung; chỉ ghi style khi giá trị đổi)
 *  - bàn phím: ←/→ cảnh trước/sau, Home về đầu, End tới cuối phim
 *  - chuyển đổi "Bản đọc" ↔ "Bản chiếu phim" có giữ vị trí tương đối
 *
 * Ghi chú lint: đây là mã điều khiển DOM bằng tay (refs + vòng rAF) nên React Compiler
 * không suy luận được; các luật immutability/preserve-manual-memoization/set-state-in-effect
 * được tắt riêng cho tệp này thay vì bẻ gãy cấu trúc engine.
 */
/* eslint-disable react-hooks/immutability, react-hooks/preserve-manual-memoization, react-hooks/set-state-in-effect */
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  CINEMA_ASSET_BASE,
  CINEMA_ASSET_VERSION,
  CINEMA_BEATS,
  CINEMA_DELIVERY,
  CINEMA_END,
  CINEMA_HINT,
  CINEMA_SEGMENTS,
  CINEMA_TIERS,
  CINEMA_TUNING,
} from "@/data/demo-cuon";
import {
  beatAt,
  clamp01,
  estimateTargetVel,
  hintOpacity,
  progressToFrame,
  progressToFrameFloat,
  railFill,
  springStep,
  type BeatSpan,
} from "./cinemaMath";
import { CinemaFrameStore } from "./frameStore";
import { createRenderer } from "./renderer";
import { chooseInitial } from "./tiers";
import type { CinemaMode, CinemaTierName, TierEnv } from "./types";

const SPANS: BeatSpan[] = CINEMA_BEATS.map((beat, index) => ({
  index,
  id: beat.id,
  fromP: beat.fromP,
  toP: beat.toP,
}));

const FRAME_COUNT = CINEMA_DELIVERY.frameCount;
const STORAGE_KEY = "demo-cuon:mode";

export interface CinemaElements {
  section: RefObject<HTMLElement | null>;
  stage: RefObject<HTMLDivElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
  hint: RefObject<HTMLDivElement | null>;
  railFills: RefObject<Array<HTMLSpanElement | null>>;
}

export interface CinemaEngineApi {
  mode: CinemaMode;
  tier: CinemaTierName;
  activeIdx: number;
  atEnd: boolean;
  toggleMode: () => void;
  goToBeat: (index: number) => void;
  goToEnd: () => void;
  restart: () => void;
}

interface Runtime {
  cur: number;
  vel: number;
  target: number;
  targetVel: number;
  prevTarget: number;
  lastFloatFrame: number;
  frameVel: number;
  drawnFrame: number;
  drawnKey: number;
  /** Khung logic đang thực sự hiển thị trên canvas (kể cả fallback), dùng phát hiện nhảy khung lớn. */
  shownFrame: number;
  raf: number;
  running: boolean;
  lastTs: number;
  omega: number;
  visible: boolean;
}

interface DebugApi {
  debug: boolean;
  tier: CinemaTierName;
  mode: CinemaMode;
  p: number;
  target: number;
  vel: number;
  targetVel: number;
  frameVel: number;
  frame: string | undefined;
  store: ReturnType<CinemaFrameStore["stats"]> | null;
  gotoProgress: (p: number) => void;
  gotoBeat: (index: number) => void;
  toggleMode: () => void;
  restart: () => void;
}

type PendingSwitch =
  | { kind: "beat"; index: number }
  | { kind: "end" }
  | { kind: "progress"; p: number };

type StyleProp = "opacity" | "transform" | "pointerEvents";

/** Chỉ ghi style khi giá trị thật sự đổi — tránh invalidate style mỗi khung vô ích. */
function setStyle(el: HTMLElement | null | undefined, prop: StyleProp, value: string): void {
  if (!el) return;
  if (el.style[prop] !== value) el.style[prop] = value;
}

function readEnv(): TierEnv {
  const mq = (q: string) => (typeof window.matchMedia === "function" ? window.matchMedia(q).matches : false);
  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }) : null;
  const conn = nav?.connection;
  return {
    reducedMotion: mq("(prefers-reduced-motion: reduce)"),
    saveData: Boolean(conn?.saveData),
    effectiveType: conn?.effectiveType,
    coarsePointer: mq("(pointer: coarse)"),
    viewportWidth: typeof window !== "undefined" ? window.innerWidth : 1280,
    deviceScaleFactor: typeof window !== "undefined" && Number.isFinite(window.devicePixelRatio) ? window.devicePixelRatio : 1,
  };
}

function readStoredMode(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredMode(mode: CinemaMode): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Safari Private Mode / storage bị chặn — bỏ qua
  }
}

function readDebugParams(): { debug: boolean; forcedTier: CinemaTierName | null } {
  try {
    const params = new URLSearchParams(window.location.search);
    const debug = params.get("debug") === "1";
    const rawTier = params.get("tier");
    const forcedTier = debug && (rawTier === "hd" || rawTier === "md" || rawTier === "sm") ? rawTier : null;
    return { debug, forcedTier };
  } catch {
    return { debug: false, forcedTier: null };
  }
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useCinemaEngine(els: CinemaElements): CinemaEngineApi {
  const [mode, setMode] = useState<CinemaMode>("article");
  const [tier, setTier] = useState<CinemaTierName>("md");
  const [activeIdx, setActiveIdx] = useState(0);
  const [atEnd, setAtEnd] = useState(false);

  const modeRef = useRef<CinemaMode>("article");
  const activeIdxRef = useRef(0);
  const lastBeatRef = useRef(0);
  const atEndRef = useRef(false);
  const debugRef = useRef(false);
  const pendingRef = useRef<PendingSwitch | null>(null);
  const apiRef = useRef<{ rt: Runtime; kick: () => void; store: CinemaFrameStore } | null>(null);
  // Frame store được tái dùng qua các lần chuyển Bản đọc ↔ chiếu phim (chỉ tạo lại khi
  // đổi tier): tải/giải mã lại toàn bộ khung mỗi lần chuyển gây khựng và tốn bộ nhớ.
  const storeRef = useRef<{ tier: CinemaTierName; store: CinemaFrameStore } | null>(null);

  /** Xoá mọi style đặt trực tiếp bởi engine để chế độ đọc hiển thị đúng CSS tĩnh. */
  const resetInline = useCallback(() => {
    if (els.hint.current) els.hint.current.style.opacity = "";
    for (const fill of els.railFills.current ?? []) {
      if (fill) fill.style.transform = "";
    }
    const canvas = els.canvas.current;
    if (canvas) {
      delete canvas.dataset.frame;
      delete canvas.dataset.ready;
    }
  }, [els]);

  // 1) Quyết định chế độ/tier ban đầu (chỉ sau khi mount — SSR luôn là "article")
  useEffect(() => {
    const { debug, forcedTier } = readDebugParams();
    debugRef.current = debug;
    const env = readEnv();
    const init = chooseInitial(env, readStoredMode(), forcedTier);
    modeRef.current = init.mode;
    setMode(init.mode);
    setTier(init.tier);
  }, []);

  const scrollToProgress = useCallback(
    (p: number, smooth: boolean) => {
      const section = els.section.current;
      const stage = els.stage.current;
      if (!section || typeof window === "undefined") return;
      const total = Math.max(1, section.offsetHeight - (stage?.offsetHeight ?? 0));
      const top = window.scrollY + section.getBoundingClientRect().top + clamp01(p) * total;
      window.scrollTo({ top, behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto" });
    },
    [els.section, els.stage],
  );

  const goToBeat = useCallback(
    (index: number) => {
      const span = SPANS[index];
      if (!span) return;
      scrollToProgress((span.fromP + span.toP) / 2, true);
      const api = apiRef.current;
      if (api) {
        api.rt.omega = CINEMA_TUNING.springOmegaJump;
        api.kick();
      }
    },
    [scrollToProgress],
  );

  const goToEnd = useCallback(() => {
    scrollToProgress(0.985, true);
    const api = apiRef.current;
    if (api) {
      api.rt.omega = CINEMA_TUNING.springOmegaJump;
      api.kick();
    }
  }, [scrollToProgress]);

  const restart = useCallback(() => {
    scrollToProgress(0, true);
    const api = apiRef.current;
    if (api) {
      api.rt.omega = CINEMA_TUNING.springOmegaJump;
      api.kick();
    }
  }, [scrollToProgress]);

  const toggleMode = useCallback(() => {
    const curMode = modeRef.current;
    if (curMode === "cinema") {
      pendingRef.current = atEndRef.current
        ? { kind: "end" }
        : {
            kind: "beat",
            index: activeIdxRef.current >= 0 ? activeIdxRef.current : Math.max(0, lastBeatRef.current),
          };
      modeRef.current = "article";
      writeStoredMode("article");
      setMode("article");
    } else {
      // Suy vị trí từ DOM bản đọc: thẻ kết nếu điểm giữa viewport nằm trong đó,
      // ngược lại cảnh chứa/gần điểm giữa nhất — không dùng ref của thời cinema.
      const midY = window.innerHeight / 2;
      let p: number | null = null;
      const endPanel = document.querySelector<HTMLElement>(".cinema-end-panel");
      const er = endPanel?.getBoundingClientRect();
      if (er && er.top <= midY && midY < er.bottom) p = 0.97;
      if (p === null) {
        let bestIdx = 0;
        let bestDist = Number.POSITIVE_INFINITY;
        CINEMA_BEATS.forEach((beat, i) => {
          const li = document.querySelector<HTMLElement>(`[data-cinema-beat="${beat.id}"]`);
          if (!li) return;
          const r = li.getBoundingClientRect();
          if (r.top <= midY && midY < r.bottom) bestIdx = i;
          const d = r.top <= midY ? midY - r.bottom : r.top - midY;
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        });
        const span = SPANS[bestIdx];
        p = span ? (span.fromP + span.toP) / 2 : 0;
      }
      pendingRef.current = { kind: "progress", p };
      modeRef.current = "cinema";
      writeStoredMode("cinema");
      setMode("cinema");
    }
  }, []);

  // 2) Vòng đời runtime cinema
  useEffect(() => {
    if (mode !== "cinema") {
      resetInline();
      return;
    }
    const section = els.section.current;
    const stage = els.stage.current;
    const canvas = els.canvas.current;
    if (!section || !stage || !canvas) return;

    const dims = CINEMA_TIERS[tier];
    const renderer = createRenderer(canvas);
    if (!renderer) {
      modeRef.current = "article";
      writeStoredMode("article");
      setMode("article");
      return;
    }
    // Khớp backing-store canvas với viewport×DPR (capped theo tier): ảnh nguồn hd vẫn sắc
    // 1920×1080 nhưng mỗi khung chỉ vẽ/composite đúng số pixel màn hình thật, không vẽ thừa
    // 2× rồi mới co lại bằng CSS → giảm đáng kể tải GPU/CPU trên laptop mà không mờ thêm.
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const canvasW = Math.max(1, Math.min(dims.width, Math.round((stage.clientWidth || window.innerWidth) * dpr)));
    const canvasH = Math.max(1, Math.min(dims.height, Math.round((stage.clientHeight || window.innerHeight) * dpr)));
    renderer.setSourceSize(canvasW, canvasH);

    let disposed = false;

    // Hình học runway được đo lại chỉ khi resize/mount — không đọc layout mỗi nhịp rAF.
    const geom = { top: 0, total: 1 };
    const measure = (): void => {
      geom.total = Math.max(1, section.offsetHeight - stage.offsetHeight);
      geom.top = section.getBoundingClientRect().top + window.scrollY;
    };
    measure();
    const readRaw = (): number => clamp01((window.scrollY - geom.top) / geom.total);

    const initial = readRaw();
    const initialFloat = progressToFrameFloat(initial, FRAME_COUNT, CINEMA_SEGMENTS);
    const rt: Runtime = {
      cur: initial,
      vel: 0,
      target: initial,
      targetVel: 0,
      prevTarget: initial,
      lastFloatFrame: initialFloat,
      frameVel: 0,
      drawnFrame: -1,
      drawnKey: -1,
      shownFrame: -1,
      raf: 0,
      running: false,
      lastTs: 0,
      omega: CINEMA_TUNING.springOmega,
      visible: true,
    };

    let store = storeRef.current?.tier === tier ? storeRef.current.store : null;
    if (!store) {
      storeRef.current?.store.dispose();
      store = new CinemaFrameStore({
        baseUrl: CINEMA_ASSET_BASE,
        tier,
        frameCount: FRAME_COUNT,
        assetFrameStep: CINEMA_DELIVERY.assetStep,
        frameDivisor: dims.frameDivisor,
        assetVersion: CINEMA_ASSET_VERSION,
        pad: dims.pad,
        cacheSize: dims.cacheSize,
        onDirty: () => {
          apiRef.current?.kick();
        },
        onFatal: () => {
          modeRef.current = "article";
          writeStoredMode("article");
          setMode("article");
        },
      });
      storeRef.current = { tier, store };
    } else {
      store.retryAll();
    }

    const apply = (p: number) => {
      // Gợi ý cuộn: chỉ hiện lúc mới vào rồi tắt dần hết cảnh 01
      setStyle(els.hint.current, "opacity", hintOpacity(p, CINEMA_HINT.holdUntilP, CINEMA_HINT.goneByP).toFixed(3));

      // Thanh tua tiến độ: 6 đốt cảnh + đốt cuối phim
      for (let i = 0; i <= SPANS.length; i += 1) {
        const fill = els.railFills.current?.[i];
        if (!fill) continue;
        const f = i < SPANS.length ? railFill(p, SPANS[i].fromP, SPANS[i].toP) : railFill(p, CINEMA_END.fromP, 1);
        setStyle(fill, "transform", `scaleX(${f.toFixed(4)})`);
      }

      // Trạng thái React chỉ đổi khi đổi cảnh / tới cuối phim (không theo từng khung)
      const span = beatAt(p, SPANS);
      let nextIdx: number;
      if (span) {
        nextIdx = span.index;
        lastBeatRef.current = span.index;
      } else {
        // title card, dải seam, vùng thẻ kết: không cảnh nào đang "current"
        nextIdx = -1;
      }
      if (nextIdx !== activeIdxRef.current) {
        activeIdxRef.current = nextIdx;
        setActiveIdx(nextIdx);
      }
      const isEnd = p >= CINEMA_END.fromP;
      if (isEnd !== atEndRef.current) {
        atEndRef.current = isEnd;
        setAtEnd(isEnd);
      }
    };

    // Tier sm tải ít khung hơn (frameDivisor 2): ánh xạ liên tục trục logic 216 khung
    // sang trục ảnh thật (108 khung) để hòa phân số trải đều cả khoảng, không bị
    // "giữ khung rồi nhảy" — vẫn mượt ở mọi tốc độ cuộn.
    const sourceStep = dims.frameDivisor;
    const sourceCount = Math.ceil(FRAME_COUNT / sourceStep);
    const lastSource = sourceCount - 1;

    interface Visual {
      lo: CanvasImageSource;
      hi?: CanvasImageSource;
      frac?: number;
      key: number;
      /** Khung logic ghi ra data-frame (nhãn tiến độ). */
      label: number;
      /** Khung logic thực sự của ảnh nền (dùng cho fallback/khóa vẽ). */
      drawnFrame: number;
    }

    // Chuyển cảnh mềm khi khung nhảy xa (mạng chậm / khung đích chưa về kịp): thay vì
    // cắt cứng từ khung cũ sang khung mới (thấy rõ "giật" vài cái sau khi ngừng cuộn),
    // chụp canvas hiện tại rồi hòa dần sang khung mới trong ~90–260 ms. Canvas phụ tạo
    // lười, chỉ dùng khi thực sự có cú nhảy > 2 khung.
    let fadeFrom: HTMLCanvasElement | null = null;
    let fadeTo: HTMLCanvasElement | null = null;
    let fadeFromCtx: CanvasRenderingContext2D | null = null;
    let fadeToCtx: CanvasRenderingContext2D | null = null;
    const ensureFadeCanvases = () => {
      if (fadeFrom && fadeTo) return;
      fadeFrom = document.createElement("canvas");
      fadeFrom.width = dims.width;
      fadeFrom.height = dims.height;
      fadeTo = document.createElement("canvas");
      fadeTo.width = dims.width;
      fadeTo.height = dims.height;
      try {
        fadeFromCtx = fadeFrom.getContext("2d", { alpha: false });
      } catch {
        fadeFromCtx = null;
      }
      try {
        fadeToCtx = fadeTo.getContext("2d", { alpha: false });
      } catch {
        fadeToCtx = null;
      }
    };
    const fade = { active: false, t0: 0, dur: 0, key: -1, label: 0, drawnFrame: 0 };
    const FADE_JUMP = 2;

    const startFade = (v: Visual, ts: number): boolean => {
      ensureFadeCanvases();
      if (!fadeFromCtx || !fadeToCtx) return false;
      try {
        fadeFromCtx.globalAlpha = 1;
        fadeFromCtx.drawImage(canvas, 0, 0, dims.width, dims.height);
        fadeToCtx.globalAlpha = 1;
        fadeToCtx.drawImage(v.lo, 0, 0, dims.width, dims.height);
        if (v.hi) {
          fadeToCtx.globalAlpha = Math.max(0, Math.min(1, v.frac ?? 0));
          fadeToCtx.drawImage(v.hi, 0, 0, dims.width, dims.height);
          fadeToCtx.globalAlpha = 1;
        }
      } catch {
        fadeFromCtx.globalAlpha = 1;
        fadeToCtx.globalAlpha = 1;
        return false;
      }
      const base = fade.active ? fade.label : rt.shownFrame;
      const jump = Math.max(1, Math.abs(v.label - base));
      fade.active = true;
      fade.t0 = ts;
      fade.dur = Math.min(260, 90 + jump * 8);
      fade.key = v.key;
      fade.label = v.label;
      fade.drawnFrame = v.drawnFrame;
      return true;
    };

    const advanceFade = (ts: number): void => {
      if (!fade.active || !fadeFrom || !fadeTo) return;
      const p = fade.dur > 0 ? Math.min(1, Math.max(0, (ts - fade.t0) / fade.dur)) : 1;
      if (p >= 1) {
        if (!renderer.draw(fadeTo, 1)) return;
        rt.drawnKey = fade.key;
        rt.drawnFrame = fade.drawnFrame;
        rt.shownFrame = fade.label;
        canvas.dataset.frame = String(fade.label);
        canvas.dataset.ready = "true";
        fade.active = false;
        return;
      }
      const eased = p * p * (3 - 2 * p);
      if (!renderer.draw(fadeFrom, 1)) return;
      renderer.draw(fadeTo, eased);
      canvas.dataset.frame = String(fade.label);
      canvas.dataset.ready = "true";
    };

    const draw = (ts: number) => {
      const fFloatLogical = progressToFrameFloat(rt.cur, FRAME_COUNT, CINEMA_SEGMENTS);
      const nearest = Math.max(0, Math.min(FRAME_COUNT - 1, Math.round(fFloatLogical)));
      const sf = lastSource > 0 ? (fFloatLogical * lastSource) / (FRAME_COUNT - 1) : 0;
      const sLo = Math.max(0, Math.min(lastSource, Math.floor(sf)));
      const frac = sLo >= lastSource ? 0 : Math.min(1, Math.max(0, sf - sLo));
      // Giữ nguyên một khung sắc trong 0..0,32 và 0,68..1, chỉ hòa mượt bằng smoothstep
      // ở dải giữa: liên tục không giật, nhưng tránh hòa 50/50 (giảm ~45% độ nét) hầu hết thời gian.
      const t = Math.min(1, Math.max(0, (frac - 0.32) / 0.36));
      const blend = t * t * (3 - 2 * t);
      const lo = sLo * sourceStep;
      const hiFrame = Math.min(FRAME_COUNT - 1, (sLo + 1) * sourceStep);
      // Focus tải/decode nhìn trước theo vận tốc đích (~0,35 s): cuộn nhanh thì khung
      // sắp tới vẫn được chuẩn bị trước khi tay tới nơi.
      const predictedP = clamp01(rt.target + rt.targetVel * CINEMA_TUNING.lookaheadSec);
      store.setFocus(progressToFrame(predictedP, FRAME_COUNT, CINEMA_SEGMENTS));
      const resLo = store.resolve(lo);
      if (!resLo) {
        advanceFade(ts);
        return;
      }

      // Hòa khung phân số ở MỌI tốc độ (không còn cắt theo frameVel): mỗi nhịp vsync vẽ
      // chồng khung lo với khung kế tiếp theo alpha = frac, nên vị trí ảnh biến thiên liên tục
      // kể cả khi chậm dần tới dừng (trước đây dưới 2 khung/s tắt hòa → bước nhảy nửa
      // khung lúc dừng) và khi cuộn nhanh trên màn 60Hz (trước đây trên 55 khung/s tắt
      // hòa → bước nhảy 2–5 khung thất thường). Chỉ cần cả hai khung kề đều có sẵn đúng.
      const exactLo = resLo.exact && resLo.frame === lo;
      const wantBlend = exactLo && frac > 0.001 && sLo < lastSource;
      let resHi: ReturnType<CinemaFrameStore["resolve"]> = null;
      if (wantBlend) {
        const r = store.resolve(hiFrame, false);
        if (r && r.exact && r.frame === hiFrame) resHi = r;
      }

      let visual: Visual;
      if (resHi && resHi.source !== resLo.source) {
        visual = {
          lo: resLo.source,
          hi: resHi.source,
          frac: blend,
          key: lo * 10000 + Math.round(blend * 1000),
          label: nearest,
          drawnFrame: lo,
        };
      } else if (exactLo) {
        visual = { lo: resLo.source, key: lo * 10000, label: nearest, drawnFrame: lo };
      } else {
        // Fallback (chưa có đúng khung): vẽ khung gần nhất có thể, như trước.
        if (!fade.active && resLo.frame === rt.drawnFrame && rt.drawnKey === resLo.frame * 10000) return;
        visual = {
          lo: resLo.source,
          key: resLo.frame * 10000,
          label: resLo.frame,
          drawnFrame: resLo.frame,
        };
      }

      if (fade.active && fadeFrom && fadeTo) {
        // Chỉ chuyển sang khung mới khi nó tiến về phía trước: một khung cũ hơn đến muộn
        // (giải mã bất đồng bộ) không được làm ảnh hòa bị lùi lại phía sau.
        if (visual.label - fade.label > FADE_JUMP) startFade(visual, ts);
        advanceFade(ts);
        return;
      }

      if (rt.shownFrame >= 0 && Math.abs(visual.label - rt.shownFrame) > FADE_JUMP && startFade(visual, ts)) {
        advanceFade(ts);
        return;
      }

      if (!renderer.draw(visual.lo, 1)) return;
      if (visual.hi) {
        const hiOk = renderer.draw(visual.hi, visual.frac ?? 0);
        rt.drawnKey = hiOk ? visual.key : visual.drawnFrame * 10000;
        rt.drawnFrame = visual.drawnFrame;
        rt.shownFrame = hiOk ? visual.label : visual.drawnFrame;
        canvas.dataset.frame = String(hiOk ? visual.label : visual.drawnFrame);
      } else {
        rt.drawnKey = visual.key;
        rt.drawnFrame = visual.drawnFrame;
        rt.shownFrame = visual.label;
        canvas.dataset.frame = String(visual.label);
      }
      canvas.dataset.ready = "true";
    };

    const tick = (ts: number) => {
      if (disposed) return;
      rt.raf = 0;
      const dt = rt.lastTs ? Math.min(Math.max((ts - rt.lastTs) / 1000, 0), 0.05) : 0;
      rt.lastTs = ts;
      rt.target = readRaw();
      let omegaEff = rt.omega;
      let instVelNow = 0;
      let hasInstVel = false;
      if (dt > 0) {
        const instVel = Math.max(-2.5, Math.min(2.5, (rt.target - rt.prevTarget) / dt));
        instVelNow = instVel;
        hasInstVel = true;
        const est = estimateTargetVel(rt.targetVel, instVel, dt);
        rt.targetVel = est.vel;
        // Đang nhả (dừng/đảo chiều): tăng ω để lò xo hãm gọn, giảm overshoot vọt-quá-đích.
        if (est.releasing) omegaEff = rt.omega * 1.7;
      }
      rt.prevTarget = rt.target;
      const stepped = springStep(
        { cur: rt.cur, vel: rt.vel },
        rt.target,
        rt.targetVel,
        dt,
        omegaEff,
        CINEMA_TUNING.feedforwardGain,
      );
      rt.cur = stepped.cur;
      rt.vel = stepped.vel;
      // Tay đã dừng hẳn (đích không còn dịch chuyển) mà lò xo vọt quá đích: khóa tiến độ
      // đúng tại đích và triệt vận tốc — hình dừng khựng tại khung đích thay vì quay lui
      // từng khung trong khi lò xo tự hồi. Không áp dụng khi đích đang di chuyển
      // (đảo chiều) để tránh nhảy khung.
      if (
        hasInstVel &&
        instVelNow === 0 &&
        Math.abs(rt.targetVel) < 0.6 &&
        rt.vel * (rt.target - rt.cur) < 0
      ) {
        rt.cur = rt.target;
        rt.vel = 0;
      }
      const fNow = progressToFrameFloat(rt.cur, FRAME_COUNT, CINEMA_SEGMENTS);
      if (dt > 0) {
        const instF = Math.max(-600, Math.min(600, (fNow - rt.lastFloatFrame) / dt));
        const af = 1 - Math.exp(-dt / 0.08);
        rt.frameVel += (instF - rt.frameVel) * af;
      }
      rt.lastFloatFrame = fNow;
      if (
        rt.omega !== CINEMA_TUNING.springOmega &&
        Math.abs(rt.target - rt.cur) < CINEMA_TUNING.settleEpsilon * 6 &&
        Math.abs(rt.vel) < 0.01
      ) {
        rt.omega = CINEMA_TUNING.springOmega;
      }
      if (
        Math.abs(rt.target - rt.cur) < CINEMA_TUNING.settleEpsilon &&
        Math.abs(rt.vel) < 0.005 &&
        Math.abs(rt.targetVel) < 0.005
      ) {
        rt.cur = rt.target;
        rt.vel = 0;
        rt.targetVel = 0;
        rt.frameVel = 0;
      }
      apply(rt.cur);
      draw(ts);
      if (rt.cur === rt.target && rt.vel === 0 && !fade.active) {
        rt.running = false;
        return;
      }
      rt.raf = requestAnimationFrame(tick);
    };

    const kick = () => {
      if (disposed || rt.running || !rt.visible || document.visibilityState === "hidden") return;
      rt.running = true;
      rt.lastTs = performance.now();
      rt.raf = requestAnimationFrame(tick);
    };

    apiRef.current = { rt, kick, store };

    let eagerTimer = 0;
    const onScroll = () => {
      // Trì hoãn tải toàn bộ 216 khung tới khi cử chỉ cuộn đầu tạm lắng (~550ms):
      // nếu bật eager ngay ở nấc đầu tiên, 171 fetch + decode ImageBitmap chạy song song
      // đúng lúc tay đang cuộn → giật/rớt khung trên máy yếu. Cửa sổ trượt quanh focus
      // vẫn tải tức thì theo thứ tự ưu tiên nên ảnh không bị trống.
      if (readRaw() > 0.02 && !eagerTimer && !store.stats().eager) {
        eagerTimer = window.setTimeout(() => {
          eagerTimer = 0;
          const conn = (navigator as Navigator & { connection?: { effectiveType?: string; saveData?: boolean } }).connection;
          const slow = conn?.effectiveType === "3g" || conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g";
          if (!conn || (!slow && !conn.saveData)) store.setEager(true);
        }, 550);
      }
      kick();
    };
    const onResize = () => {
      measure();
      rt.target = readRaw();
      rt.prevTarget = rt.target;
      rt.targetVel = 0;
      kick();
    };
    const onVisibility = () => {
      const pageVisible = document.visibilityState !== "hidden";
      store.setActive(rt.visible && pageVisible);
      if (pageVisible) kick();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (disposed || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      // Không chiếm Home/End khi focus đang ở liên kết/nút (giữ điều hướng bàn phím chuẩn).
      if (
        (e.key === "Home" || e.key === "End") &&
        t?.closest?.("a, button, [role='button'], [role='tab']")
      ) return;
      const cur = activeIdxRef.current;
      const last = SPANS.length - 1;
      const curP = apiRef.current?.rt.cur ?? 0;
      const base = Math.min(last, Math.max(0, lastBeatRef.current));
      if (e.key === "ArrowRight") {
        if (atEndRef.current) goToBeat(base);
        else if (cur < 0) {
          // Từ title card: tới cảnh kế tiếp theo vị trí; từ dải seam: tới cảnh 06
          const next = SPANS.findIndex((s) => s.fromP > curP + 1e-4);
          goToBeat(next < 0 ? last : next);
        } else goToBeat(Math.min(last, cur + 1));
      } else if (e.key === "ArrowLeft") {
        if (atEndRef.current) goToBeat(base);
        else if (cur < 0) {
          // Từ title card: cảnh 01; từ dải seam: cảnh 05
          let prev = 0;
          for (const s of SPANS) if (s.toP <= curP + 1e-4) prev = s.index;
          goToBeat(prev);
        } else goToBeat(Math.max(0, cur - 1));
      } else if (e.key === "Home") restart();
      else if (e.key === "End") goToEnd();
      else return;
      e.preventDefault();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("visibilitychange", onVisibility);

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === "function") {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          const vis = Boolean(entry?.isIntersecting);
          rt.visible = vis;
          store.setActive(vis && document.visibilityState !== "hidden");
          if (vis) kick();
        },
        { rootMargin: "10% 0px" },
      );
      io.observe(section);
    } else {
      store.setActive(true);
    }

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver === "function") {
      ro = new ResizeObserver(() => {
        measure();
        rt.target = readRaw();
        rt.prevTarget = rt.target;
        rt.targetVel = 0;
        kick();
      });
      ro.observe(section);
      ro.observe(stage);
    }

    store.setFocus(progressToFrame(rt.cur, FRAME_COUNT, CINEMA_SEGMENTS));
    kick();

    return () => {
      disposed = true;
      apiRef.current = null;
      if (eagerTimer) window.clearTimeout(eagerTimer);
      if (rt.raf) cancelAnimationFrame(rt.raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibility);
      io?.disconnect();
      ro?.disconnect();
      // Không dispose store ở đây: nó sống qua các lần chuyển chế độ (xem storeRef);
      // chỉ dừng tải. Dispose khi đổi tier (ở lần vào cinema tới) hoặc khi unmount.
      store.setActive(false);
      renderer.destroy();
      resetInline();
    };
  }, [mode, tier, els, resetInline, goToBeat, goToEnd, restart]);

  // Dispose frame store khi component unmount hẳn.
  useEffect(() => {
    return () => {
      storeRef.current?.store.dispose();
      storeRef.current = null;
    };
  }, []);

  // 3) Cuộn tới đúng chỗ khi chuyển chế độ (sau khi DOM đã đổi bố cục)
  useEffect(() => {
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;
    const raf = requestAnimationFrame(() => {
      if (pending.kind === "end") {
        document.querySelector<HTMLElement>(".cinema-end-panel")?.scrollIntoView({ block: "center", behavior: "auto" });
        return;
      }
      if (pending.kind === "beat") {
        const beat = CINEMA_BEATS[Math.min(CINEMA_BEATS.length - 1, Math.max(0, pending.index))];
        // Trong chế độ đọc: ưu tiên phần chữ của cảnh để không lỡ mất ngữ cảnh
        const li = document.querySelector<HTMLElement>(`[data-cinema-beat="${beat.id}"]`);
        li?.scrollIntoView({ block: "center", behavior: "auto" });
        return;
      }
      const section = els.section.current;
      const stage = els.stage.current;
      if (!section) return;
      const total = Math.max(1, section.offsetHeight - (stage?.offsetHeight ?? 0));
      const top = window.scrollY + section.getBoundingClientRect().top + clamp01(pending.p) * total;
      window.scrollTo({ top, behavior: "auto" });
      const api = apiRef.current;
      if (api) {
        api.rt.cur = pending.p;
        api.rt.vel = 0;
        api.rt.target = pending.p;
        api.rt.targetVel = 0;
        api.rt.prevTarget = pending.p;
        api.rt.lastFloatFrame = progressToFrameFloat(pending.p, FRAME_COUNT, CINEMA_SEGMENTS);
        api.rt.frameVel = 0;
        api.rt.omega = CINEMA_TUNING.springOmega;
        api.kick();
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [mode, els.section, els.stage]);

  // 4) Cầu debug (?debug=1) — e2e và đo đạc; không tồn tại ở chế độ thường
  useEffect(() => {
    if (!debugRef.current) return;
    const read = (): DebugApi => {
      const api = apiRef.current;
      return {
        debug: true,
        tier,
        mode: modeRef.current,
        p: api ? api.rt.cur : 0,
        target: api ? api.rt.target : 0,
        vel: api ? api.rt.vel : 0,
        targetVel: api ? api.rt.targetVel : 0,
        frameVel: api ? api.rt.frameVel : 0,
        frame: els.canvas.current?.dataset.frame,
        store: api ? api.store.stats() : null,
        gotoProgress: (p: number) => {
          scrollToProgress(p, false);
          api?.kick();
        },
        gotoBeat: (index: number) => goToBeat(index),
        toggleMode,
        restart,
      };
    };
    const target = window as unknown as { __cinemaDebug?: () => DebugApi };
    target.__cinemaDebug = read;
    return () => {
      delete target.__cinemaDebug;
    };
  }, [tier, els.canvas, scrollToProgress, goToBeat, toggleMode, restart]);

  return { mode, tier, activeIdx, atEnd, toggleMode, goToBeat, goToEnd, restart };
}
