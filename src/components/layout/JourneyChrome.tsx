"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import { hasStudentName } from "@/types/career";
import { hasMeaningfulProgress, parseSavedJourney } from "@/hooks/useJourneyProgress";
import { safeSessionGetItem, safeSessionSetItem } from "@/lib/storage";
import { sound } from "@/lib/sound";
import { useJourney } from "./JourneyShell";
import { Header } from "./Header";
import { SharedDeviceBanner } from "./SharedDeviceBanner";
import { NotebookDrawer } from "./NotebookDrawer";
import { Footer } from "./Footer";
import { SocCompanion } from "@/components/mascot/SocCompanion";
import { StudentNamePrompt } from "@/components/journey/StudentNamePrompt";
import { SkyCloudLayer } from "@/components/journey/sky/SkyCloudLayer";
import type { IslandTheme } from "@/components/journey/sky/Island";
import "@/components/journey/sky/sky.css";

const bannerListeners = new Set<() => void>();
function subscribeBanner(onChange: () => void): () => void {
  bannerListeners.add(onChange);
  return () => bannerListeners.delete(onChange);
}

/**
 * Giao diện dùng chung của các trang chặng (Header, Sổ tay, Sóc đồng hành, Footer…).
 * Tách riêng để nạp động: route "trần" `/` và `/demo-cuon` không render phần này
 * nên không phải tải JS của khung hành trình + sky.css lúc mở trang phim.
 */
export function JourneyChrome({
  islandTheme,
  showCompanion,
}: {
  islandTheme: IslandTheme;
  showCompanion: boolean;
}) {
  const router = useRouter();
  const {
    blueprint,
    state,
    hydrated,
    statuses,
    completedCount,
    onPlanChange,
    resetAll,
    namePromptOpen,
    setNamePromptOpen,
    onDismissSavedBanner,
    onImportState,
  } = useJourney();

  const [soundOn, setSoundOn] = useState(false);
  const [notebookOpen, setNotebookOpen] = useState(false);

  const bannerSessionKey = `career:${blueprint.id}:banner-seen`;
  const bannerSeen = useSyncExternalStore(
    subscribeBanner,
    () => {
      try {
        return safeSessionGetItem(bannerSessionKey) === "1";
      } catch {
        return false;
      }
    },
    () => false,
  );
  // Chỉ hiện sau khi đã hydrate và có tiến trình thật; ẩn ngay khi bấm "Phiên mới"/"Tiếp tục".
  const bannerVisible = hydrated && hasMeaningfulProgress(state) && !bannerSeen;

  useEffect(() => {
    // Sở thích âm thanh đã lưu là trạng thái ngoài React (storage) — chỉ đọc sau mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSoundOn(sound.isEnabled());
  }, []);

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
    bannerListeners.forEach((cb) => cb());
    onDismissSavedBanner();
  }, [bannerSessionKey, onDismissSavedBanner]);

  const handleBannerNewSession = useCallback(() => {
    resetAll();
    router.push("/");
  }, [resetAll, router]);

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
      onImportState(parsed);
      bannerListeners.forEach((cb) => cb());
      onDismissSavedBanner();
      return true;
    },
    [onDismissSavedBanner, onImportState],
  );

  const handleNameSubmit = useCallback(
    (name: string) => {
      onPlanChange("nameClass", name);
      setNamePromptOpen(false);
      router.push("/ho-so-uoc-mo");
    },
    [onPlanChange, router, setNamePromptOpen],
  );

  return (
    <>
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
      <Footer blueprint={blueprint} islandTheme={islandTheme} />
      {/* Trang đảo nổi đã có Sóc 3D lớn trong Hero: không thêm sóc đồng hành trùng lặp. */}
      {showCompanion ? <SocCompanion completedCount={completedCount} /> : null}
      <NotebookDrawer
        open={notebookOpen}
        onClose={() => setNotebookOpen(false)}
        blueprint={blueprint}
        statuses={statuses}
        state={state}
        onResetSession={resetAll}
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
    </>
  );
}
