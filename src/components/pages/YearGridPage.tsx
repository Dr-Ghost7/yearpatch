"use client";

import React, { useMemo } from "react";
import { MoodBrushPalette } from "@/components/craft/MoodBrushPalette";
import { ScribbleBlock } from "@/components/craft/ScribbleBlock";
import { useHandPainter } from "@/components/craft/useHandPainter";
import {
  buildYearGridMatrix,
  getLocalTodayKey,
  MONTH_SHORT_NAMES,
} from "@/lib/dateGrid";
import { useJournalStore } from "@/store/useJournalStore";

export function YearGridPage() {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const activeBrushMoodId = useJournalStore((s) => s.activeBrushMoodId);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);
  const justScribbledDates = useJournalStore((s) => s.justScribbledDates);

  const { liveStroke, bindPointerHandlers } = useHandPainter(activeBrushMoodId);

  const todayKey = getLocalTodayKey();
  const matrix = useMemo(
    () => buildYearGridMatrix(settings.activeYear),
    [settings.activeYear]
  );

  const moodById = useMemo(
    () => new Map(settings.moods.map((m) => [m.id, m])),
    [settings.moods]
  );

  return (
    <div className="px-3 py-2.5 space-y-2.5">
      {/* Simple Color Key */}
      <MoodBrushPalette />

      {/* Direct Paper 12x31 Grid (no extra wrapper box) */}
      <div
        {...bindPointerHandlers}
        className={[
          "select-none",
          activeBrushMoodId ? "touch-none cursor-crosshair" : "",
        ].join(" ")}
      >
        <div className="grid grid-cols-[16px_repeat(12,minmax(0,1fr))] gap-[2px] mb-1">
          <div />
          {MONTH_SHORT_NAMES.map((m, idx) => (
            <div
              key={idx}
              className="text-center font-hand text-xs font-bold text-[#6B5B4B] leading-none"
            >
              {m}
            </div>
          ))}
        </div>

        <div className="space-y-[2px]">
          {matrix.map((row, rowIdx) => (
            <div
              key={rowIdx}
              className="grid grid-cols-[16px_repeat(12,minmax(0,1fr))] gap-[2px] items-center"
            >
              <span className="text-[8px] font-mono-code text-right pr-0.5 text-[#9A8A78] leading-none">
                {rowIdx + 1}
              </span>
              {row.map((dateKey, colIdx) => {
                if (!dateKey) {
                  return (
                    <div
                      key={`empty-${rowIdx}-${colIdx}`}
                      className="h-[15px] rounded-[2px] bg-[#EAE0CC]/35"
                    />
                  );
                }
                const entry = entries[dateKey];
                const mood = entry?.moodId ? moodById.get(entry.moodId) : undefined;
                return (
                  <div key={dateKey} className="h-[15px]">
                    <ScribbleBlock
                      dateKey={dateKey}
                      entry={entry}
                      mood={mood}
                      moodMap={moodById}
                      liveStroke={
                        liveStroke?.dateKey === dateKey ? liveStroke.stroke : undefined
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
      </div>
    </div>
  );
}
