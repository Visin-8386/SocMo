"use client";

/**
 * Engine của trang demo /demo-cuon:
 *  - chọn chế độ ban đầu (article / cinema) và tier ảnh từ môi trường + lựa chọn trong phiên
 *  - vòng rAF đọc tiến độ cuộn thật (sticky + runway), damping, vẽ khung qua canvas
 *  - điều khiển lớp chữ từng cảnh, title card, seam, thẻ kết, ray tiến độ bằng DOM trực tiếp
 *    (không re-render mỗi khung; chỉ ghi style khi giá trị đổi)
 *  - bàn phím: ←/→ cảnh trước/sau, Home về đầu, End tới thẻ kết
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
  CINEMA_END,
  CINEMA_HINT,
  CINEMA_INTRO,
  CINEMA_SEAM,
  CINEMA_SEGMENTS,
  CINEMA_SOURCE,
  CINEMA_TIERS,
  CINEMA_TUNING,
} from "@/data/demo-cuon";
import {
  beatAt,
  beatMotion,
  clamp01,
  damp,
  endCardOpacity,
  hintOpacity,
  progressToFrame,
  railFill,
  seamOpacity,
  windowFadeOut,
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

const FRAME_COUNT = CINEMA_SOURCE.frameCount;
const STORAGE_KEY = "demo-cuon:mode";

export interface CinemaElements {
  section: RefObject<HTMLElement | null>;
  stage: RefObject<HTMLDivElement | null>;
  scale: RefObject<HTMLDivElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
  ambient: RefObject<HTMLCanvasElement | null>;
  seam: RefObject<HTMLDivElement | null>;
  hint: RefObject<HTMLDivElement | null>;
  intro: RefObject<HTMLElement | null>;
  beatCopies: RefObject<Array<HTMLDivElement | null>>;
  endPanel: RefObject<HTMLDivElement | null>;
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
  target: number;
  drawnFrame: number;
  ambientFrame: number;
  raf: number;
  running: boolean;
  lastTs: number;
  tau: number;
  visible: boolean;
}

interface DebugApi {
  debug: boolean;
  tier: CinemaTierName;
  mode: CinemaMode;
  p: number;
  target: number;
  frame: string | undefined;
  store: ReturnType<CinemaFrameStore["stats"]> | null;
  gotoProgress: (p: number) => void;
  gotoBeat: (index: number) => void;
  toggleMode: () => void;
  restart: () => void;
}

type PendingSwitch = { kind: "beat"; index: number } | { kind: "progress"; p: number };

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

  /** Xoá mọi style đặt trực tiếp bởi engine để chế độ đọc hiển thị đúng CSS tĩnh. */
  const resetInline = useCallback(() => {
    for (const el of els.beatCopies.current ?? []) {
      if (!el) continue;
      el.style.opacity = "";
      el.style.transform = "";
    }
    if (els.endPanel.current) {
      els.endPanel.current.style.opacity = "";
      els.endPanel.current.style.transform = "";
      els.endPanel.current.inert = false;
    }
    if (els.intro.current) {
      els.intro.current.style.opacity = "";
      els.intro.current.style.pointerEvents = "";
    }
    if (els.seam.current) els.seam.current.style.opacity = "";
    if (els.scale.current) els.scale.current.style.transform = "";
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
        api.rt.tau = CINEMA_TUNING.tauJump;
        api.kick();
      }
    },
    [scrollToProgress],
  );

  const goToEnd = useCallback(() => {
    scrollToProgress(0.985, true);
    const api = apiRef.current;
    if (api) {
      api.rt.tau = CINEMA_TUNING.tauJump;
      api.kick();
    }
  }, [scrollToProgress]);

  const restart = useCallback(() => {
    scrollToProgress(0, true);
    const api = apiRef.current;
    if (api) {
      api.rt.tau = CINEMA_TUNING.tauJump;
      api.kick();
    }
  }, [scrollToProgress]);

  const toggleMode = useCallback(() => {
    const curMode = modeRef.current;
    if (curMode === "cinema") {
      pendingRef.current = { kind: "beat", index: Math.max(0, activeIdxRef.current) };
      modeRef.current = "article";
      writeStoredMode("article");
      setMode("article");
    } else {
      const idx = Math.min(SPANS.length - 1, Math.max(0, activeIdxRef.current));
      const p = atEndRef.current ? 0.97 : (SPANS[idx].fromP + SPANS[idx].toP) / 2;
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
    const renderer = createRenderer(canvas, els.ambient.current);
    if (!renderer) {
      modeRef.current = "article";
      writeStoredMode("article");
      setMode("article");
      return;
    }
    renderer.setSourceSize(dims.width, dims.height);

    let disposed = false;

    const readRaw = (): number => {
      const total = section.offsetHeight - stage.offsetHeight;
      if (total <= 1) return 0;
      const rect = section.getBoundingClientRect();
      return clamp01(-rect.top / total);
    };

    const initial = readRaw();
    const rt: Runtime = {
      cur: initial,
      target: initial,
      drawnFrame: -1,
      ambientFrame: -999,
      raf: 0,
      running: false,
      lastTs: 0,
      tau: CINEMA_TUNING.tau,
      visible: true,
    };

    const store = new CinemaFrameStore({
      baseUrl: CINEMA_ASSET_BASE,
      tier,
      frameCount: FRAME_COUNT,
      assetVersion: CINEMA_ASSET_VERSION,
      pad: dims.pad,
      cacheSize: dims.cacheSize,
      onDirty: () => {
        if (!disposed) kick();
      },
      onFatal: () => {
        if (disposed) return;
        modeRef.current = "article";
        writeStoredMode("article");
        setMode("article");
      },
    });

    const apply = (p: number) => {
      // Title card (tiêu đề trang nằm trên khung hình đầu ở chế độ chiếu phim)
      const intro = els.intro.current;
      if (intro) {
        const io = windowFadeOut(p, CINEMA_INTRO.fadeFromP, CINEMA_INTRO.fadeToP);
        setStyle(intro, "opacity", io.toFixed(3));
        setStyle(intro, "pointerEvents", io <= 0 ? "none" : "");
      }

      // Lớp chữ từng cảnh
      for (let i = 0; i < SPANS.length; i += 1) {
        const el = els.beatCopies.current?.[i];
        const span = SPANS[i];
        if (!el || !span) continue;
        const q = (p - span.fromP) / (span.toP - span.fromP);
        if (q < -0.02 || q > 1.06) {
          if (el.style.opacity !== "0") {
            setStyle(el, "opacity", "0");
            setStyle(el, "transform", "translate3d(0,0,0)");
          }
          continue;
        }
        const beat = CINEMA_BEATS[i];
        const m = beatMotion(clamp01(q), {
          enter: beat.enter,
          exit: beat.exit,
          isFirst: false,
          isLast: false,
        });
        setStyle(el, "opacity", m.opacity.toFixed(3));
        setStyle(el, "transform", `translate3d(0, ${m.y.toFixed(2)}px, 0)`);
      }

      // Thẻ kết
      const endPanel = els.endPanel.current;
      if (endPanel) {
        const eo = endCardOpacity(p, CINEMA_END.fromP);
        setStyle(endPanel, "opacity", eo.toFixed(3));
        setStyle(endPanel, "transform", `translate3d(0, ${((1 - eo) * 18).toFixed(2)}px, 0)`);
        const shouldInert = p < CINEMA_TUNING.endInertFromP;
        if (endPanel.inert !== shouldInert) endPanel.inert = shouldInert;
      }

      // Seam che cú cắt cứng
      setStyle(els.seam.current, "opacity", seamOpacity(p, CINEMA_SEAM).toFixed(3));

      // Gợi ý cuộn: giữ qua title card + cảnh 01 rồi mới tắt
      setStyle(els.hint.current, "opacity", hintOpacity(p, CINEMA_HINT.holdUntilP, CINEMA_HINT.goneByP).toFixed(3));

      // Hiệu ứng "bay" nhẹ. Đến thẻ kết (p > 0,90): nâng khung hình lên một nhịp (kèm zoom vừa đủ
      // để không hở mép) cho chủ thể ở nửa dưới khung (quầy, đầu bếp, cửa sổ) lộ ra trên thẻ.
      // Chỉ làm trên màn rộng ≥ 768px: dải phim di động nằm sát topbar, nâng lên sẽ chui dưới topbar.
      if (els.scale.current) {
        const s = CINEMA_TUNING.scaleFrom - (CINEMA_TUNING.scaleFrom - 1) * p;
        const liftT = p <= CINEMA_END.fromP ? 0 : clamp01((p - CINEMA_END.fromP) / (1 - CINEMA_END.fromP));
        const liftOn = liftT > 0 && window.matchMedia("(min-width: 768px)").matches;
        if (liftOn) {
          const eased = liftT * liftT * (3 - 2 * liftT);
          const lift = eased * 0.085;
          const H = els.stage.current?.clientHeight || window.innerHeight;
          const zoom = s * (1 + 2 * lift);
          setStyle(
            els.scale.current,
            "transform",
            `translate3d(0, ${(-lift * H).toFixed(2)}px, 0) scale(${zoom.toFixed(4)})`,
          );
        } else {
          setStyle(els.scale.current, "transform", `scale(${s.toFixed(4)})`);
        }
      }

      // Ray tiến độ: 6 đốt cảnh + đốt HẾT (thẻ kết) cùng một hệ
      for (let i = 0; i <= SPANS.length; i += 1) {
        const fill = els.railFills.current?.[i];
        if (!fill) continue;
        const f = i < SPANS.length ? railFill(p, SPANS[i].fromP, SPANS[i].toP) : railFill(p, CINEMA_END.fromP, 1);
        setStyle(fill, "transform", `scaleX(${f.toFixed(4)})`);
      }

      // Trạng thái React chỉ đổi khi đổi cảnh / tới thẻ kết (không theo từng khung)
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

    const draw = () => {
      const frame = progressToFrame(rt.cur, FRAME_COUNT, CINEMA_SEGMENTS);
      store.setFocus(frame);
      const res = store.resolve(frame);
      if (!res) return;
      if (res.frame === rt.drawnFrame) return;
      renderer.draw(res.source);
      // Nền ambient chỉ cần đổi mỗi ≥ 4 khung (mượt là đủ, tiết kiệm raster)
      if (Math.abs(res.frame - rt.ambientFrame) >= 4) {
        renderer.drawAmbient(res.source);
        rt.ambientFrame = res.frame;
      }
      rt.drawnFrame = res.frame;
      canvas.dataset.frame = String(res.frame);
      canvas.dataset.ready = "true";
    };

    const tick = (ts: number) => {
      if (disposed) return;
      rt.raf = 0;
      const dt = rt.lastTs ? Math.min(Math.max((ts - rt.lastTs) / 1000, 0), 0.05) : 0;
      rt.lastTs = ts;
      rt.target = readRaw();
      rt.cur = damp(rt.cur, rt.target, dt, rt.tau);
      if (rt.tau !== CINEMA_TUNING.tau && Math.abs(rt.target - rt.cur) < CINEMA_TUNING.settleEpsilon * 6) {
        rt.tau = CINEMA_TUNING.tau;
      }
      if (Math.abs(rt.target - rt.cur) < CINEMA_TUNING.settleEpsilon) rt.cur = rt.target;
      apply(rt.cur);
      draw();
      if (rt.cur === rt.target) {
        rt.running = false;
        return;
      }
      rt.raf = requestAnimationFrame(tick);
    };

    const kick = () => {
      if (disposed || rt.running || !rt.visible || document.visibilityState === "hidden") return;
      rt.running = true;
      rt.lastTs = 0;
      rt.raf = requestAnimationFrame(tick);
    };

    apiRef.current = { rt, kick, store };

    const onScroll = () => {
      // Chỉ khi người dùng thực sự rời title card mới tải toàn bộ bộ khung
      if (readRaw() > 0.005) store.setEager(true);
      kick();
    };
    const onResize = () => {
      rt.target = readRaw();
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
        rt.target = readRaw();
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
      if (rt.raf) cancelAnimationFrame(rt.raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibility);
      io?.disconnect();
      ro?.disconnect();
      store.dispose();
      renderer.destroy();
      resetInline();
    };
  }, [mode, tier, els, resetInline, goToBeat, goToEnd, restart]);

  // 3) Cuộn tới đúng chỗ khi chuyển chế độ (sau khi DOM đã đổi bố cục)
  useEffect(() => {
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;
    const raf = requestAnimationFrame(() => {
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
        api.rt.target = pending.p;
        api.rt.tau = CINEMA_TUNING.tau;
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
