"use client";

import React, { useMemo, useState } from "react";
import { MoodBrushPalette } from "@/components/craft/MoodBrushPalette";
import { ScribbleBlock } from "@/components/craft/ScribbleBlock";
import { useHandPainter } from "@/components/craft/useHandPainter";
import { MonthSpreadPage } from "@/components/pages/MonthSpreadPage";
import {
  buildYearGridMatrix,
  computeJournalInsights,
  getDaysInYear,
  MONTH_SHORT_NAMES,
} from "@/lib/dateGrid";
import { useJournalStore } from "@/store/useJournalStore";

export function YearGridPage() {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const todayKey = useJournalStore((s) => s.todayKey);
  const activeBrushMoodId = useJournalStore((s) => s.activeBrushMoodId);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);
  const justScribbledDates = useJournalStore((s) => s.justScribbledDates);

  const [viewMode, setViewMode] = useState<"year" | "month">("month");

  const { liveStroke, bindPointerHandlers } = useHandPainter(activeBrushMoodId);

  const matrix = useMemo(
    () => buildYearGridMatrix(settings.activeYear),
    [settings.activeYear]
  );

  const moodById = useMemo(
    () => new Map(settings.moods.map((m) => [m.id, m])),
    [settings.moods]
  );

  const yearInsights = useMemo(
    () => computeJournalInsights(settings.activeYear, entries, settings.moods),
    [settings.activeYear, entries, settings.moods]
  );
  const totalDaysInYear = getDaysInYear(settings.activeYear);

  return (
    <div className="px-3 py-1.5 space-y-1.5">
      {/* Year / Month Toggle inside the Year Page */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-lg bg-[#EFE5D2] p-0.5">
          {(["month", "year"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={[
                "rounded-md px-3.5 py-1.5 text-xs font-bold capitalize transition",
                viewMode === mode
                  ? "bg-[#2F261E] text-[#FAF5EA] shadow-xs"
                  : "text-[#6B5B4B] hover:text-[#2F261E]",
              ].join(" ")}
            >
              {mode}
            </button>
          ))}
        </div>

        <span className="text-xs font-medium text-[#766859]">
          {viewMode === "year" ? `${settings.activeYear} Grid` : "Monthly Spread"}
        </span>
      </div>

      {viewMode === "month" ? (
        <MonthSpreadPage embedded />
      ) : (
        <>
          <MoodBrushPalette />

          <div
            {...bindPointerHandlers}
            className={[
              "select-none",
              activeBrushMoodId ? "touch-none cursor-crosshair" : "",
            ].join(" ")}
          >
            <div className="grid grid-cols-[20px_repeat(12,minmax(0,1fr))] gap-[2px] mb-1">
              <div />
              {MONTH_SHORT_NAMES.map((m, idx) => (
                <div
                  key={idx}
                  className="text-center font-hand text-sm font-bold text-[#6B5B4B] leading-none"
                >
                  {m}
                </div>
              ))}
            </div>

            <div className="space-y-[2px]">
              {matrix.map((row, rowIdx) => (
                <div
                  key={rowIdx}
                  className="grid grid-cols-[20px_repeat(12,minmax(0,1fr))] gap-[2px] items-center"
                >
                  <span className="text-[10px] font-mono-code text-right pr-1 text-[#9A8A78] leading-none">
                    {rowIdx + 1}
                  </span>
                  {row.map((dateKey, colIdx) => {
                    if (!dateKey) {
                      return (
                        <div
                          key={`empty-${rowIdx}-${colIdx}`}
                          className="h-[clamp(11px,1.58dvh,14px)] rounded-[2px] bg-[#EAE0CC]/35"
                        />
                      );
                    }
                    const entry = entries[dateKey];
                    const mood = entry?.moodId ? moodById.get(entry.moodId) : undefined;
                    return (
                      <div key={dateKey} className="h-[clamp(11px,1.58dvh,14px)]">
                        <ScribbleBlock
                          dateKey={dateKey}
                          entry={entry}
                          mood={mood}
                          moodMap={moodById}
                          liveStroke={
                            liveStroke?.dateKey === dateKey
                              ? liveStroke.stroke
                              : undefined
                          }
                          patternMode={settings.patternAccessibilityMode}
                          isToday={dateKey === todayKey}
                          justScribbledTimestamp={justScribbledDates[dateKey]}
                          size="compact"
                          showWeatherLayer={false}
                          showMediaLayer={false}
                          showEnergyDot={false}
                          onClick={() => {
                            if (activeBrushMoodId) return;
                            openDaySheet(dateKey);
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="mt-2 pt-2 border-t border-[#EAE0CC] flex flex-wrap items-center justify-between gap-2 text-xs text-[#7A6B5A]">
              <span>
                <strong className="text-[#2F261E]">{yearInsights.filledDaysCount}</strong> / {totalDaysInYear} days logged
              </span>
              <div className="flex items-center gap-3">
                {yearInsights.topMood && (
                  <span>
                    Top: <strong className="text-[#2F261E]">{yearInsights.topMood.mood.label}</strong>
                  </span>
                )}
                <span>
                  Best run: <strong className="text-[#2F261E]">{yearInsights.longestStreak}d</strong>
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
