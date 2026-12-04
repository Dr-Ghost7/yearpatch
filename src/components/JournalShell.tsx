"use client";

import React, { useEffect, useState } from "react";
import {
  BatteryCharging,
  BookOpen,
  CalendarDays,
  CloudSun,
  Eye,
  Film,
  Grid3X3,
  Quote,
  Settings2,
  Sparkles,
  Target,
} from "lucide-react";
import { DayEntrySheet } from "@/components/modals/DayEntrySheet";
import { JournalSettingsSheet } from "@/components/modals/JournalSettingsSheet";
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
  const settings = useJournalStore((s) => s.settings);
  const updateSettings = useJournalStore((s) => s.updateSettings);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);

  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Register lightweight offline PWA service worker in production/supported browsers
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Silent fallback if unsupported
      });
    }
  }, []);

  const tabs: PageTab[] = [
    { id: "cover", label: "Cover", icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: "year", label: "Year", icon: <Grid3X3 className="w-3.5 h-3.5" /> },
    { id: "month", label: "Month", icon: <CalendarDays className="w-3.5 h-3.5" /> },
    { id: "weather", label: "Weather", icon: <CloudSun className="w-3.5 h-3.5" /> },
  ];

  if (settings.optionalPages.media) {
    tabs.push({ id: "media", label: "Media", icon: <Film className="w-3.5 h-3.5" /> });
  }
  if (settings.optionalPages.highlights) {
    tabs.push({
      id: "highlights",
      label: "Notes",
      icon: <Quote className="w-3.5 h-3.5" />,
    });
  }
  if (settings.optionalPages.energy) {
    tabs.push({
      id: "energy",
      label: "Energy",
      icon: <BatteryCharging className="w-3.5 h-3.5" />,
    });
  }
  if (settings.optionalPages.focus) {
    tabs.push({ id: "focus", label: "Focus", icon: <Target className="w-3.5 h-3.5" /> });
  }
  for (const tracker of settings.customTrackers) {
    if (tracker.enabled) {
      tabs.push({
        id: tracker.id as PageId,
        label: tracker.name.slice(0, 9),
        icon: <Sparkles className="w-3.5 h-3.5" />,
      });
    }
  }

  const activeCustomTracker = settings.customTrackers.find(
    (t) => t.id === currentPage && t.enabled
  );

  return (
    <div className="min-h-[100dvh] w-full flex justify-center sm:py-4 sm:px-3">
      {/* Phone-sized Bullet Journal Frame */}
      <div className="relative w-full max-w-[440px] min-h-[100dvh] sm:min-h-[780px] sm:max-h-[860px] flex flex-col paper-surface sm:rounded-[28px] sm:border-2 sm:border-[#CBBBA0] sm:shadow-[0_24px_60px_rgba(47,38,30,0.22)] overflow-hidden">
        {/* Left stitched notebook spine */}
        <div className="absolute left-0 top-0 bottom-0 w-2.5 notebook-spine border-r border-[#DFD2BA]/70 pointer-events-none z-30" />

        {/* Top Notebook Bar */}
        <header className="relative z-20 flex items-center justify-between gap-2 pl-5 pr-3.5 py-2.5 border-b border-[#E4D9C3] bg-[#FAF5EA]/90 backdrop-blur-xs">
          <button
            type="button"
            onClick={() => setPage("cover")}
            className="text-left min-w-0"
          >
            <p className="font-hand text-2xl font-bold text-[#2F261E] leading-none truncate">
              {settings.title}
            </p>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                updateSettings({
                  patternAccessibilityMode: !settings.patternAccessibilityMode,
                })
              }
              title="Toggle Color-Blind Pattern Overlay"
              className={[
                "inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-bold transition",
                settings.patternAccessibilityMode
                  ? "border-[#2F261E] bg-[#2F261E] text-[#FAF5EA]"
                  : "border-[#D4C5AC] bg-[#FFFDF7] text-[#5A4C3E]",
              ].join(" ")}
            >
              <Eye className="w-3 h-3" />
              Patterns
            </button>

            <button
              type="button"
              onClick={() => openDaySheet(getLocalTodayKey())}
              className="rounded-full bg-[#C85A32] px-2.5 py-1 text-[11px] font-bold text-[#FAF5EA] shadow-xs hover:bg-[#B24B26]"
            >
              Today
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open journal settings"
              className="w-7 h-7 rounded-full border border-[#D4C5AC] bg-[#FFFDF7] flex items-center justify-center text-[#5A4C3E] hover:border-[#8D7B68]"
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Main Scrollable Page Viewport with Page-Flip Animation */}
        <main className="relative flex-1 overflow-y-auto pl-2.5">
          {!hydrated ? (
            <div className="flex h-full min-h-[420px] items-center justify-center p-6">
              <p className="font-hand text-2xl text-[#766859]">
                Opening your journal pages...
              </p>
            </div>
          ) : (
            <div key={currentPage} className="animate-page-flip">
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

        {/* Bottom Bookmark Tab Bar */}
        <nav
          aria-label="Journal pages"
          className="relative z-20 border-t border-[#E4D9C3] bg-[#F5EDE0]/95 pl-3 pr-2 py-2"
        >
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {tabs.map((tab) => {
              const active = currentPage === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPage(tab.id)}
                  className={[
                    "shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition",
                    active
                      ? "bg-[#2F261E] text-[#FAF5EA] shadow-xs"
                      : "bg-[#FFFDF7]/85 text-[#5A4C3E] border border-[#DFD2BA] hover:border-[#A8967E]",
                  ].join(" ")}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Modals */}
        <DayEntrySheet />
        <JournalSettingsSheet
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
        />
      </div>
    </div>
  );
}
