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
import { AnimatePresence } from "motion/react";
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
import { parseSavedJourney, useJourneyProgress } from "@/hooks/useJourneyProgress";
import { countCompletedChapters, getChapterStatuses, type ChapterStatus } from "@/lib/scoring";
import { safeSessionGetItem, safeSessionSetItem } from "@/lib/storage";
import { sound } from "@/lib/sound";
import { Header } from "@/components/layout/Header";
import { SharedDeviceBanner } from "@/components/layout/SharedDeviceBanner";
import { NotebookDrawer } from "@/components/layout/NotebookDrawer";
import { Footer } from "@/components/layout/Footer";
import { SocCompanion } from "@/components/mascot/SocCompanion";
import { StudentNamePrompt } from "@/components/journey/StudentNamePrompt";
import { SkyCloudLayer } from "@/components/journey/sky/SkyCloudLayer";
import type { IslandTheme } from "@/components/journey/sky/Island";
import "@/components/journey/sky/sky.css";

// Poster chỉ tải khi học sinh bấm tạo hồ sơ — tách khỏi luồng tải ban đầu.
const DreamPosterModal = dynamic(
  () =>
    import("@/components/journey/DreamPosterModal").then(
      (mod) => mod.DreamPosterModal,
    ),
  { ssr: false },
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
  openPoster: () => void;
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

/** Đảo đại diện của từng tuyến → chủ đạo màu áp lên TOÀN BỘ khung (nền, thẻ, sổ tay, footer…). */
const ISLAND_BY_ROUTE: Record<string, IslandTheme> = {
  "/": "quan-an",
  "/hanh-trinh": "quan-an",
  "/muc-01-hieu-minh": "anh-dao",
  "/muc-02-kham-pha": "quan-an",
  "/muc-03-ban-do-tuong-lai": "sa-mac",
  "/muc-04-hanh-trang": "mua-thu",
  "/muc-05-hanh-dong": "keo-ngot",
};

/**
 * Khung dùng chung mọi trang: Header tiến độ, banner máy dùng chung, Sổ tay,
 * Footer và Poster. State hành trình nằm ở đây nên chuyển trang (client-side
 * navigation) không mất tiến trình; mỗi trang chỉ chứa nội dung của chặng đó.
 */
export function JourneyShell({ children }: PropsWithChildren) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    state,
    hydrated,
    hadSaved,
    update,
    applyStateUpdate,
    resetSession,
    dismissSavedBanner,
  } = useJourneyProgress(blueprint.id);

  const [soundOn, setSoundOn] = useState(false);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [namePromptOpen, setNamePromptOpen] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(false);
  const [journeyEpoch, setJourneyEpoch] = useState(0);

  const bannerSessionKey = `career:${blueprint.id}:banner-seen`;

  useEffect(() => {
    // Sở thích âm thanh đã lưu là trạng thái ngoài React (storage) — chỉ đọc được sau mount
    // để server/client tránh lệch hydration ở nút bật/tắt tiếng.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSoundOn(sound.isEnabled());
  }, []);

  // Banner máy dùng chung: hiển thị khi mở lại hồ sơ có tiến trình thật, và chỉ
  // tắt trong PHIÊN TRÌNH DUYỆT hiện tại (sessionStorage), không ghi cờ vĩnh viễn
  // vào localStorage — nếu không, học sinh thứ hai trên cùng máy phòng máy sẽ
  // không bao giờ được hỏi "Phiên mới" và thấy thẳng dữ liệu của người trước.
  useEffect(() => {
    if (!hydrated || !hadSaved) return;
    let seen = false;
    try {
      seen = safeSessionGetItem(bannerSessionKey) === "1";
    } catch {
      seen = false;
    }
    // sessionStorage là hệ ngoài — chỉ kiểm tra sau mount/hydration của dữ liệu đã lưu.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!seen) setBannerVisible(true);
  }, [hydrated, hadSaved, bannerSessionKey]);

  const statuses = useMemo(
    () => getChapterStatuses(blueprint, state),
    [state],
  );
  const completedCount = countCompletedChapters(blueprint, state);

  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      if (next) sound.unlock();
      sound.setEnabled(next);
      if (next) sound.softTick();
      return next;
    });
  }, []);

  const dismissBanner = useCallback(() => {
    try {
      safeSessionSetItem(bannerSessionKey, "1");
    } catch {
      /* bỏ qua */
    }
    setBannerVisible(false);
    dismissSavedBanner();
  }, [bannerSessionKey, dismissSavedBanner]);

  const handleResetAll = useCallback(() => {
    resetSession();
    // Remount nội dung trang hiện tại: xóa state cục bộ (đồng hồ, bước quiz, ảnh đã tạo...).
    setJourneyEpoch((v) => v + 1);
    setBannerVisible(false);
    dismissSavedBanner();
  }, [resetSession, dismissSavedBanner]);

  const handleBannerNewSession = useCallback(() => {
    handleResetAll();
    router.push("/");
  }, [handleResetAll, router]);

  /* ---------- Sao lưu / nhập dữ liệu dự phòng (.json) ---------- */

  const handleExportJourney = useCallback(() => {
    const payload = JSON.stringify(
      { app: "viet-len-uoc-mo", version: 1, exportedAt: new Date().toISOString(), data: state },
      null,
      2,
    );
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ho-so-uoc-mo-du-lieu.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [state]);

  const handleImportJourney = useCallback(
    (raw: string): boolean => {
      const parsed = parseSavedJourney(raw);
      if (!parsed) return false;
      update(parsed);
      setBannerVisible(false);
      dismissSavedBanner();
      return true;
    },
    [update, dismissSavedBanner],
  );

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

  // Trước khi tạo chứng chỉ, bắt học sinh nhập tên thật để in lên hồ sơ.
  const openPoster = useCallback(() => {
    if (hasStudentName(state.plan.nameClass)) setPosterOpen(true);
    else setNamePromptOpen(true);
  }, [state.plan.nameClass]);

  const handleNameSubmit = useCallback(
    (name: string) => {
      handlePlanChange("nameClass", name);
      setNamePromptOpen(false);
      setPosterOpen(true);
    },
    [handlePlanChange],
  );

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
      openPoster,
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
      openPoster,
    ],
  );

  // Tuyến "trần" (không Header/Sóc Mơ/Sổ tay/Footer): trang tự dựng toàn bộ khung hình.
  // Chỉ thêm tuyến vào đây khi trang đó chủ động render <main id="main-content"> riêng.
  const normalizedPath = pathname && pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  const islandTheme: IslandTheme = ISLAND_BY_ROUTE[normalizedPath || "/"] ?? "quan-an";
  if (normalizedPath && BARE_ROUTES.has(normalizedPath)) {
    // Trang tự render <main id="main-content"> riêng (ScrollCinema) — không bọc thêm <main> lồng nhau.
    return <>{children}</>;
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

        <SkyCloudLayer />

        <Header
          blueprint={blueprint}
          statuses={statuses}
          completedCount={completedCount}
          soundOn={soundOn}
          onToggleSound={toggleSound}
          onOpenNotebook={() => setNotebookOpen(true)}
        />

        <SharedDeviceBanner
          visible={bannerVisible}
          studentName={
            hasStudentName(state.plan.nameClass) ? state.plan.nameClass.trim() : undefined
          }
          onStartNewSession={handleBannerNewSession}
          onDismiss={dismissBanner}
        />

        <main id="main-content" tabIndex={-1} className="focus:outline-none">
          <div key={journeyEpoch}>{children}</div>
        </main>

        <Footer blueprint={blueprint} islandTheme={islandTheme} />

        {/* Trang đảo nổi đã có Sóc 3D lớn trong Hero: không thêm sóc đồng hành trùng lặp. */}
        {normalizedPath !== "/" && normalizedPath !== "/hanh-trinh" ? (
          <SocCompanion completedCount={completedCount} />
        ) : null}

        <NotebookDrawer
          open={notebookOpen}
          onClose={() => setNotebookOpen(false)}
          blueprint={blueprint}
          statuses={statuses}
          state={state}
          onResetSession={handleResetAll}
          onExportData={handleExportJourney}
          onImportData={handleImportJourney}
        />

        <AnimatePresence>
          {namePromptOpen ? (
            <StudentNamePrompt
              initialName={state.plan.nameClass}
              onSubmit={handleNameSubmit}
              onClose={() => setNamePromptOpen(false)}
            />
          ) : null}
        </AnimatePresence>

        {posterOpen ? (
          <DreamPosterModal
            open={posterOpen}
            onClose={() => setPosterOpen(false)}
            blueprint={blueprint}
            state={state}
            onResetAll={handleResetAll}
          />
        ) : null}
      </div>
    </JourneyContext.Provider>
  );
}
