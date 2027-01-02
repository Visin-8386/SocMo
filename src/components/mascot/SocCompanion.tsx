"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, useMotionValue } from "motion/react";
import { SocMascot3D, type MascotApi } from "./SocMascot3D";
import { useMediaFlags } from "@/hooks/useMediaFlags";
import { CFG, decide, hopMs, measure, type Rect, type Spot } from "./soc-planner";
import { collectGeometry, toViewportRects, type DocEntry } from "./soc-geometry";

/** Kích thước gốc của khung sóc; mọi cỡ 140/116/96/88/80 được thể hiện bằng scale. */
const REF_SIZE = 140;
const MAX_TILT = 8;

interface Pose {
  x: number;
  y: number;
  s: number;
  faded: boolean;
}

interface HopState {
  from: { x: number; y: number; s: number };
  to: { x: number; y: number; s: number };
  fromOpacity: number;
  toOpacity: number;
  start: number;
  duration: number;
  arc: number;
}

/**
 * Sóc Mơ 3D đồng hành: đứng cố định trên màn hình (position: fixed), KHÔNG đuổi
 * theo nội dung lúc cuộn nên không bao giờ trễ; chỉ nghiêng nhẹ theo tốc độ (±8°).
 * Sau khi cuộn lắng (140ms không có scroll) mới tính một lần từ hình học đã cache
 * theo toạ độ tài liệu: độ dời ròng >= 0,35 màn hình thì nhảy zigzag sang bên kia,
 * chọn chỗ sạch chữ / không đè nút. Một cung nhảy duy nhất 400–650ms.
 */
export function SocCompanion({ completedCount }: { completedCount: number }) {
  const pathname = usePathname();
  const flags = useMediaFlags();

  const xMV = useMotionValue(0);
  const yMV = useMotionValue(0);
  const scaleXMV = useMotionValue(1);
  const scaleYMV = useMotionValue(1);
  const rotateMV = useMotionValue(0);
  const opacityMV = useMotionValue(0);

  const [faded, setFaded] = useState(false);

  const apiRef = useRef<MascotApi | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const fadedRef = useRef(false);
  const visualRef = useRef({ x: 0, y: 0, s: REF_SIZE });
  const poseRef = useRef<Pose | null>(null);
  const preDragPoseRef = useRef<Pose | null>(null);
  const hopRef = useRef<HopState | null>(null);
  const hopRafRef = useRef<number | null>(null);
  const hopTimerRef = useRef<number | null>(null);
  const tiltRafRef = useRef<number | null>(null);
  const tiltRef = useRef(0);
  const settleTimerRef = useRef<number | null>(null);
  const pendingTimerRef = useRef<number | null>(null);
  const invalidateTimerRef = useRef<number | null>(null);
  const geomRef = useRef<DocEntry[]>([]);
  const lastHopAtRef = useRef(0);
  const anchorScrollRef = useRef(0);
  const continuousDistRef = useRef(0);
  const lastScrollRef = useRef({ y: 0, t: 0 });
  const draggingRef = useRef(false);
  const dragAnchorRef = useRef<number | null>(null);
  const focusElRef = useRef<HTMLElement | null>(null);
  const hiddenAtRef = useRef<number | null>(null);
  const playedMilestonesRef = useRef<Set<string>>(new Set());
  const prevPathnameRef = useRef<string | null>(null);
  const prevCompletedRef = useRef(completedCount);
  const lastReactRef = useRef(0);
  const lastDodgeAtRef = useRef(0);
  const forceDodgeRef = useRef(false);
  const geomSigRef = useRef("");
  const settleRef = useRef<() => void>(() => {});

  const clearSettleTimer = useCallback(() => {
    if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = null;
  }, []);

  const clearHopRaf = useCallback(() => {
    if (hopRafRef.current !== null) cancelAnimationFrame(hopRafRef.current);
    hopRafRef.current = null;
    if (hopTimerRef.current !== null) window.clearTimeout(hopTimerRef.current);
    hopTimerRef.current = null;
  }, []);

  const clearAllTimers = useCallback(() => {
    clearSettleTimer();
    clearHopRaf();
    if (pendingTimerRef.current !== null) window.clearTimeout(pendingTimerRef.current);
    pendingTimerRef.current = null;
    if (invalidateTimerRef.current !== null) window.clearTimeout(invalidateTimerRef.current);
    invalidateTimerRef.current = null;
    if (tiltRafRef.current !== null) cancelAnimationFrame(tiltRafRef.current);
    tiltRafRef.current = null;
    tiltRef.current = 0;
    rotateMV.set(0);
  }, [clearHopRaf, clearSettleTimer, rotateMV]);

  /** Ghi trực tiếp transform để sóc vẫn về đúng đích ngay cả khi rAF bị nghẽn trên máy yếu. */
  const writeVisual = useCallback(
    (x: number, y: number, scaleX: number, scaleY: number, rotate: number, opacity: number) => {
      xMV.set(x);
      yMV.set(y);
      scaleXMV.set(scaleX);
      scaleYMV.set(scaleY);
      rotateMV.set(rotate);
      opacityMV.set(opacity);
      const wrap = wrapRef.current;
      if (wrap) {
        wrap.style.transform = `translateX(${x}px) translateY(${y}px)`;
        wrap.style.opacity = String(opacity);
        const inner = wrap.firstElementChild as HTMLElement | null;
        if (inner) {
          inner.style.transformOrigin = "top left";
          inner.style.transform = `scaleX(${scaleX}) scaleY(${scaleY}) rotate(${rotate}deg)`;
        }
      }
    },
    [opacityMV, rotateMV, scaleXMV, scaleYMV, xMV, yMV],
  );

  const applyPose = useCallback(
    (p: Pose) => {
      visualRef.current = { x: p.x, y: p.y, s: p.s };
      const scale = p.s / REF_SIZE;
      writeVisual(p.x, p.y, scale, scale, 0, p.faded ? 0.4 : 1);
      if (p.faded !== fadedRef.current) {
        fadedRef.current = p.faded;
        setFaded(p.faded);
      }
    },
    [writeVisual],
  );

  /** Hình học cache + ô đang focus + đảo 3D kéo được (luôn tính là vùng bấm được). */
  const viewportRects = useCallback((): Rect[] => {
    const extra: Rect[] = [];
    const focused = focusElRef.current;
    if (focused?.isConnected) {
      const r = focused.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) extra.push([r.left, r.top, r.right, r.bottom, 3]);
    }
    // Đảo 3D nằm trong khối aria-hidden nên bị soc-geometry bỏ qua; vẫn phải
    // coi là vùng tương tác (trọng số 3) để Sóc không đậu đè lên lúc xoay đảo.
    document.querySelectorAll<HTMLElement>(".island-3d-stage").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) extra.push([r.left, r.top, r.right, r.bottom, 3]);
    });
    return toViewportRects(geomRef.current, window.scrollY, extra);
  }, []);

  const invalidate = useCallback((): boolean => {
    const next = collectGeometry(wrapRef.current);
    let sig = next.length + ":";
    for (let i = 0; i < next.length; i += Math.max(1, Math.floor(next.length / 40))) {
      const e = next[i];
      sig += `${Math.round(e.t)}|`;
    }
    const changed = sig !== geomSigRef.current;
    geomSigRef.current = sig;
    geomRef.current = next;
    return changed;
  }, []);

  const initialSpot = useCallback((): Spot => {
    const view = { w: window.innerWidth, h: window.innerHeight };
    const spot = decide({
      view,
      rects: viewportRects(),
      cur: { x: -999, y: -999, s: REF_SIZE, hidden: true },
      moved: 0,
    });
    return (
      spot ?? { x: view.w - 88 - 24, y: view.h - 88 - 8, s: 88, faded: true, why: "park" }
    );
  }, [viewportRects]);

  /** Đặt lại ngay, không bay (resize/zoom/khởi tạo/nhấp đúp về chỗ cũ). */
  const placeInstant = useCallback(
    (spot: Spot) => {
      clearAllTimers();
      hopRef.current = null;
      const pose: Pose = {
        x: spot.x,
        y: spot.y,
        s: spot.s,
        faded: Boolean(spot.faded),
      };
      poseRef.current = pose;
      applyPose(pose);
      anchorScrollRef.current = window.scrollY;
      lastHopAtRef.current = performance.now();
      continuousDistRef.current = 0;
      dragAnchorRef.current = null;
      forceDodgeRef.current = false;
    },
    [applyPose, clearAllTimers],
  );

  const runHopRaf = useCallback(() => {
    clearHopRaf();
    const hop = hopRef.current;
    if (!hop) return;
    const finish = () => {
      clearHopRaf();
      hopRef.current = null;
      const target = hop.to;
      const finalScale = target.s / REF_SIZE;
      writeVisual(target.x, target.y, finalScale, finalScale, tiltRef.current, hop.toOpacity);
      visualRef.current = { ...target };
      // Bảo đảm cuối cung không đè nút / không che chữ nặng nếu bố cục vừa đổi lúc bay.
      const landed = measure(target.x, target.y, target.s, viewportRects());
      if (landed.hit > 0.02 || landed.text > 0.3) {
        forceDodgeRef.current = true;
        pendingTimerRef.current = window.setTimeout(() => {
          pendingTimerRef.current = null;
          settleRef.current();
        }, 20);
      }
    };
    const step = () => {
      hopRafRef.current = null;
      const h = hopRef.current;
      if (!h || document.hidden) return;
      const t = Math.min(1, Math.max(0, (performance.now() - h.start) / h.duration));
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const x = h.from.x + (h.to.x - h.from.x) * e;
      const y = h.from.y + (h.to.y - h.from.y) * e - h.arc * Math.sin(Math.PI * t);
      const base = h.from.s + (h.to.s - h.from.s) * e;
      const stretch = 1 + 0.02 * Math.sin(Math.PI * t);
      // Nhún một nhịp ngắn lúc đáp xuống
      const land = t > 0.86 ? Math.sin(((t - 0.86) / 0.14) * Math.PI) : 0;
      const scaleX = (base / REF_SIZE) * stretch * (1 + 0.05 * land);
      const scaleY = (base / REF_SIZE) * stretch * (1 - 0.08 * land);
      // Nghiêng theo hướng bay nhưng không để góc xoay đẩy khung ra ngoài viewport/header.
      const clearance = Math.min(
        x - CFG.margin,
        y - CFG.header,
        window.innerWidth - (x + base) - CFG.margin,
        window.innerHeight - (y + base) - CFG.margin,
      );
      const maxLean = Math.max(0, (clearance / (base * 0.14)) * MAX_TILT);
      const lean =
        (h.to.x >= h.from.x ? 1 : -1) *
        Math.min(MAX_TILT * Math.sin(Math.PI * t), maxLean);

      visualRef.current = { x, y, s: base };
      writeVisual(x, y, scaleX, scaleY, lean, h.fromOpacity + (h.toOpacity - h.fromOpacity) * e);

      if (t < 1) hopRafRef.current = requestAnimationFrame(step);
      else finish();
    };
    // Bảo đảm kết thúc đúng hạn ngay cả khi rAF bị nghẽn (máy yếu / tab nền).
    hopTimerRef.current = window.setTimeout(finish, hop.duration + 30);
    hopRafRef.current = requestAnimationFrame(step);
  }, [clearHopRaf, viewportRects, writeVisual]);

  const launch = useCallback(
    (spot: Spot, now = performance.now()) => {
      if (document.hidden) return;
      // Né do nội dung đổi được tiết chế, nhưng CHỈ tính từ lúc thực sự nhảy
      // (không tính lúc bị hoãn vì cooldown nếu không thì cú né bị mất).
      if (!forceDodgeRef.current && (spot.why === "dodge" || spot.why === "zig-fallback")) {
        if (now - lastDodgeAtRef.current < 800) return;
      }
      forceDodgeRef.current = false;
      const cooldownLeft = CFG.cooldownMs - (now - lastHopAtRef.current);
      if (cooldownLeft > 0) {
        if (pendingTimerRef.current !== null) window.clearTimeout(pendingTimerRef.current);
        pendingTimerRef.current = window.setTimeout(() => {
          pendingTimerRef.current = null;
          // Tính lại tại thời điểm thực hiện: đi tiếp từ vị trí hiện tại, không lấy đà lại.
          settleRef.current();
        }, cooldownLeft);
        return;
      }

      const from = { ...visualRef.current };
      const to = { x: spot.x, y: spot.y, s: spot.s };
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      const targetFaded = Boolean(spot.faded);
      if (distance < 4 && targetFaded === fadedRef.current) return;
      // Đang bay về đúng đích này rồi thì không khởi động lại cung bay.
      if (
        hopRef.current &&
        poseRef.current &&
        Math.hypot(poseRef.current.x - to.x, poseRef.current.y - to.y) < 2 &&
        poseRef.current.s === to.s
      ) {
        return;
      }

      const duration = hopMs(from, to);
      // Đỉnh cung không vượt lên trên header và không ra ngoài viewport.
      const maxArc = Math.max(0, Math.min(from.y, to.y) - CFG.header - 4);
      const arc = Math.min(Math.max(24, distance * 0.12), maxArc);
      lastHopAtRef.current = now;
      if (spot.why === "dodge" || spot.why === "zig-fallback") lastDodgeAtRef.current = now;
      anchorScrollRef.current = window.scrollY;
      continuousDistRef.current = 0;
      poseRef.current = { ...to, faded: targetFaded };
      if (targetFaded !== fadedRef.current) {
        fadedRef.current = targetFaded;
        setFaded(targetFaded);
      }
      hopRef.current = {
        from,
        to,
        fromOpacity: opacityMV.get(),
        toOpacity: targetFaded ? 0.4 : 1,
        start: now,
        duration,
        arc,
      };
      if (tiltRafRef.current !== null) {
        cancelAnimationFrame(tiltRafRef.current);
        tiltRafRef.current = null;
      }
      tiltRef.current = 0;
      apiRef.current?.play("jump");
      window.dispatchEvent(
        new CustomEvent("soc-hop", { detail: { from, to, duration, arc, why: spot.why } }),
      );
      runHopRaf();
    },
    [opacityMV, runHopRaf],
  );

  /** Quyết định một lần khi cuộn đã lắng hoặc sau khi nội dung đổi. */
  const settle = useCallback(() => {
    if (document.hidden || draggingRef.current) return;
    if (dragAnchorRef.current !== null) {
      const movedSinceDrop = Math.abs(window.scrollY - dragAnchorRef.current);
      if (movedSinceDrop < window.innerHeight) return; // giữ chỗ người dùng đặt
      anchorScrollRef.current = dragAnchorRef.current;
      dragAnchorRef.current = null;
    }
    const view = { w: window.innerWidth, h: window.innerHeight };
    const spot = decide({
      view,
      rects: viewportRects(),
      cur: poseRef.current ?? { ...visualRef.current },
      moved: window.scrollY - anchorScrollRef.current,
    });
    if (spot) launch(spot);
  }, [launch, viewportRects]);

  useEffect(() => {
    settleRef.current = settle;
  }, [settle]);

  const clampedTilt = useCallback((raw: number): number => {
    const p = visualRef.current;
    const clearance = Math.min(
      p.x - CFG.margin,
      p.y - CFG.header,
      window.innerWidth - (p.x + p.s) - CFG.margin,
      window.innerHeight - (p.y + p.s) - CFG.margin,
    );
    const max = Math.max(0, (clearance / (p.s * 0.14)) * MAX_TILT);
    return Math.max(-max, Math.min(max, raw));
  }, []);

  const decayTilt = useCallback(() => {
    if (tiltRafRef.current !== null || hopRef.current) return;
    const step = () => {
      tiltRafRef.current = null;
      if (hopRef.current) return;
      tiltRef.current *= 0.78;
      if (Math.abs(tiltRef.current) < 0.15) {
        tiltRef.current = 0;
        rotateMV.set(0);
        return;
      }
      rotateMV.set(tiltRef.current);
      tiltRafRef.current = requestAnimationFrame(step);
    };
    tiltRafRef.current = requestAnimationFrame(step);
  }, [rotateMV]);

  // Gộp phần bù kéo của engine vào khung bao để vị trí logic luôn khớp hình thấy được.
  const foldDragOffset = useCallback(() => {
    const host = wrapRef.current?.querySelector("soc-mascot-3d");
    if (!host) return null;
    const r = host.getBoundingClientRect();
    if (r.width <= 0) return null;
    const x = Math.max(0, Math.min(window.innerWidth - r.width, r.left));
    const y = Math.max(CFG.header, Math.min(window.innerHeight - r.height, r.top));
    const pose: Pose = { x, y, s: r.width, faded: false };
    xMV.set(x);
    yMV.set(y);
    const scale = r.width / REF_SIZE;
    scaleXMV.set(scale);
    scaleYMV.set(scale);
    visualRef.current = { x, y, s: r.width };
    poseRef.current = pose;
    apiRef.current?.clearDragOffset();
    return pose;
  }, [apiRef, scaleXMV, scaleYMV, xMV, yMV]);

  // Tương tác kéo/thả/nhấp đúp do engine phát ra.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onDragStart = (event: Event) => {
      preDragPoseRef.current = poseRef.current;
      draggingRef.current = true;
      clearAllTimers();
      hopRef.current = null;
      const current = foldDragOffset() ?? poseRef.current;
      if (current) {
        poseRef.current = current;
        apiRef.current?.foldDragOffset();
        (event as CustomEvent<{ folded: boolean }>).detail.folded = true;
      }
    };
    const onDrop = (event: Event) => {
      draggingRef.current = false;
      const detail = (event as CustomEvent<{ x: number; y: number } | null>).detail;
      if (detail && (detail.x || detail.y)) foldDragOffset();
      dragAnchorRef.current = window.scrollY;
      anchorScrollRef.current = window.scrollY;
      lastHopAtRef.current = performance.now();
      clearSettleTimer();
      apiRef.current?.play("wave");
    };
    const onCancel = (event: Event) => {
      draggingRef.current = false;
      const detail = (event as CustomEvent<{ x: number; y: number } | null>).detail;
      if (detail && (detail.x || detail.y)) foldDragOffset();
      dragAnchorRef.current = window.scrollY;
      anchorScrollRef.current = window.scrollY;
      lastHopAtRef.current = performance.now();
      clearSettleTimer();
    };
    const onResume = () => {
      draggingRef.current = false;
      apiRef.current?.clearDragOffset();
      placeInstant(preDragPoseRef.current ?? initialSpot());
    };
    el.addEventListener("socdragstart", onDragStart);
    el.addEventListener("socdrop", onDrop);
    el.addEventListener("socdragcancel", onCancel);
    el.addEventListener("socresume", onResume);
    return () => {
      el.removeEventListener("socdragstart", onDragStart);
      el.removeEventListener("socdrop", onDrop);
      el.removeEventListener("socdragcancel", onCancel);
      el.removeEventListener("socresume", onResume);
    };
  }, [clearAllTimers, clearSettleTimer, foldDragOffset, initialSpot, placeInstant]);

  // Khởi tạo tại chỗ (không bay) và làm mới cache khi bố cục / font / nội dung đổi.
  useEffect(() => {
    if (!flags.mounted || flags.narrow || flags.coarsePointer || flags.reducedMotion) return;
    invalidate();
    placeInstant(initialSpot());
    lastScrollRef.current = { y: window.scrollY, t: performance.now() };

    const scheduleCheck = () => {
      if (invalidateTimerRef.current !== null) window.clearTimeout(invalidateTimerRef.current);
      invalidateTimerRef.current = window.setTimeout(() => {
        invalidateTimerRef.current = null;
        // Nội dung đổi hình học (quiz/tab/ResizeObserver) mà chỗ đứng thành xấu thì né.
        if (invalidate()) {
          const cur = poseRef.current ?? { ...visualRef.current };
          if (measure(cur.x, cur.y, cur.s, viewportRects()).text > 0.3) {
            forceDodgeRef.current = true;
          }
          settle();
        }
      }, 120);
    };

    const main = document.getElementById("main-content");
    const ro = new ResizeObserver(scheduleCheck);
    if (main) ro.observe(main);
    const mo = new MutationObserver(scheduleCheck);
    if (main) mo.observe(main, {
      childList: true,
      subtree: true,
      characterData: true,
      // Không theo dõi "style": animation/transition đổi style mỗi khung sẽ kích hoạt
      // collectGeometry toàn DOM; ResizeObserver ở trên đã lo thay đổi kích thước.
      attributes: true,
      attributeFilter: ["class", "aria-pressed", "aria-expanded", "hidden"],
    });
    void document.fonts?.ready.then(scheduleCheck);

    return () => {
      ro.disconnect();
      mo.disconnect();
      if (invalidateTimerRef.current !== null) window.clearTimeout(invalidateTimerRef.current);
      invalidateTimerRef.current = null;
    };
  }, [flags.mounted, flags.narrow, flags.coarsePointer, flags.reducedMotion, invalidate, initialSpot, placeInstant, settle, viewportRects]);

  // Cuộn: không đuổi theo nội dung, chỉ nghiêng nhẹ; lắng 140ms mới lập kế hoạch.
  useEffect(() => {
    if (!flags.mounted || flags.narrow || flags.coarsePointer || flags.reducedMotion) return;

    const onScroll = () => {
      const now = performance.now();
      const y = window.scrollY;
      const dt = Math.max(8, now - lastScrollRef.current.t);
      const dy = y - lastScrollRef.current.y;
      lastScrollRef.current = { y, t: now };
      continuousDistRef.current += Math.abs(dy);

      if (!hopRef.current && draggingRef.current === false) {
        tiltRef.current = clampedTilt(Math.max(-MAX_TILT, Math.min(MAX_TILT, (dy / dt) * 1.6)));
        rotateMV.set(tiltRef.current);
      }
      clearSettleTimer();
      settleTimerRef.current = window.setTimeout(() => {
        settleTimerRef.current = null;
        decayTilt();
        settle();
      }, CFG.settleMs);

      // Kéo thanh cuộn liên tục quá 1,2 màn hình và đã >900ms từ cú nhảy trước.
      if (
        continuousDistRef.current > CFG.longScroll * window.innerHeight &&
        now - lastHopAtRef.current > CFG.longGapMs
      ) {
        clearSettleTimer();
        settle();
      }
    };
    const onScrollEnd = () => {
      clearSettleTimer();
      decayTilt();
      settle();
    };
    const onResize = () => {
      if (draggingRef.current) return;
      foldDragOffset();
      apiRef.current?.resetDrag();
      invalidate();
      placeInstant(initialSpot()); // đổi cỡ cửa sổ/zoom: đặt lại ngay, không bay
    };
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAtRef.current = performance.now();
        clearSettleTimer();
        clearHopRaf();
        if (tiltRafRef.current !== null) cancelAnimationFrame(tiltRafRef.current);
        tiltRafRef.current = null;
      } else {
        if (hiddenAtRef.current !== null && hopRef.current) {
          hopRef.current.start += performance.now() - hiddenAtRef.current;
        }
        hiddenAtRef.current = null;
        if (hopRef.current) runHopRaf();
        settleTimerRef.current = window.setTimeout(() => {
          settleTimerRef.current = null;
          settle();
        }, 60);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scrollend", onScrollEnd);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scrollend", onScrollEnd);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      clearSettleTimer();
      clearHopRaf();
    };
  }, [flags.mounted, flags.narrow, flags.coarsePointer, flags.reducedMotion, clearHopRaf, clearSettleTimer, clampedTilt, decayTilt, foldDragOffset, initialSpot, invalidate, placeInstant, rotateMV, runHopRaf, settle]);

  // Reduced-motion: đứng yên ở góc, không sự kiện cuộn hay animation.
  useEffect(() => {
    if (!flags.mounted || !flags.reducedMotion) return;
    placeInstant({
      x: window.innerWidth - 88 - 24,
      y: window.innerHeight - 88 - 8,
      s: 88,
      faded: false,
    });
  }, [flags.mounted, flags.reducedMotion, placeInstant]);

  // Sang trang mới: vẫy chào + tối đa một cú nhảy tới chỗ đẹp nhất của trang mới.
  useEffect(() => {
    if (prevPathnameRef.current === null) {
      prevPathnameRef.current = pathname;
      return;
    }
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;
    playedMilestonesRef.current.clear();
    clearAllTimers();
    hopRef.current = null;
    apiRef.current?.cancelDrag();
    foldDragOffset();
    apiRef.current?.resetDrag();
    dragAnchorRef.current = null;
    invalidate();
    const t = window.setTimeout(() => {
      apiRef.current?.play("wave");
      settle();
    }, 240);
    return () => window.clearTimeout(t);
  }, [pathname, clearAllTimers, foldDragOffset, invalidate, settle]);

  // Hoàn thành chặng -> nhảy mừng rồi thả tim.
  useEffect(() => {
    if (completedCount > prevCompletedRef.current) {
      prevCompletedRef.current = completedCount;
      if (flags.reducedMotion) return;
      apiRef.current?.play("jump");
      const t = window.setTimeout(() => apiRef.current?.play("love"), 900);
      return () => window.clearTimeout(t);
    }
    prevCompletedRef.current = completedCount;
  }, [completedCount, flags.reducedMotion]);

  // Chỉ nhảy mừng khi trả lời quiz; mọi nút bấm khác không gây nhảy.
  useEffect(() => {
    if (flags.reducedMotion) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest || wrapRef.current?.contains(target)) return;
      const now = performance.now();
      if (now - lastReactRef.current < 1600) return;
      if (target.closest("[data-quiz-answer]")) {
        lastReactRef.current = now;
        apiRef.current?.play("jump");
      }
    };
    const onFocus = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.matches?.("input, textarea, select")) return;
      focusElRef.current = target;
      apiRef.current?.play("read");
      clearSettleTimer();
      settleTimerRef.current = window.setTimeout(() => {
        settleTimerRef.current = null;
        settle();
      }, 60);
    };
    const onBlur = (event: FocusEvent) => {
      if (focusElRef.current === event.target) focusElRef.current = null;
    };
    document.addEventListener("click", onClick);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onBlur);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onBlur);
    };
  }, [clearSettleTimer, flags.reducedMotion, settle]);

  // Ẩn trên điện thoại / màn hẹp / cảm ứng: không che nội dung, không tải Three.js.
  if (flags.mounted && (flags.narrow || flags.coarsePointer)) return null;

  return (
    <motion.div
      ref={wrapRef}
      data-soc-companion="true"
      aria-hidden={true}
      className="pointer-events-none fixed left-0 top-0 z-40 print:hidden"
      initial={false}
      style={{ x: xMV, y: yMV, opacity: opacityMV }}
    >
      <motion.div
        className="origin-top-left"
        style={{ scaleX: scaleXMV, scaleY: scaleYMV, rotate: rotateMV }}
      >
        <div className={faded || flags.reducedMotion ? "pointer-events-none w-[140px]" : "pointer-events-auto w-[140px]"}>
          <SocMascot3D size={REF_SIZE} apiRef={apiRef} decorative />
        </div>
      </motion.div>
    </motion.div>
  );
}
