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

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    } else {
      // Unregister any previously installed SW during local development so HMR stays clean
      navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) void reg.unregister();
      }).catch(() => {});
    }
  }, []);

  const tabs: PageTab[] = [
    { id: "cover", label: "Cover", icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: "year", label: "Year", icon: <Grid3X3 className="w-3.5 h-3.5" /> },
    { id: "month", label: "Month", icon: <CalendarDays className="w-3.5 h-3.5" /> },
    { id: "weather", label: "Sky", icon: <CloudSun className="w-3.5 h-3.5" /> },
  ];

  if (settings.optionalPages.media) {
    tabs.push({ id: "media", label: "Media", icon: <Film className="w-3.5 h-3.5" /> });
  }
  if (settings.optionalPages.highlights) {
    tabs.push({ id: "highlights", label: "Notes", icon: <Quote className="w-3.5 h-3.5" /> });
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
        label: tracker.name.slice(0, 8),
        icon: <Sparkles className="w-3.5 h-3.5" />,
      });
    }
  }

  const activeCustomTracker = settings.customTrackers.find(
    (t) => t.id === currentPage && t.enabled
  );

  return (
    <div className="h-[100dvh] w-full flex justify-center sm:items-center sm:py-3 sm:px-3 overflow-hidden">
      {/* Phone-sized Bullet Journal Frame (pinned header + bottom nav, single inner scroll) */}
      <div className="relative w-full max-w-[430px] h-full sm:h-[820px] sm:max-h-[94dvh] flex flex-col paper-surface sm:rounded-[26px] sm:border-2 sm:border-[#CBBBA0] sm:shadow-[0_24px_60px_rgba(47,38,30,0.22)] overflow-hidden">
        {/* Left stitched notebook spine */}
        <div className="absolute left-0 top-0 bottom-0 w-2 notebook-spine border-r border-[#DFD2BA]/70 pointer-events-none z-30" />

        {/* Pinned Top Bar */}
        <header className="relative z-20 shrink-0 flex items-center justify-between gap-2 pl-4 pr-3 py-2 border-b border-[#E4D9C3] bg-[#FAF5EA]/95">
          <button
            type="button"
            onClick={() => setPage("cover")}
            className="text-left min-w-0"
          >
            <p className="font-hand text-[26px] font-bold text-[#2F261E] leading-none truncate">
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
              title="Toggle color-blind patterns"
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
              aria-label="Open settings"
              className="w-7 h-7 rounded-full border border-[#D4C5AC] bg-[#FFFDF7] flex items-center justify-center text-[#5A4C3E] hover:border-[#8D7B68]"
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Single Scrollable Page Area */}
        <main className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden pl-2">
          {!hydrated ? (
            <div className="flex h-full items-center justify-center p-6">
              <p className="font-hand text-2xl text-[#766859]">Loading...</p>
            </div>
          ) : (
            <div key={currentPage} className="animate-page-flip min-h-full">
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

        {/* Pinned Bottom Tab Bar */}
        <nav
          aria-label="Pages"
          className="relative z-20 shrink-0 border-t border-[#E4D9C3] bg-[#F5EDE0]/95 pl-3 pr-2 py-1.5"
        >
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {tabs.map((tab) => {
              const active = currentPage === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPage(tab.id)}
                  className={[
                    "shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition",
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

        <DayEntrySheet />
        <JournalSettingsSheet
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
        />
      </div>
    </div>
  );
}
