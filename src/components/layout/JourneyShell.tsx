"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import {
  hasStudentName,
  type CareerBlueprint,
  type JourneyState,
  type KitchenResult,
  type PlanDraft,
  type SkillLevel,
} from "@/types/career";
import { getCareerBlueprint, DEFAULT_CAREER_ID } from "@/data/careers";
import { useJourneyProgress } from "@/hooks/useJourneyProgress";
import { countCompletedChapters, getChapterStatuses, type ChapterStatus } from "@/lib/scoring";
import { ISLAND_THEME_BY_ROUTE } from "@/components/journey/sky/island-themes";

/**
 * Giao diện nặng (Header, Sổ tay, Sóc đồng hành, Footer, sky.css) chỉ nạp khi
 * thực sự render trên các trang chặng. Route "trần" `/` và `/demo-cuon` vì thế
 * không phải tải ~165 KB JS + CSS của khung hành trình lúc mở trang phim.
 */
const JourneyChrome = dynamic(
  () => import("./JourneyChrome").then((m) => m.JourneyChrome),
  { ssr: true },
);

export interface JourneyContextValue {
  blueprint: CareerBlueprint;
  state: JourneyState;
  hydrated: boolean;
  statuses: ChapterStatus[];
  completedCount: number;
  onQuizAnswer: (questionId: string, optionIndex: number) => void;
  onResetQuiz: () => void;
  onToggleStrength: (strengthId: string) => void;
  onViewTimeline: (momentId: string) => void;
  onToggleEnvironment: (environmentId: string) => boolean;
  onKitchenResult: (dishId: string, result: KitchenResult) => void;
  onSkillLevel: (skillId: string, level: SkillLevel) => void;
  onConfirmSkills: () => void;
  onSelectRoute: (routeId: string) => void;
  onSelectLadder: (ladderId: string) => void;
  onToggleNote: (noteId: string) => void;
  onSevenDayChange: (taskId: string, entry: { done: boolean; note: string }) => void;
  onPlanChange: (field: keyof PlanDraft, value: string) => void;
  resetAll: () => void;
  openPoster: () => void;
  namePromptOpen: boolean;
  setNamePromptOpen: (open: boolean) => void;
  onDismissSavedBanner: () => void;
  onImportState: (next: JourneyState) => void;
}

const JourneyContext = createContext<JourneyContextValue | null>(null);

/** Đọc dữ liệu hành trình dùng chung cho mọi trang (trang chủ + 5 trang chặng). */
export function useJourney(): JourneyContextValue {
  const ctx = useContext(JourneyContext);
  if (!ctx) throw new Error("useJourney phải đặt trong JourneyShell");
  return ctx;
}

const blueprint = getCareerBlueprint(DEFAULT_CAREER_ID);

/** Các tuyến không dùng khung Header/Footer/Sóc Mơ/Sổ tay của hành trình. */
const BARE_ROUTES = new Set(["/", "/demo-cuon"]);

/**
 * Provider tiến trình dùng chung + khung giao diện nạp động cho các trang chặng.
 * State hành trình nằm ở đây nên chuyển trang (client-side navigation) không mất tiến trình.
 */
export function JourneyShell({ children }: PropsWithChildren) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    state,
    hydrated,
    update,
    applyStateUpdate,
    resetSession,
    dismissSavedBanner,
  } = useJourneyProgress(blueprint.id);

  const [namePromptOpen, setNamePromptOpen] = useState(false);
  const [journeyEpoch, setJourneyEpoch] = useState(0);

  const statuses = useMemo(
    () => getChapterStatuses(blueprint, state),
    [state],
  );
  const completedCount = countCompletedChapters(blueprint, state);

  const handleResetAll = useCallback(() => {
    resetSession();
    // Remount nội dung trang hiện tại: xóa state cục bộ (đồng hồ, bước quiz, ảnh đã tạo...).
    setJourneyEpoch((v) => v + 1);
    dismissSavedBanner();
  }, [resetSession, dismissSavedBanner]);

  /* ---------- Các handler cập nhật state dùng chung ---------- */

  const handleQuizAnswer = useCallback(
    (questionId: string, optionIndex: number) => {
      applyStateUpdate((prev) => ({
        quizAnswers: { ...prev.quizAnswers, [questionId]: optionIndex },
      }));
    },
    [applyStateUpdate],
  );

  const handleResetQuiz = useCallback(() => {
    update({ quizAnswers: {} });
  }, [update]);

  const handleToggleStrength = useCallback(
    (strengthId: string) => {
      applyStateUpdate((prev) => ({
        strengths: prev.strengths.includes(strengthId)
          ? prev.strengths.filter((id) => id !== strengthId)
          : [...prev.strengths, strengthId],
      }));
    },
    [applyStateUpdate],
  );

  const handleViewTimeline = useCallback(
    (momentId: string) => {
      applyStateUpdate((prev) =>
        prev.timelineViewed.includes(momentId)
          ? {}
          : { timelineViewed: [...prev.timelineViewed, momentId] },
      );
    },
    [applyStateUpdate],
  );

  // Ref đồng bộ tức thì để giới hạn tối đa 2 môi trường luôn đúng kể cả khi bấm liên tiếp nhanh.
  const favoriteEnvsRef = useRef<string[]>(state.favoriteEnvironments);
  useEffect(() => {
    favoriteEnvsRef.current = state.favoriteEnvironments;
  }, [state.favoriteEnvironments]);

  const handleToggleEnvironment = useCallback(
    (environmentId: string): boolean => {
      const current = favoriteEnvsRef.current;
      let next: string[];
      if (current.includes(environmentId)) {
        next = current.filter((id) => id !== environmentId);
      } else {
        if (current.length >= 2) return false;
        next = [...current, environmentId];
      }
      favoriteEnvsRef.current = next;
      applyStateUpdate(() => ({ favoriteEnvironments: next }));
      return true;
    },
    [applyStateUpdate],
  );

  const handleKitchenResult = useCallback(
    (dishId: string, result: KitchenResult) => {
      applyStateUpdate((prev) => {
        const previous = prev.kitchen[dishId];
        return {
          kitchen: {
            ...prev.kitchen,
            [dishId]: {
              stars: previous ? Math.max(previous.stars, result.stars) : result.stars,
              passed: previous ? previous.passed || result.passed : result.passed,
            },
          },
        };
      });
    },
    [applyStateUpdate],
  );

  const handleSkillLevel = useCallback(
    (skillId: string, level: SkillLevel) => {
      applyStateUpdate((prev) => ({
        skills: { ...prev.skills, [skillId]: level },
        skillsConfirmed: false,
      }));
    },
    [applyStateUpdate],
  );

  const handleConfirmSkills = useCallback(() => {
    update({ skillsConfirmed: true });
  }, [update]);

  const handleSelectRoute = useCallback(
    (routeId: string) => update({ routeId }),
    [update],
  );

  const handleSelectLadder = useCallback(
    (ladderId: string) => update({ ladderId }),
    [update],
  );

  const handleToggleNote = useCallback(
    (noteId: string) => {
      applyStateUpdate((prev) => ({
        notesRead: prev.notesRead.includes(noteId)
          ? prev.notesRead.filter((id) => id !== noteId)
          : [...prev.notesRead, noteId],
      }));
    },
    [applyStateUpdate],
  );

  const handleSevenDayChange = useCallback(
    (taskId: string, entry: { done: boolean; note: string }) => {
      applyStateUpdate((prev) => ({
        sevenDays: { ...prev.sevenDays, [taskId]: entry },
      }));
    },
    [applyStateUpdate],
  );

  const handlePlanChange = useCallback(
    (field: keyof PlanDraft, value: string) => {
      applyStateUpdate((prev) => ({
        plan: { ...prev.plan, [field]: value },
      }));
    },
    [applyStateUpdate],
  );

  // Trước khi mở trang chứng chỉ, bắt học sinh nhập tên thật để in lên hồ sơ.
  const openPoster = useCallback(() => {
    if (hasStudentName(state.plan.nameClass)) router.push("/ho-so-uoc-mo");
    else setNamePromptOpen(true);
  }, [state.plan.nameClass, router]);

  const contextValue = useMemo<JourneyContextValue>(
    () => ({
      blueprint,
      state,
      hydrated,
      statuses,
      completedCount,
      onQuizAnswer: handleQuizAnswer,
      onResetQuiz: handleResetQuiz,
      onToggleStrength: handleToggleStrength,
      onViewTimeline: handleViewTimeline,
      onToggleEnvironment: handleToggleEnvironment,
      onKitchenResult: handleKitchenResult,
      onSkillLevel: handleSkillLevel,
      onConfirmSkills: handleConfirmSkills,
      onSelectRoute: handleSelectRoute,
      onSelectLadder: handleSelectLadder,
      onToggleNote: handleToggleNote,
      onSevenDayChange: handleSevenDayChange,
      onPlanChange: handlePlanChange,
      resetAll: handleResetAll,
      openPoster,
      namePromptOpen,
      setNamePromptOpen,
      onDismissSavedBanner: dismissSavedBanner,
      onImportState: update,
    }),
    [
      state,
      hydrated,
      statuses,
      completedCount,
      handleQuizAnswer,
      handleResetQuiz,
      handleToggleStrength,
      handleViewTimeline,
      handleToggleEnvironment,
      handleKitchenResult,
      handleSkillLevel,
      handleConfirmSkills,
      handleSelectRoute,
      handleSelectLadder,
      handleToggleNote,
      handleSevenDayChange,
      handlePlanChange,
      handleResetAll,
      openPoster,
      namePromptOpen,
      dismissSavedBanner,
      update,
    ],
  );

  const normalizedPath = pathname && pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  const islandTheme = ISLAND_THEME_BY_ROUTE[normalizedPath || "/"] ?? "quan-an";
  if (normalizedPath && BARE_ROUTES.has(normalizedPath)) {
    // Trang tự render <main id="main-content"> riêng (ScrollCinema) — không bọc thêm <main> lồng nhau.
    return <JourneyContext.Provider value={contextValue}>{children}</JourneyContext.Provider>;
  }

  return (
    <JourneyContext.Provider value={contextValue}>
      <div
        className={`sky-page-shell min-h-screen bg-paper text-ink island-theme-${islandTheme}`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[300] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-paper"
        >
          Bỏ qua đến nội dung chính
        </a>

        <main id="main-content" tabIndex={-1} className="focus:outline-none">
          <div key={journeyEpoch}>{children}</div>
        </main>

        <JourneyChrome
          islandTheme={islandTheme}
          showCompanion={normalizedPath !== "/hanh-trinh"}
        />
      </div>
    </JourneyContext.Provider>
  );
}
