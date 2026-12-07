"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BatteryCharging,
  BookLock,
  CalendarDays,
  CloudSun,
  Film,
  Grid3X3,
  Quote,
  Settings2,
  Sparkles,
  Target,
} from "lucide-react";
import { NotebookCoverOverlay } from "@/components/NotebookCoverOverlay";
import { DayEntrySheet } from "@/components/modals/DayEntrySheet";
import { JournalSettingsSheet } from "@/components/modals/JournalSettingsSheet";
import { MediaEntrySheet } from "@/components/modals/MediaEntrySheet";
import { CoverPage } from "@/components/pages/CoverPage";
import { HighlightsPage } from "@/components/pages/HighlightsPage";
import { MediaPage } from "@/components/pages/MediaPage";
import { MonthSpreadPage } from "@/components/pages/MonthSpreadPage";
import {
  CustomTrackerPage,
  EnergyPage,
  FocusPage,
} from "@/components/pages/TrackerPages";
import { WeatherPage } from "@/components/pages/WeatherPage";
import { YearGridPage } from "@/components/pages/YearGridPage";
import { getLocalTodayKey } from "@/lib/dateGrid";
import { useJournalStore } from "@/store/useJournalStore";
import type { PageId } from "@/types/journal";

interface PageTab {
  id: PageId;
  label: string;
  icon: React.ReactNode;
}

export function JournalShell() {
  const hydrated = useJournalStore((s) => s.hydrated);
  const hydrate = useJournalStore((s) => s.hydrate);
  const currentPage = useJournalStore((s) => s.currentPage);
  const setPage = useJournalStore((s) => s.setPage);
  const closeCover = useJournalStore((s) => s.closeCover);
  const settings = useJournalStore((s) => s.settings);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [flipDirection, setFlipDirection] = useState<"forward" | "backward">("forward");
  const prevPageRef = useRef<PageId>(currentPage);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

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

  const tabs: PageTab[] = useMemo(() => {
    const list: PageTab[] = [
      { id: "year", label: "Year", icon: <Grid3X3 className="w-4 h-4" /> },
      { id: "month", label: "Month", icon: <CalendarDays className="w-4 h-4" /> },
      { id: "weather", label: "Sky", icon: <CloudSun className="w-4 h-4" /> },
    ];

    if (settings.optionalPages.media) {
      list.push({ id: "media", label: "Media", icon: <Film className="w-4 h-4" /> });
    }
    if (settings.optionalPages.highlights) {
      list.push({ id: "highlights", label: "Notes", icon: <Quote className="w-4 h-4" /> });
    }
    if (settings.optionalPages.energy) {
      list.push({
        id: "energy",
        label: "Energy",
        icon: <BatteryCharging className="w-4 h-4" />,
      });
    }
    if (settings.optionalPages.focus) {
      list.push({ id: "focus", label: "Focus", icon: <Target className="w-4 h-4" /> });
    }
    for (const tracker of settings.customTrackers) {
      if (tracker.enabled) {
        list.push({
          id: tracker.id as PageId,
          label: tracker.name.slice(0, 8),
          icon: <Sparkles className="w-4 h-4" />,
        });
      }
    }
    return list;
  }, [settings.optionalPages, settings.customTrackers]);

  const handleSelectPage = (nextPage: PageId) => {
    if (nextPage === currentPage) return;
    const prevIdx = tabs.findIndex((t) => t.id === prevPageRef.current);
    const nextIdx = tabs.findIndex((t) => t.id === nextPage);
    if (prevIdx !== -1 && nextIdx !== -1) {
      setFlipDirection(nextIdx >= prevIdx ? "forward" : "backward");
    } else {
      setFlipDirection("forward");
    }
    prevPageRef.current = nextPage;
    setPage(nextPage);
  };

  const activeCustomTracker = settings.customTrackers.find(
    (t) => t.id === currentPage && t.enabled
  );

  return (
    <div className="h-[100dvh] w-full flex justify-center sm:items-center sm:py-3 sm:px-3 overflow-hidden">
      <div className="relative w-full max-w-[430px] h-full sm:h-[820px] sm:max-h-[94dvh] flex flex-col paper-surface sm:rounded-[26px] sm:border sm:border-[#D6C9B2] sm:shadow-[0_20px_50px_rgba(47,38,30,0.16)] overflow-hidden">
        {/* Clean Top Header */}
        <header className="relative z-20 shrink-0 flex items-center justify-between gap-2 px-3.5 py-2 border-b border-[#E8DEC9]">
          <button
            type="button"
            onClick={() => handleSelectPage(currentPage === "cover" ? "year" : "cover")}
            className="flex items-baseline gap-2 min-w-0"
          >
            <span className="font-hand text-[26px] font-bold text-[#2F261E] leading-none truncate">
              {settings.title}
            </span>
            <span className="font-mono-code text-[11px] text-[#8A7865]">
              {settings.activeYear}
            </span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={closeCover}
              title="Close notebook cover"
              aria-label="Close notebook cover"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[#6B5B4B] hover:bg-[#EFE6D5] transition"
            >
              <BookLock className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => openDaySheet(getLocalTodayKey())}
              className="rounded-full bg-[#2F261E] px-2.5 py-1 text-[11px] font-semibold text-[#FAF5EA] hover:bg-[#43372C] transition"
            >
              Today
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[#6B5B4B] hover:bg-[#EFE6D5] transition"
            >
              <Settings2 className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Page Content with 3D Page-Turn Animation */}
        <main className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
          {!hydrated ? (
            <div className="flex h-full items-center justify-center p-6">
              <p className="font-hand text-2xl text-[#766859]">Loading...</p>
            </div>
          ) : (
            <div
              key={currentPage}
              className={[
                "min-h-full",
                flipDirection === "forward"
                  ? "animate-page-forward"
                  : "animate-page-backward",
              ].join(" ")}
            >
              {currentPage === "cover" && <CoverPage />}
              {currentPage === "year" && <YearGridPage />}
              {currentPage === "month" && <MonthSpreadPage />}
              {currentPage === "weather" && <WeatherPage />}
              {currentPage === "media" && <MediaPage />}
              {currentPage === "highlights" && <HighlightsPage />}
              {currentPage === "energy" && <EnergyPage />}
              {currentPage === "focus" && <FocusPage />}
              {activeCustomTracker && <CustomTrackerPage tracker={activeCustomTracker} />}
            </div>
          )}
        </main>

        {/* Clean Flat Bottom Tab Bar */}
        <nav
          aria-label="Pages"
          className="relative z-20 shrink-0 border-t border-[#E8DEC9] bg-[#FAF5EA]/95 px-2 py-1"
        >
          <div
            className={
              tabs.length <= 5
                ? "grid grid-cols-5 gap-1"
                : "flex items-center gap-1 overflow-x-auto no-scrollbar"
            }
          >
            {tabs.map((tab) => {
              const active = currentPage === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectPage(tab.id)}
                  className={[
                    "shrink-0 flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 px-2 text-[10px] font-bold transition",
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
          </div>
        </nav>

        <DayEntrySheet />
        <MediaEntrySheet />
        <JournalSettingsSheet
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
        />
        <NotebookCoverOverlay />
      </div>
    </div>
  );
}
