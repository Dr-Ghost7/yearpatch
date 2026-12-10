"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BatteryCharging,
  BookLock,
  CloudSun,
  Film,
  Grid3X3,
  Quote,
  Settings2,
  Sparkles,
  Target,
} from "lucide-react";
import { NotebookCoverOverlay } from "@/components/NotebookCoverOverlay";
import { UnlockToast } from "@/components/craft/UnlockToast";
import { DayEntrySheet } from "@/components/modals/DayEntrySheet";
import { JournalSettingsSheet } from "@/components/modals/JournalSettingsSheet";
import { MediaEntrySheet } from "@/components/modals/MediaEntrySheet";
import { NoteEntrySheet } from "@/components/modals/NoteEntrySheet";
import { HighlightsPage } from "@/components/pages/HighlightsPage";
import { MediaPage } from "@/components/pages/MediaPage";
import {
  CustomTrackerPage,
  EnergyPage,
  FocusPage,
} from "@/components/pages/TrackerPages";
import { WeatherPage } from "@/components/pages/WeatherPage";
import { YearGridPage } from "@/components/pages/YearGridPage";
import { getMsUntilLocalMidnight } from "@/lib/dateGrid";
import { flushPendingPersist, useJournalStore } from "@/store/useJournalStore";
import type { PageId } from "@/types/journal";

interface PageTab {
  id: PageId;
  label: string;
  icon: React.ReactNode;
}

export function JournalShell() {
  const hydrated = useJournalStore((s) => s.hydrated);
  const hydrate = useJournalStore((s) => s.hydrate);
  const todayKey = useJournalStore((s) => s.todayKey);
  const refreshTodayKey = useJournalStore((s) => s.refreshTodayKey);
  const currentPage = useJournalStore((s) => s.currentPage);
  const setPage = useJournalStore((s) => s.setPage);
  const closeCover = useJournalStore((s) => s.closeCover);
  const settings = useJournalStore((s) => s.settings);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [extrasMenuOpen, setExtrasMenuOpen] = useState(false);
  const [coverClosing, setCoverClosing] = useState(false);
  const [flipDirection, setFlipDirection] = useState<"forward" | "backward">("forward");
  const [leavingPage, setLeavingPage] = useState<PageId | null>(null);
  const [flipNonce, setFlipNonce] = useState(0);
  const prevPageRef = useRef<PageId>(currentPage);
  const turnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const coverCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Strict device-clock midnight lock timer + wake/focus catch-up
  useEffect(() => {
    let midnightTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleMidnight = () => {
      if (midnightTimer) clearTimeout(midnightTimer);
      midnightTimer = setTimeout(() => {
        refreshTodayKey();
        scheduleMidnight();
      }, getMsUntilLocalMidnight());
    };

    const syncClock = () => {
      refreshTodayKey();
      scheduleMidnight();
    };

    syncClock();
    const interval = setInterval(refreshTodayKey, 30_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        syncClock();
      } else {
        flushPendingPersist();
      }
    };
    window.addEventListener("focus", syncClock);
    window.addEventListener("pagehide", flushPendingPersist);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (midnightTimer) clearTimeout(midnightTimer);
      clearInterval(interval);
      window.removeEventListener("focus", syncClock);
      window.removeEventListener("pagehide", flushPendingPersist);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refreshTodayKey]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSettingsOpen(false);
      setExtrasMenuOpen(false);
      const state = useJournalStore.getState();
      if (state.selectedDate) state.openDaySheet(null);
      if (state.selectedMediaDate) state.openMediaSheet(null);
      if (state.selectedNoteDate) state.openNoteSheet(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    } else {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          for (const reg of regs) void reg.unregister();
        })
        .catch(() => {});
    }
  }, []);

  // Core tabs never overflow or scroll horizontally (Month is toggled inside Year)
  const coreTabs: PageTab[] = useMemo(() => {
    const list: PageTab[] = [
      { id: "year", label: "Mood", icon: <Grid3X3 className="w-[18px] h-[18px]" /> },
      { id: "weather", label: "Weather", icon: <CloudSun className="w-[18px] h-[18px]" /> },
    ];
    if (settings.optionalPages.media) {
      list.push({ id: "media", label: "Media", icon: <Film className="w-[18px] h-[18px]" /> });
    }
    if (settings.optionalPages.highlights) {
      list.push({ id: "highlights", label: "Notes", icon: <Quote className="w-[18px] h-[18px]" /> });
    }
    return list;
  }, [settings.optionalPages.media, settings.optionalPages.highlights]);

  // Extra add-ons tucked into a single clean menu so bottom bar never scrolls
  const extraAddons: PageTab[] = useMemo(() => {
    const extras: PageTab[] = [];
    if (settings.optionalPages.energy) {
      extras.push({
        id: "energy",
        label: "Energy",
        icon: <BatteryCharging className="w-4 h-4" />,
      });
    }
    if (settings.optionalPages.focus) {
      extras.push({
        id: "focus",
        label: "Focus",
        icon: <Target className="w-4 h-4" />,
      });
    }
    for (const tracker of settings.customTrackers) {
      if (tracker.enabled) {
        extras.push({
          id: tracker.id as PageId,
          label: tracker.name,
          icon: <Sparkles className="w-4 h-4" />,
        });
      }
    }
    return extras;
  }, [settings.optionalPages.energy, settings.optionalPages.focus, settings.customTrackers]);

  const allOrder = useMemo(
    () => [...coreTabs.map((t) => t.id), ...extraAddons.map((t) => t.id)],
    [coreTabs, extraAddons]
  );

  const handleSelectPage = (nextPage: PageId) => {
    setExtrasMenuOpen(false);
    if (nextPage === currentPage) return;
    const prevIdx = allOrder.indexOf(prevPageRef.current);
    const nextIdx = allOrder.indexOf(nextPage);
    const dir =
      prevIdx !== -1 && nextIdx !== -1 && nextIdx < prevIdx ? "backward" : "forward";
    setFlipDirection(dir);
    setLeavingPage(currentPage);
    setFlipNonce((n) => n + 1);
    if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
    turnTimerRef.current = setTimeout(() => {
      setLeavingPage(null);
      turnTimerRef.current = null;
    }, 420);
    prevPageRef.current = nextPage;
    setPage(nextPage);
  };

  useEffect(() => {
    return () => {
      if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
      if (coverCloseTimerRef.current) clearTimeout(coverCloseTimerRef.current);
    };
  }, []);

  const hasCoverLock = Boolean(
    settings.coverLockPattern && settings.coverLockPattern.length === 3
  );

  const handleCloseCover = () => {
    setExtrasMenuOpen(false);
    setSettingsOpen(false);
    setCoverClosing(true);
    closeCover();
    if (coverCloseTimerRef.current) clearTimeout(coverCloseTimerRef.current);
    coverCloseTimerRef.current = setTimeout(() => {
      setCoverClosing(false);
      coverCloseTimerRef.current = null;
    }, 460);
  };

  const renderPageContent = (pageId: PageId) => {
    if (pageId === "year") return <YearGridPage />;
    if (pageId === "weather") return <WeatherPage />;
    if (pageId === "media") return <MediaPage />;
    if (pageId === "highlights") return <HighlightsPage />;
    if (pageId === "energy") return <EnergyPage />;
    if (pageId === "focus") return <FocusPage />;
    const custom = settings.customTrackers.find((t) => t.id === pageId && t.enabled);
    return custom ? <CustomTrackerPage tracker={custom} /> : null;
  };

  const isDark = settings.themeMode === "dark";

  const isExtraActive = extraAddons.some((e) => e.id === currentPage);
  const gridColsClass =
    coreTabs.length + (extraAddons.length > 0 ? 1 : 0) <= 2
      ? "grid-cols-2"
      : coreTabs.length + (extraAddons.length > 0 ? 1 : 0) === 3
        ? "grid-cols-3"
        : coreTabs.length + (extraAddons.length > 0 ? 1 : 0) === 4
          ? "grid-cols-4"
          : "grid-cols-5";

  return (
    <div
      className={[
        "h-[100dvh] w-full flex justify-center sm:items-center sm:py-3 sm:px-3 overflow-hidden transition-colors",
        isDark ? "bg-[#14110e]" : "",
      ].join(" ")}
    >
      <div
        className={[
          "relative w-full max-w-[430px] h-full sm:h-[820px] sm:max-h-[94dvh] flex flex-col paper-surface sm:rounded-[26px] sm:border sm:border-[#D6C9B2] sm:shadow-[0_20px_50px_rgba(47,38,30,0.16)] overflow-hidden",
          isDark ? "theme-dark" : "",
        ].join(" ")}
      >
        {/* Clean Top Header */}
        <header className="relative z-20 shrink-0 flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#E8DEC9]">
          <button
            type="button"
            onClick={() => handleSelectPage("year")}
            className="flex items-baseline gap-2 min-w-0"
          >
            <span className="font-hand text-[28px] font-bold text-[#2F261E] leading-none truncate">
              {settings.title}
            </span>
            <span className="font-mono-code text-xs text-[#8A7865]">
              {settings.activeYear}
            </span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleCloseCover}
              title={hasCoverLock ? "Close and lock diary" : "Close notebook cover"}
              aria-label={hasCoverLock ? "Close and lock diary" : "Close notebook cover"}
              className={[
                "relative w-9 h-9 rounded-full flex items-center justify-center transition",
                hasCoverLock
                  ? "bg-[#EFE5D2] text-[#2F261E] hover:bg-[#E4D9C3]"
                  : "text-[#6B5B4B] hover:bg-[#EFE6D5]",
              ].join(" ")}
            >
              <BookLock className="w-[18px] h-[18px]" />
              {hasCoverLock && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#C85A32]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => openDaySheet(todayKey)}
              className="rounded-full bg-[#2F261E] px-3.5 py-1.5 text-xs font-semibold text-[#FAF5EA] hover:bg-[#43372C] transition"
            >
              Today
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#6B5B4B] hover:bg-[#EFE6D5] transition"
            >
              <Settings2 className="w-[18px] h-[18px]" />
            </button>
          </div>
        </header>

        {/* Scrollable Page Content with Cover-Style 3D Page-Turn Overlay */}
        <div className="relative flex-1 min-h-0 overflow-hidden">
          <main
            className="relative h-full overflow-y-auto overflow-x-hidden no-scrollbar"
            onClick={() => extrasMenuOpen && setExtrasMenuOpen(false)}
          >
            {!hydrated ? (
              <div className="flex h-full items-center justify-center p-6">
                <p className="font-hand text-2xl text-[#766859]">Loading...</p>
              </div>
            ) : (
              <div className="min-h-full">
                {leavingPage && flipDirection === "backward"
                  ? renderPageContent(leavingPage)
                  : renderPageContent(currentPage)}
              </div>
            )}
          </main>

          {hydrated && leavingPage && (
            <div
              key={`turn-${flipNonce}`}
              className={[
                "pointer-events-none absolute inset-0 z-10 overflow-hidden paper-surface",
                flipDirection === "forward"
                  ? "animate-page-forward"
                  : "animate-page-backward",
              ].join(" ")}
            >
              {flipDirection === "forward"
                ? renderPageContent(leavingPage)
                : renderPageContent(currentPage)}
            </div>
          )}
        </div>

        {/* Extras Add-On Popover (appears cleanly above bottom bar, zero horizontal scroll) */}
        {extrasMenuOpen && extraAddons.length > 0 && (
          <div className="absolute bottom-14 right-2 z-30 w-48 rounded-2xl border border-[#CBBBA0] bg-[#FFFDF8] p-1.5 shadow-xl space-y-1">
            <p className="px-2 pt-0.5 text-[10px] font-bold uppercase tracking-wider text-[#8A7865]">
              Extra Pages
            </p>
            {extraAddons.map((addon) => {
              const active = currentPage === addon.id;
              return (
                <button
                  key={addon.id}
                  type="button"
                  onClick={() => handleSelectPage(addon.id)}
                  className={[
                    "w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-bold transition text-left",
                    active
                      ? "bg-[#2F261E] text-[#FAF5EA]"
                      : "text-[#4D3F32] hover:bg-[#EFE5D2]",
                  ].join(" ")}
                >
                  {addon.icon}
                  <span className="truncate">{addon.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Fixed-Fit Bottom Tab Bar (never overflows or scrolls horizontally) */}
        <nav
          aria-label="Pages"
          className="relative z-20 shrink-0 border-t border-[#E8DEC9] bg-[#FAF5EA]/95 px-2 py-1.5"
        >
          <div className={`grid ${gridColsClass} gap-1`}>
            {coreTabs.map((tab) => {
              const active = currentPage === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectPage(tab.id)}
                  className={[
                    "flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 px-1 text-[11px] font-bold transition",
                    active
                      ? "text-[#2F261E] bg-[#EFE5D2]"
                      : "text-[#8A7865] hover:text-[#4D3F32]",
                  ].join(" ")}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}

            {extraAddons.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (extraAddons.length === 1) {
                    handleSelectPage(extraAddons[0].id);
                  } else {
                    setExtrasMenuOpen((v) => !v);
                  }
                }}
                className={[
                  "flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 px-1 text-[11px] font-bold transition",
                  isExtraActive || extrasMenuOpen
                    ? "text-[#2F261E] bg-[#EFE5D2]"
                    : "text-[#8A7865] hover:text-[#4D3F32]",
                ].join(" ")}
              >
                <Sparkles className="w-[18px] h-[18px]" />
                <span>
                  {extraAddons.length === 1 ? extraAddons[0].label.slice(0, 7) : "Extras"}
                </span>
              </button>
            )}
          </div>
        </nav>

        <DayEntrySheet />
        <MediaEntrySheet />
        <NoteEntrySheet />
        <JournalSettingsSheet
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
        />
        <NotebookCoverOverlay closing={coverClosing} />
        <UnlockToast />
      </div>
    </div>
  );
}
