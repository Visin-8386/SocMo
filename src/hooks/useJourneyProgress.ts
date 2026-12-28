"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { JourneyState } from "@/types/career";
import { createEmptyJourneyState } from "@/types/career";
import { safeGetItem, safeRemoveItem, safeSetItem } from "@/lib/storage";

export function journeyStorageKey(careerId: string): string {
  return `career:v1:${careerId}`;
}

/**
 * Chỉ coi là "hồ sơ phiên trước" khi state thật sự có tiến trình của học sinh.
 * Tránh lỗi: state trống mặc định được lưu ngay lần mở đầu, lần tải sau bị hiểu nhầm là hồ sơ cũ.
 */
export function hasMeaningfulProgress(state: JourneyState): boolean {
  const plan = state.plan;
  return (
    Object.keys(state.quizAnswers).length > 0 ||
    state.strengths.length > 0 ||
    state.timelineViewed.length > 0 ||
    state.favoriteEnvironments.length > 0 ||
    Object.keys(state.kitchen).length > 0 ||
    Object.keys(state.skills).length > 0 ||
    state.routeId !== null ||
    state.ladderId !== null ||
    state.notesRead.length > 0 ||
    Object.keys(state.sevenDays).length > 0 ||
    plan.goal3Months.trim().length > 0 ||
    plan.smallStep.trim().length > 0 ||
    plan.shareWith.trim().length > 0 ||
    (plan.nameClass.trim().length > 0 && plan.nameClass.trim() !== "Nhà khám phá Ẩm thực")
  );
}

/** Key mặc định cho nghề hiện tại (Chủ đề 01) — giữ tương thích nhập từ nơi khác. */
export const JOURNEY_STORAGE_KEY = journeyStorageKey("chef");

interface SavedEnvelope {
  version?: number;
  updatedAt?: string;
  data?: Partial<JourneyState>;
}

/**
 * Đọc dữ liệu đã lưu an toàn: JSON hỏng, sai version hoặc sai shape đều trả null
 * (gọi ở là hồ sơ trống) thay vì crash. Chấp nhận cả envelope {version,updatedAt,data}
 * lẫn shape phẳng {version, ...state} để chuyển đổi dữ liệu cũ không mất tiến trình.
 */
export function parseSavedJourney(raw: string | null): JourneyState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SavedEnvelope & Partial<JourneyState>;
    if (parsed.version !== 1) return null;
    const data: Partial<JourneyState> =
      parsed.data && typeof parsed.data === "object" ? parsed.data : parsed;
    if (!data || typeof data !== "object") return null;
    const empty = createEmptyJourneyState();
    return {
      ...empty,
      ...data,
      version: 1,
      quizAnswers: data.quizAnswers ?? {},
      strengths: Array.isArray(data.strengths) ? data.strengths : [],
      timelineViewed: Array.isArray(data.timelineViewed) ? data.timelineViewed : [],
      favoriteEnvironments: Array.isArray(data.favoriteEnvironments)
        ? data.favoriteEnvironments
        : [],
      kitchen: data.kitchen ?? {},
      skills: data.skills ?? {},
      skillsConfirmed: data.skillsConfirmed === true,
      routeId: data.routeId ?? null,
      ladderId: data.ladderId ?? null,
      notesRead: Array.isArray(data.notesRead) ? data.notesRead : [],
      sevenDays: data.sevenDays ?? {},
      plan: { ...empty.plan, ...(data.plan ?? {}) },
    };
  } catch {
    return null;
  }
}

function parseSaved(raw: string | null): JourneyState | null {
  return parseSavedJourney(raw);
}

/**
 * State hành trình + lưu trữ an toàn.
 * - Chỉ đọc storage trong useEffect sau mount (cờ hydrated) → 0 hydration warning.
 * - Ghi lại mỗi thay đổi sau khi đã hydrated.
 * - hadSaved = true nếu mở trang đã có dữ liệu phiên học sinh trước (máy dùng chung).
 */
export function useJourneyProgress(careerId = "chef") {
  const storageKey = journeyStorageKey(careerId);
  const [state, setState] = useState<JourneyState>(() => createEmptyJourneyState());
  const [hydrated, setHydrated] = useState(false);
  const [hadSaved, setHadSaved] = useState(false);
  // Đánh dấu đối tượng state đúng như vừa nạp từ storage: effect ghi không được ghi đè
  // lại dữ liệu cũ bằng state khởi tạo trước khi bản đã nạp kịp áp dụng.
  const lastLoadedRef = useRef<JourneyState | null>(null);

  // QUAN TRỌNG: effect ghi phải khai báo TRƯỚC effect nạp.
  // Effects chạy theo đúng thứ tự khai báo trong mỗi commit: ở commit đầu, effect ghi
  // chạy trước khi effect nạp đặt hydrated=true nên bị bỏ qua — không bao giờ ghi
  // state khởi tạo trống đè lên dữ liệu đã lưu. Chốt identity bên dưới là lớp chặn thứ hai.
  useEffect(() => {
    // Dùng chính state `hydrated` của render này (không dùng ref): trong chu kỳ mô phỏng
    // StrictMode lần hai, closure vẫn mang hydrated=false nên không thể ghi đè dữ liệu.
    if (!hydrated) return;
    // Chưa có thay đổi nào kể từ lần nạp: bỏ qua, tránh ghi state khởi tạo đè dữ liệu đã lưu.
    if (lastLoadedRef.current !== null && state === lastLoadedRef.current) return;
    try {
      safeSetItem(
        storageKey,
        JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), data: state }),
      );
    } catch {
      /* storage lib đã bọc try/catch + memory fallback; đây là lớp chắn cuối */
    }
  }, [state, hydrated, storageKey]);

  useEffect(() => {
    const raw = safeGetItem(storageKey);
    const saved = parseSaved(raw);
    lastLoadedRef.current = saved ?? state;
    if (saved) {
      // Đọc localStorage là đồng bộ với hệ bên ngoài sau mount — pattern hợp lệ
      // để tránh hydration mismatch (server luôn render hồ sơ trống).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState(saved);
      setHadSaved(hasMeaningfulProgress(saved));
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = useCallback((patch: Partial<JourneyState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  /**
   * Cập nhật dạng hàm — luôn dựa trên state mới nhất.
   * Dùng cho các thao tác bấm liên tiếp nhanh (thẻ điểm mạnh, pill kỹ năng...)
   * để không bị mất cập nhật do đọc state cũ trong closure.
   */
  const applyStateUpdate = useCallback(
    (updater: (prev: JourneyState) => Partial<JourneyState>) => {
      setState((prev) => ({ ...prev, ...updater(prev) }));
    },
    [],
  );

  const resetSession = useCallback(() => {
    safeRemoveItem(storageKey);
    setState(createEmptyJourneyState());
    setHadSaved(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dismissSavedBanner = useCallback(() => setHadSaved(false), []);

  return { state, hydrated, hadSaved, update, applyStateUpdate, resetSession, dismissSavedBanner };
}

export type JourneyProgressApi = ReturnType<typeof useJourneyProgress>;
