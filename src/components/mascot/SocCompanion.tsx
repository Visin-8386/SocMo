"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { animate, motion } from "motion/react";
import { SocMascot3D, type MascotApi } from "./SocMascot3D";
import { useMediaFlags } from "@/hooks/useMediaFlags";

interface Point {
  x: number;
  y: number;
}

/** Điểm đến: đứng hẳn (normal) hoặc nấp sau khối rồi tự nhảy ra (peek). */
interface Dest {
  point: Point;
  mode: "normal" | "peek";
  /** Vị trí đứng hẳn sau khi nhảy ra khỏi sau khối (chỉ dùng khi mode="peek"). */
  normal?: Point;
  /** Tung độ chưa kẹp trong viewport lúc tính điểm đậu — để hiệu chỉnh lại
   *  chính xác theo mép khối khi trang đã cuộn trong lúc nhảy. */
  rawY?: number;
  /** Tung độ thô của điểm đứng hẳn đã chấm điểm (cho các điểm nấp sau khối). */
  normalRawY?: number;
  /** Hệ số thu nhỏ thân khi điểm đậu buộc phải nằm trong góc khối (che ít hơn). */
  scale?: number;
  /** Hệ số thu nhỏ của vị trí đứng hẳn đã chấm điểm (cho các điểm nấp sau khối). */
  normalScale?: number;
}

interface Hop {
  from: Point;
  to: Point;
  dest: Dest;
  duration: number;
  hops: number;
}

const OBSTACLE_SELECTOR =
  "h1, h2, h3, h4, p, button, a, input, textarea, select, label, li, [aria-live]";

function obstacleWeight(el: Element): number {
  const tag = el.tagName.toLowerCase();
  if (tag === "button" || tag === "a" || tag === "input" || tag === "textarea" || tag === "select") return 3;
  // Pill trạng thái (aria-live) báo tiến độ người dùng đang làm dở — che mất là
  // che mất phản hồi quan trọng, tính nặng ngang nút bấm.
  if (el.getAttribute("aria-live")) return 3;
  if (tag === "h1" || tag === "h2" || tag === "h3") return 3;
  if (tag === "h4") return 2;
  return 1;
}

/**
 * Sóc Dẻ 3D đồng hành "perch hopping" ziczac, có tính toán chỗ đứng và tương tác với trang:
 * - Một instance duy nhất ở layout nên chuyển trang không tải lại, điệu bộ nối liền.
 * - Mỗi khối nội dung gắn data-perch (+ data-perch-side="left"|"right" xen kẽ theo thứ tự đọc):
 *   khi khối vào vùng đọc, sóc NHẢY chéo sang phía đối diện. Trước khi đậu, sóc quét các
 *   phần tử chữ/nút/ô nhập đang hiện trong viewport và chấm điểm từng vị trí ứng viên
 *   (ngoài khối / trong góc trên / trên mép khối, phía đã chọn) theo diện tích bị che —
 *   đậu ở chỗ che ít nhất, và không bao giờ đè lên nút bấm nếu còn lựa chọn khác.
 * - Khối gắn thêm data-perch-mode="peek" (kèm class "relative z-[5]" trên khối): sóc nhảy
 *   tới mép khối, ngồi xuống lấy đà rồi TRƯỢT DẦN xuống sau khối (hạ z-index xuống dưới
 *   khối nên thân bị chính khối che khuất từng phần, thấy rõ cử động chui xuống) cho tới
 *   khi chỉ đầu thò lên trên mép, nấp một nhịp, trồi lên rồi nhảy ra đứng ở vị trí đã
 *   chấm điểm ít che chữ nhất. Điểm đậu buộc phải nằm trong góc khối thì thân thu nhỏ
 *   còn 0.78 để che ít hơn.
 * - Tương tác trực tiếp: nắm kéo sóc bằng chuột để đặt ở bất cứ đâu trong khung nhìn.
 *   Thả xong sóc ngồi yên đúng chỗ đó; khi người dùng cuộn sang một khối data-perch mới,
 *   sóc tự nhảy từ đúng điểm vừa được đặt tới điểm đậu tối ưu của đoạn mới — không cần
 *   bật/tắt chế độ hay nhấp đúp. Nhấp đúp chỉ để tuỳ chọn gọi sóc về vị trí gốc;
 *   Shift + kéo hoặc kéo bằng nút phải để xoay sóc tại chỗ.
 * - Tương tác với web: người dùng bấm nút/đáp án/liên kết -> sóc nhảy mừng; tập trung
 *   vào ô nhập/ghi chú -> sóc mở điệu bộ "đọc"; mắt sóc nhìn theo con trỏ (engine có sẵn).
 * - Sang trang mới: vẫy chào. Giữa trang: bóng đèn "idea"; gần cuối trang: thả tim.
 *   Hoàn thành chặng: nhảy mừng. Để yên lâu: ngủ gật (engine có sẵn).
 * Chỉ bật trên màn >=768px có con trỏ chính xác: điện thoại / màn hẹp / cảm ứng ẩn hẳn
 * (Sóc Mơ SVG tĩnh trong nội dung thay thế, không tải Three.js). Reduced-motion vẫn hiện
 * Sóc Mơ tĩnh ở góc an toàn dưới-phải, không chạy hiệu ứng nhảy.
 */
export function SocCompanion({ completedCount }: { completedCount: number }) {
  const pathname = usePathname();
  const flags = useMediaFlags();
  const apiRef = useRef<MascotApi | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const playedMilestonesRef = useRef<Set<string>>(new Set());
  const prevPathnameRef = useRef<string | null>(null);
  const prevCompletedRef = useRef(completedCount);
  const activePerchRef = useRef<string>("home");
  const posRef = useRef<Point | null>(null);
  const hoppingRef = useRef(false);
  const pendingRef = useRef<Dest | null>(null);
  const peekedRef = useRef(false);
  const rideElRef = useRef<HTMLElement | null>(null);
  const rideIndexRef = useRef(0);
  const rideTopRef = useRef(0);
  const measureTopRef = useRef(0);
  const lastScrollRef = useRef(0);
  const ridePointRef = useRef<Point | null>(null);
  const hopStartRef = useRef(0);
  const hopEndTimerRef = useRef<number | null>(null);
  const popTimerRef = useRef<number | null>(null);
  const phaseTimersRef = useRef<number[]>([]);
  const jumpTimersRef = useRef<number[]>([]);
  const lastReactRef = useRef(0);
  const draggingRef = useRef(false);
  /** Phần bù kéo còn nằm trên <soc-mascot-3d> sau khi thả (đã gộp vào hình ảnh thấy được). */
  const dropOffsetRef = useRef<Point>({ x: 0, y: 0 });
  const deferredHopRef = useRef<number | null>(null);
  const snapTimerRef = useRef<number | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  /** Đặt khung bao về đúng vị trí thấy được trong một khung hình, trước khi bắt đầu cú nhảy. */
  const [snapping, setSnapping] = useState(false);
  const [rest, setRest] = useState<Point | null>(null);
  const [hop, setHop] = useState<Hop | null>(null);
  const [peeked, setPeeked] = useState(false);
  const [queued, setQueued] = useState<Dest | null>(null);
  const [baseScale, setBaseScale] = useState(1);
  const [sinkPx, setSinkPx] = useState(0);
  const [crouch, setCrouch] = useState(false);

  const setPeekedBoth = useCallback((v: boolean) => {
    peekedRef.current = v;
    setPeeked(v);
  }, []);

  const clearTimers = useCallback(() => {
    if (deferredHopRef.current !== null) window.clearTimeout(deferredHopRef.current);
    deferredHopRef.current = null;
    if (snapTimerRef.current !== null) window.clearTimeout(snapTimerRef.current);
    snapTimerRef.current = null;
    // Nếu timer bị hủy giữa chừng (resize/hop mới), không để snapping kẹt ở true mãi.
    setSnapping(false);
    if (hopEndTimerRef.current !== null) window.clearTimeout(hopEndTimerRef.current);
    hopEndTimerRef.current = null;
    if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
    popTimerRef.current = null;
    phaseTimersRef.current.forEach((t) => window.clearTimeout(t));
    phaseTimersRef.current = [];
    jumpTimersRef.current.forEach((t) => window.clearTimeout(t));
    jumpTimersRef.current = [];
    setSinkPx(0);
    setCrouch(false);
  }, []);

  // Quét các phần tử chữ/nút đang hiện trong viewport để tính diện tích bị che
  // của một vị trí ứng viên (nút/ô nhập và tiêu đề lớn nặng gấp 3, tiêu đề thẻ gấp 2).
  const measurePerch = useCallback((el: Element, perchIndex: number): Dest => {
    const wrap = wrapRef.current;
    const w = wrap?.offsetWidth || 160;
    const h = wrap?.offsetHeight || 160;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const side =
      (el as HTMLElement).dataset.perchSide === "left" || (el as HTMLElement).dataset.perchSide === "right"
        ? (el as HTMLElement).dataset.perchSide
        : perchIndex % 2 === 0
          ? "right"
          : "left";
    // Chừa lề an toàn khỏi mép màn hình: hình đuôi sóc trong canvas thò gần
    // sát cạnh khung, để sát mép 8px sẽ trông như bị màn hình cắt đuôi.
    const clampX = (x: number) => Math.max(14, Math.min(vw - w - 24, x));
    const clampY = (y: number) => Math.max(76, Math.min(vh - h - 8, y));

    const insideX = side === "left" ? clampX(r.left + 12 - 24) : clampX(r.right - w - 12 + 24);
    const insideY = clampY(r.top - 20);
    const insidePoint: Point = { x: insideX, y: insideY };

    const obstacles: {
      rect: Pick<DOMRect, "left" | "right" | "top" | "bottom">;
      weight: number;
    }[] = [];
    document.querySelectorAll(OBSTACLE_SELECTOR).forEach((node) => {
      if (wrap?.contains(node)) return;
      const rect = node.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      if (rect.bottom < -40 || rect.top > vh + 40 || rect.right < -40 || rect.left > vw + 40) return;
      const tag = node.tagName.toLowerCase();
      // Chữ chạy (tiêu đề/đoạn văn/danh sách): chấm theo từng dòng chữ thật chứ
      // không theo khung khối tràn ngang cả thẻ — dòng ngắn nằm lệch một phía
      // sẽ không bị tính nhầm là che phủ cả hai phía.
      if (tag === "h1" || tag === "h2" || tag === "h3" || tag === "h4" || tag === "p" || tag === "li") {
        const range = document.createRange();
        range.selectNodeContents(node);
        const lineRects = range.getClientRects();
        if (lineRects.length > 0) {
          for (const lineRect of lineRects) {
            if (lineRect.width === 0 || lineRect.height === 0) continue;
            obstacles.push({ rect: lineRect, weight: obstacleWeight(node) });
          }
          return;
        }
      }
      obstacles.push({ rect, weight: obstacleWeight(node) });
    });
    const score = (cx: number, cy: number, cw: number, ch: number): number => {
      let total = 0;
      let interactiveArea = 0;
      for (const { rect, weight } of obstacles) {
        const overlapW = Math.min(cx + cw, rect.right) - Math.max(cx, rect.left);
        const overlapH = Math.min(cy + ch, rect.bottom) - Math.max(cy, rect.top);
        if (overlapW > 0 && overlapH > 0) {
          total += overlapW * overlapH * weight;
          if (weight >= 3) interactiveArea += overlapW * overlapH;
        }
      }
      // Phạt cực nặng mọi vị trí đè lên nút/ô nhập quá 15% thân: những chỗ đó
      // bị Sóc (lớp trên, có pointer-events) chặn bấm thật sự, không chấp nhận được.
      const ratio = interactiveArea / (cw * ch);
      return ratio > 0.15 ? total + 1e7 * ratio : total;
    };

    // Ứng viên trong góc khối buộc phải thu nhỏ thân (0.78) để che ít hơn;
    // ứng viên ngoài khối / trên mép giữ nguyên kích thước.
    const candidates: { point: Point; penalty: number; rawY: number; scale: number }[] = [];
    if (side === "left") {
      const outsideX = r.left - w - 14;
      if (outsideX >= 14) {
        candidates.push({ point: { x: outsideX, y: clampY(r.top - 8) }, penalty: 1, rawY: r.top - 8, scale: 1 });
      }
      // Đứng trên mép khối: thường là chỗ trống nhất khi màn hẹp không còn lề bên
      // (đặt trước ứng viên trong góc để thắng thế hòa điểm khi bị kẹp viewport).
      candidates.push({
        point: { x: insideX, y: clampY(r.top - h + 8) },
        penalty: 1,
        rawY: r.top - h + 8,
        scale: 1,
      });
      candidates.push({ point: insidePoint, penalty: 1, rawY: r.top - 20, scale: 0.78 });
      candidates.push({
        point: { x: clampX(r.right - w - 12 + 24), y: insideY },
        penalty: 1.6,
        rawY: r.top - 20,
        scale: 0.78,
      });
    } else {
      const outsideX = r.right + 14;
      if (outsideX + w <= vw - 20) {
        candidates.push({ point: { x: outsideX, y: clampY(r.top - 8) }, penalty: 1, rawY: r.top - 8, scale: 1 });
      }
      candidates.push({
        point: { x: insideX, y: clampY(r.top - h + 8) },
        penalty: 1,
        rawY: r.top - h + 8,
        scale: 1,
      });
      candidates.push({ point: insidePoint, penalty: 1, rawY: r.top - 20, scale: 0.78 });
      candidates.push({
        point: { x: clampX(r.left + 12 - 24), y: insideY },
        penalty: 1.6,
        rawY: r.top - 20,
        scale: 0.78,
      });
    }

    let best = candidates[0];
    let bestScore = Number.POSITIVE_INFINITY;
    for (const cand of candidates) {
      // Chấm điểm theo tung độ thô (chưa kẹp viewport): các ứng viên có thể bị
      // kẹp về cùng một điểm nhìn thấy được nhưng vị trí thật sau hiệu chỉnh
      // sẽ khác nhau, nên phải chấm theo vị trí thật.
      const value = score(cand.point.x, cand.rawY, w * cand.scale, h * cand.scale) * cand.penalty;
      if (value < bestScore) {
        bestScore = value;
        best = cand;
      }
    }

    if ((el as HTMLElement).dataset.perchMode === "peek") {
      // Điểm đáp đầu tiên ngay trên mép khối (thấy trọn thân), sau đó sóc ngồi
      // xuống lấy đà và trượt dần xuống sau khối cho tới khi chỉ đầu thò lên
      // trên mép (xem chuỗi cử động trốn trong hop-end). Khi nhảy ra, sóc đứng
      // ở vị trí đã chấm điểm ít che chữ nhất ở trên.
      return {
        point: { x: insideX, y: clampY(r.top - h * 0.98) },
        mode: "peek",
        normal: best.point,
        normalRawY: best.rawY,
        normalScale: best.scale,
        rawY: r.top - h * 0.98,
      };
    }
    return { point: best.point, mode: "normal", rawY: best.rawY, scale: best.scale };
  }, []);

  // Nhảy từ điểm hiện tại tới điểm đậu mới: chuỗi cung bay + squash/tilt + điệu bộ jump.
  const startHop = useCallback(
    (from: Point, dest: Dest) => {
      if (draggingRef.current) return;
      clearTimers();
      setQueued(null);
      setPeekedBoth(false);
      const to = dest.point;
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      const hops = distance > 560 ? 3 : distance > 280 ? 2 : 1;
      const duration = Math.max(Math.min(distance / 680, 1.55), hops * 0.45);
      hoppingRef.current = true;
      hopStartRef.current = Date.now();
      posRef.current = to;
      setHop({ from, to, dest, duration, hops });
      apiRef.current?.play("jump");
      for (let k = 1; k < hops; k += 1) {
        const t = window.setTimeout(
          () => apiRef.current?.play("jump"),
          Math.round((duration / hops) * k * 1000),
        );
        jumpTimersRef.current.push(t);
      }
      hopEndTimerRef.current = window.setTimeout(() => {
        hoppingRef.current = false;
        hopEndTimerRef.current = null;
        setHop(null);
        setRest(to);
        setBaseScale(dest.scale ?? 1);
        // Trang có thể đã cuộn trong lúc nhảy: hiệu chỉnh điểm đáp theo độ trôi
        // của mép khối so với lúc tính điểm đậu, để sóc đáp đúng mép khối hiện tại.
        const rideEl = rideElRef.current;
        if (rideEl?.isConnected) {
          const nowTop = rideEl.getBoundingClientRect().top;
          const dy = nowTop - rideTopRef.current;
          const hNow = wrapRef.current?.offsetHeight || 160;
          const clampYEnd = (y: number) =>
            Math.max(76, Math.min(window.innerHeight - hNow - 8, y));
          const corrected: Point = {
            x: to.x,
            y:
              Math.abs(dy) < 2
                ? to.y
                : clampYEnd(dest.rawY !== undefined ? dest.rawY + dy : to.y + dy),
          };
          ridePointRef.current = corrected;
          rideTopRef.current = nowTop;
          posRef.current = corrected;
          setRest(corrected);
        } else {
          ridePointRef.current = to;
          rideTopRef.current = to.y;
        }
        const pending = pendingRef.current;
        pendingRef.current = null;
        if (pending && (pending.point.x !== to.x || pending.point.y !== to.y)) {
          setQueued(pending);
          return;
        }
        // Đáp xuống mép khối: chuỗi cử động trốn thấy rõ từng nhịp —
        // (1) ngồi xuống lấy đà, (2) trượt dần xuống sau khối cho tới khi chỉ
        // đầu thò trên mép, (3) nấp một nhịp, (4) trồi lên rồi nhảy ra.
        if (dest.mode === "peek" && dest.normal) {
          const normalDest: Dest = {
            point: dest.normal,
            mode: "normal",
            rawY: dest.normalRawY,
            scale: dest.normalScale,
          };
          setCrouch(true);
          const t1 = window.setTimeout(() => {
            setCrouch(false);
            setPeekedBoth(true);
            const el = rideElRef.current;
            const cur = ridePointRef.current;
            if (el?.isConnected && cur) {
              const hNow = wrapRef.current?.offsetHeight || 160;
              const elTop = el.getBoundingClientRect().top;
              const sinkTargetY = Math.max(
                76,
                Math.min(window.innerHeight - hNow - 8, elTop - hNow * 0.52),
              );
              setSinkPx(sinkTargetY - cur.y);
              rideTopRef.current = elTop;
            }
            const t2 = window.setTimeout(() => {
              // Trồi lên trên mép khối rồi mới nhảy ra hẳn.
              setSinkPx(0);
              const t3 = window.setTimeout(() => {
                setPeekedBoth(false);
                const el2 = rideElRef.current;
                if (el2?.isConnected) {
                  // Chấm điểm lại tại thời điểm nhảy ra với hình học hiện tại.
                  const fresh = measurePerch(el2, rideIndexRef.current);
                  setQueued({
                    point: fresh.normal ?? fresh.point,
                    mode: "normal",
                    rawY: fresh.normalRawY ?? fresh.rawY,
                    scale: fresh.normalScale,
                  });
                } else {
                  setQueued(normalDest);
                }
              }, 620);
              phaseTimersRef.current.push(t3);
            }, 2350);
            phaseTimersRef.current.push(t2);
          }, 220);
          phaseTimersRef.current.push(t1);
        }
      }, Math.round(duration * 1000) + 60);
    },
    [clearTimers, setPeekedBoth, measurePerch],
  );

  // Điểm đậu đang xếp hàng (đáp đất xong hoặc nấp đủ lâu) -> tự nhảy tiếp ngay,
  // trừ khi người dùng vẫn đang cuộn: chờ cuộn yên một nhịp rồi mới nhảy nối
  // để hành trình không giật cục giữa chừng.
  useEffect(() => {
    if (hop || !queued) return;
    const from = posRef.current;
    if (!from) return;
    if (Date.now() - lastScrollRef.current < 350) {
      const t = window.setTimeout(() => setQueued({ ...queued }), 450);
      return () => window.clearTimeout(t);
    }
    startHop(from, queued);
  }, [hop, queued, startHop]);

  const goTo = useCallback(
    (dest: Dest, instant = false) => {
      if (deferredHopRef.current !== null) window.clearTimeout(deferredHopRef.current);
      deferredHopRef.current = null;
      if (draggingRef.current && !instant) return;
      const from = posRef.current;
      const next = dest.point;
      if (instant || !from) {
        clearTimers();
        hoppingRef.current = false;
        pendingRef.current = null;
        setPeekedBoth(false);
        rideElRef.current = null;
        ridePointRef.current = next;
        posRef.current = next;
        setBaseScale(dest.scale ?? 1);
        setHop(null);
        setRest(next);
        return;
      }
      const distance = Math.hypot(next.x - from.x, next.y - from.y);
      if (distance < 24) {
        posRef.current = next;
        ridePointRef.current = next;
        if (!hoppingRef.current) {
          setRest(next);
          setBaseScale(dest.scale ?? 1);
        }
        return;
      }
      if (hoppingRef.current) {
        // Đang nhảy mà điểm đậu mới tới: nếu là điểm nấp thì bỏ qua màn nấp,
        // nhảy thẳng tới vị trí đứng hẳn đã chấm — người dùng đang cuộn nhanh,
        // nấp thêm một nhịp chỉ làm hành trình đuổi theo dài thêm.
        const effectiveDest: Dest =
          dest.mode === "peek" && dest.normal
            ? { point: dest.normal, mode: "normal", rawY: dest.normalRawY, scale: dest.normalScale }
            : dest;
        // Mới nhảy được một thoáng mà đích đã đổi: đổi hướng ngay giữa đường
        // từ vị trí nhìn thấy hiện tại, khỏi phải đáp xuống rồi nhảy tiếp.
        const hopAge = Date.now() - hopStartRef.current;
        const wrapEl = wrapRef.current;
        if (hopAge < 500 && wrapEl) {
          const r = wrapEl.getBoundingClientRect();
          pendingRef.current = null;
          startHop({ x: r.x, y: r.y }, effectiveDest);
          return;
        }
        pendingRef.current = effectiveDest;
        return;
      }
      startHop(from, dest);
    },
    [clearTimers, setPeekedBoth, startHop],
  );

  useEffect(() => clearTimers, [clearTimers]);

  // Sóc tự phát socdragstart/socdrop/socdragcancel/socresume khi nắm kéo / thả / bị ngắt / nhấp đúp.
  // Không có "chế độ thủ công": sau khi thả sóc ngồi yên tại chỗ người dùng đặt, và tự nhảy
  // tiếp từ đúng điểm đó khi cuộn tới khối nội dung mới.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onDragStart = (event: Event) => {
      // Chốt khung bao tại đúng góc trên-trái đang thấy của thân sóc (không phải
      // khung bao chưa scale ở điểm đậu góc 0.78), rồi đưa inner về scale 1 trong
      // cùng một render: hai đổi này triệt tiêu nhau nên không có cú giật lúc nắm.
      const wrap = wrapRef.current;
      const hostRect = wrap?.querySelector("soc-mascot-3d")?.getBoundingClientRect();
      const current = hostRect ? { x: hostRect.left, y: hostRect.top } : posRef.current;
      if (wrap && current) {
        // Gộp phần bù kéo cũ vào khung bao *trong cùng một lệnh gọi sự kiện*:
        // đổi cả hai transform trước khi React commit để không có khung hình tụt về gốc.
        wrap.style.transform = `translateX(${current.x}px) translateY(${current.y}px)`;
        animate(wrap, { x: current.x, y: current.y }, { duration: 0 });
        apiRef.current?.foldDragOffset();
        (event as CustomEvent<{ folded: boolean }>).detail.folded = true;
      }
      draggingRef.current = true;
      setGrabbing(true);
      setSnapping(false);
      clearTimers();
      hoppingRef.current = false;
      pendingRef.current = null;
      setQueued(null);
      setHop(null);
      if (current) {
        posRef.current = current;
        ridePointRef.current = current;
        setRest(current);
      }
      // Khi nhấc lên, sóc vươn về kích thước thật (inner scale = 1) để phần
      // translate của host đi đúng 1:1 với con trỏ, kể cả từ điểm đậu góc 0.78.
      // Giữ rideElRef để sau khi thả/hủy sóc tiếp tục bám mép khối hiện tại.
      setBaseScale(1);
      setPeekedBoth(false);
    };
    const onDrop = (event: Event) => {
      draggingRef.current = false;
      setGrabbing(false);
      const detail = (event as CustomEvent<Point>).detail;
      dropOffsetRef.current = detail ? { x: detail.x, y: detail.y } : { x: 0, y: 0 };
      if (rideElRef.current?.isConnected) {
        rideTopRef.current = rideElRef.current.getBoundingClientRect().top;
      }
      // Vẫy tay tại chỗ thay vì nhảy lên khỏi điểm vừa đặt.
      apiRef.current?.play("wave");
    };
    const onCancel = (event: Event) => {
      draggingRef.current = false;
      setGrabbing(false);
      const detail = (event as CustomEvent<Point>).detail;
      dropOffsetRef.current = detail ? { x: detail.x, y: detail.y } : { x: 0, y: 0 };
      if (rideElRef.current?.isConnected) {
        rideTopRef.current = rideElRef.current.getBoundingClientRect().top;
      }
      // Không hoàn baseScale 0.78: khung bao đã chốt tại góc trên-trái thấy được
      // và inner đang ở scale 1, nên đứng yên đúng chỗ thay vì lệch thêm (0.11w, 0.22h).
    };
    const onResume = () => {
      // Nhấp đúp (tuỳ chọn): engine đưa sóc về vị trí gốc ngay, khung bao đã đúng nên chỉ xoá phần bù.
      dropOffsetRef.current = { x: 0, y: 0 };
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
  }, [clearTimers, setPeekedBoth]);

  // Gộp phần bù kéo vào khung bao tại đúng vị trí đang thấy. Dùng một khung render
  // với transition duration 0 để đồng bộ cả DOM lẫn MotionValue trước khi nhảy tiếp.
  const flushDropOffset = useCallback((): Point | null => {
    const off = dropOffsetRef.current;
    if (!off.x && !off.y) return null;
    const wrap = wrapRef.current;
    dropOffsetRef.current = { x: 0, y: 0 };
    if (!wrap) return null;
    const r = wrap.getBoundingClientRect();
    const host = wrap.querySelector("soc-mascot-3d");
    const w = (host?.clientWidth || wrap.offsetWidth || 160) * 1.15;
    const h = (host?.clientHeight || wrap.offsetHeight || 160) * 1.15;
    // Cùng biên (kể cả hệ số 1.15 cho scale/rotate) với engine để không giật khi gộp.
    const visual: Point = {
      x: Math.max(12, Math.min(window.innerWidth - 12 - w, r.left + off.x)),
      y: Math.max(68, Math.min(window.innerHeight - 8 - h, r.top + off.y)),
    };
    // Đồng bộ DOM + MotionValue ngay trong khung hiện tại trước khi bỏ phần bù,
    // tránh một khung hình sóc tụt về vị trí gốc chờ React commit.
    wrap.style.transform = `translateX(${visual.x}px) translateY(${visual.y}px)`;
    animate(wrap, { x: visual.x, y: visual.y }, { duration: 0 });
    setSnapping(true);
    apiRef.current?.clearDragOffset();
    posRef.current = visual;
    ridePointRef.current = visual;
    setRest(visual);
    if (snapTimerRef.current !== null) window.clearTimeout(snapTimerRef.current);
    snapTimerRef.current = window.setTimeout(() => {
      snapTimerRef.current = null;
      setSnapping(false);
    }, 60);
    return visual;
  }, []);

  const measureHome = useCallback((): Dest => {
    const el = wrapRef.current;
    const w = el?.offsetWidth || 160;
    const h = el?.offsetHeight || 160;
    return {
      point: {
        x: Math.max(14, window.innerWidth - w - 24),
        y: Math.max(76, window.innerHeight - h - 14),
      },
      mode: "normal",
    };
  }, []);

  // Định vị ban đầu (góc an toàn) sau mount để tránh lệch hydration.
  useEffect(() => {
    activePerchRef.current = "home";
    goTo(measureHome(), true);
  }, [goTo, measureHome]);

  // Sang trang mới -> vẫy chào + quên các mốc đã phát ở trang trước.
  // Sóc giữ nguyên vị trí màn hình rồi tự nhảy tới điểm đậu đầu tiên của trang mới.
  useEffect(() => {
    if (prevPathnameRef.current === null) {
      prevPathnameRef.current = pathname;
      return;
    }
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;
    playedMilestonesRef.current.clear();
    activePerchRef.current = "home";
    pendingRef.current = null;
    rideElRef.current = null;
    if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
    popTimerRef.current = null;
    apiRef.current?.cancelDrag();
    if (flags.reducedMotion) {
      apiRef.current?.resetDrag();
      dropOffsetRef.current = { x: 0, y: 0 };
      goTo(measureHome(), true);
      return;
    }
    // Gộp phần bù kéo vào khung bao trước khi xoá nó, để sang trang mới không giật về gốc.
    flushDropOffset();
    apiRef.current?.resetDrag();
    dropOffsetRef.current = { x: 0, y: 0 };
    const t = window.setTimeout(() => {
      setPeekedBoth(false);
      apiRef.current?.play("wave");
    }, 450);
    return () => window.clearTimeout(t);
  }, [pathname, setPeekedBoth, flags.reducedMotion, flushDropOffset, goTo, measureHome]);

  // Reduced-motion không đăng ký listener resize ở effect cuộn: tự đưa sóc về góc an toàn
  // nếu viewport thu nhỏ sau khi người dùng đã kéo đặt sóc.
  useEffect(() => {
    if (!flags.reducedMotion) return;
    const onResize = () => {
      if (!dropOffsetRef.current.x && !dropOffsetRef.current.y) return;
      apiRef.current?.resetDrag();
      dropOffsetRef.current = { x: 0, y: 0 };
      goTo(measureHome(), true);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [flags.reducedMotion, goTo, measureHome]);

  // Hoàn thành chặng mới -> nhảy mừng rồi thả tim.
  useEffect(() => {
    if (completedCount > prevCompletedRef.current) {
      prevCompletedRef.current = completedCount;
      if (flags.reducedMotion) return;
      apiRef.current?.play("jump");
      const t = window.setTimeout(() => apiRef.current?.play("love"), 1100);
      return () => window.clearTimeout(t);
    }
    prevCompletedRef.current = completedCount;
  }, [completedCount, flags.reducedMotion]);

  // Tương tác với web: bấm vào điều khiển -> nhảy mừng; vào ô nhập -> điệu bộ đọc.
  useEffect(() => {
    if (flags.reducedMotion) return;
    const react = (state: string) => {
      const now = Date.now();
      if (now - lastReactRef.current < 1600) return;
      lastReactRef.current = now;
      apiRef.current?.play(state);
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest || wrapRef.current?.contains(target)) return;
      const field = target.closest("input, textarea, select");
      if (field) {
        react("read");
        return;
      }
      if (target.closest("button, a, [role='button'], label")) react("jump");
    };
    const onFocus = (event: FocusEvent) => {
      const target = event.target as Element | null;
      if (target?.matches?.("input, textarea, select")) react("read");
    };
    document.addEventListener("click", onClick);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("focusin", onFocus);
    };
  }, [flags.reducedMotion]);

  // Cuộn: tìm điểm đậu mới + mốc giữa/cuối trang (chỉ khi đủ điều kiện perch).
  useEffect(() => {
    if (flags.reducedMotion || flags.narrow || flags.coarsePointer) return;
    let rafId = 0;
    let scheduled = false;

    const update = () => {
      scheduled = false;
      lastScrollRef.current = Date.now();
      if (draggingRef.current) return;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const fraction = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;

      const key = `${pathname || "/"}:`;
      if (fraction >= 0.5 && !playedMilestonesRef.current.has(key + "idea")) {
        playedMilestonesRef.current.add(key + "idea");
        apiRef.current?.play("idea");
      }
      if (fraction >= 0.92 && !playedMilestonesRef.current.has(key + "love")) {
        playedMilestonesRef.current.add(key + "love");
        apiRef.current?.play("love");
      }

      if (window.innerWidth < 768) {
        if (activePerchRef.current !== "home") {
          activePerchRef.current = "home";
          rideElRef.current = null;
          goTo(measureHome());
        }
        return;
      }

      const perches = [...document.querySelectorAll<HTMLElement>("[data-perch]")];
      let active: HTMLElement | null = null;
      let activeId = "home";
      let activeIndex = 0;
      let activeTop = 0;
      perches.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.42 && r.bottom > 110) {
          active = el;
          activeId = `perch-${i}`;
          activeIndex = i;
          activeTop = r.top;
        }
      });
      if (activeId !== activePerchRef.current) {
        activePerchRef.current = activeId;
        rideElRef.current = active;
        rideIndexRef.current = activeIndex;
        rideTopRef.current = activeTop;
        measureTopRef.current = activeTop;
        // Điểm xuất phát là đúng chỗ người dùng vừa đặt, rồi mới nhảy tới đoạn mới.
        const flushed = flushDropOffset();
        const dest = active ? measurePerch(active, activeIndex) : measureHome();
        if (flushed) {
          // Chờ một nhịp để khung bao kịp gộp phần bù trước khi bắt đầu cung nhảy.
          if (deferredHopRef.current !== null) window.clearTimeout(deferredHopRef.current);
          deferredHopRef.current = window.setTimeout(() => {
            deferredHopRef.current = null;
            goTo(dest);
          }, 60);
        } else {
          goTo(dest);
        }
      } else if (active && !hoppingRef.current && rideElRef.current === active) {
        // Đang đậu yên ở khối này mà trang cuộn tiếp: bám theo mép khối trôi
        // (điểm đậu tính lúc kích hoạt sẽ lệch khỏi khối nếu không bám theo).
        const dy = activeTop - rideTopRef.current;
        const ridePoint = ridePointRef.current;
        if (ridePoint && Math.abs(dy) >= 2) {
          const h = wrapRef.current?.offsetHeight || 160;
          const target: Point = {
            x: ridePoint.x,
            y: Math.max(76, Math.min(window.innerHeight - h - 8, ridePoint.y + dy)),
          };
          ridePointRef.current = target;
          rideTopRef.current = activeTop;
          posRef.current = target;
          setRest(target);
        }
      }
    };

    const onScroll = () => {
      if (scheduled) return;
      scheduled = true;
      rafId = requestAnimationFrame(update);
    };
    const onResize = () => {
      // Đang nắm kéo: không di chuyển khung bao (engine đo gốc theo DOM nên vẫn theo đúng chuột).
      if (draggingRef.current) return;
      flushDropOffset();
      activePerchRef.current = "home";
      goTo(measureHome());
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [pathname, flags.reducedMotion, flags.narrow, flags.coarsePointer, goTo, measureHome, measurePerch, flushDropOffset]);

  // Điện thoại / màn hẹp / cảm ứng: ẩn hẳn sóc đồng hành để không che nội dung và không tải 3D.
  if (flags.mounted && (flags.narrow || flags.coarsePointer)) return null;

  // Quỹ đạo nhảy: x đi thẳng theo thời gian; y lên xuống theo từng cung hop.
  let outerAnimate: { x: number | number[]; y: number | number[]; opacity: number };
  let outerTransition: Record<string, unknown>;
  let innerScaleY: number | number[] = crouch ? baseScale * 0.82 : baseScale;
  let innerScaleX: number | number[] = crouch ? baseScale * 1.06 : baseScale;
  let innerRotate: number | number[] = crouch ? -4 : 0;
  let innerTransition: Record<string, unknown> = grabbing
    ? { duration: 0 }
    : { duration: 0.5, ease: "easeInOut" };

  if (hop) {
    const { from, to, duration, hops } = hop;
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const arc = Math.max(30, Math.min(84, distance * 0.1));
    const yKeys: number[] = [from.y];
    const yTimes: number[] = [0];
    const ds = hop.dest.scale ?? 1;
    // Bắt đầu từ tỉ lệ hiện tại để sóc đang đậu góc 0.78 không phình đột ngột lúc nhảy.
    const squashY: number[] = [baseScale];
    const squashX: number[] = [baseScale];
    const tilts: number[] = [0];
    const innerTimes: number[] = [0];
    const lean = to.x >= from.x ? 1 : -1;
    for (let k = 0; k < hops; k += 1) {
      const midY = from.y + ((to.y - from.y) * (k + 0.5)) / hops;
      const endY = from.y + ((to.y - from.y) * (k + 1)) / hops;
      yKeys.push(midY - arc, endY);
      yTimes.push((k + 0.5) / hops, (k + 1) / hops);
      // Mỗi nhịp: ngồi xuống lấy đà (squash) -> vươn lên -> đáp đất nhún -> hồi.
      squashY.push(0.82 * ds, 1.12 * ds, 0.9 * ds, ds);
      squashX.push(1.1 * ds, 0.92 * ds, 1.06 * ds, ds);
      tilts.push(lean * -5, lean * 7, lean * -3, 0);
      innerTimes.push(
        (k + 0.18) / hops,
        (k + 0.42) / hops,
        (k + 0.82) / hops,
        (k + 1) / hops,
      );
    }
    outerAnimate = { x: [from.x, to.x], y: yKeys, opacity: 1 };
    outerTransition = {
      x: { duration, ease: "easeInOut" },
      y: { duration, times: yTimes, ease: "easeInOut" },
      opacity: { duration: 0.2 },
    };
    innerScaleY = squashY;
    innerScaleX = squashX;
    innerRotate = tilts;
    innerTransition = { duration, times: innerTimes, ease: "easeInOut" };
  } else if (rest) {
    outerAnimate = { x: rest.x, y: rest.y, opacity: 1 };
    outerTransition = { type: "spring", stiffness: 120, damping: 22, mass: 0.7 };
  } else {
    outerAnimate = { x: 0, y: 0, opacity: 0 };
    outerTransition = { duration: 0.2 };
  }
  // Khi đang nắm hoặc vừa gộp phần bù: dừng quán tính lò xo ngay lập tức.
  // Không áp dụng lên cú nhảy (hop) để transition keyframes luôn chạy đủ cung.
  if ((snapping && !hop) || grabbing) outerTransition = { duration: 0 };

  return (
    <motion.div
      ref={wrapRef}
      aria-hidden={true}
      className="pointer-events-none fixed left-0 top-0 print:hidden"
      style={{ zIndex: peeked ? 1 : 40 }}
      initial={false}
      animate={outerAnimate}
      transition={outerTransition}
    >
      <motion.div
        className="origin-bottom"
        initial={false}
        animate={{ scaleY: innerScaleY, scaleX: innerScaleX, rotate: innerRotate, y: sinkPx }}
        transition={innerTransition}
      >
        <div className="pointer-events-auto w-[clamp(92px,20vw,140px)] drop-shadow-[0_18px_28px_rgba(87,60,30,0.35)]">
          <SocMascot3D size={360} autoWave apiRef={apiRef} decorative />
        </div>
      </motion.div>
    </motion.div>
  );
}
