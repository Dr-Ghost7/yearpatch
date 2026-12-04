"use client";

import React, { useMemo, useState } from "react";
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

  const [showWeatherLayer, setShowWeatherLayer] = useState(false);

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
    <div className="p-2.5 pb-3 space-y-2">
      {/* Simple Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
            {settings.activeYear} in Pixels
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowWeatherLayer((v) => !v)}
          className={[
            "rounded-full border px-2 py-0.5 text-[10px] font-semibold transition",
            showWeatherLayer
              ? "border-[#6C8EAD] bg-[#6C8EAD]/15 text-[#2F261E]"
              : "border-[#D8CBB4] text-[#8A7865]",
          ].join(" ")}
        >
          Sky {showWeatherLayer ? "On" : "Off"}
        </button>
      </div>

      {/* Color Key & Marker Picker */}
      <MoodBrushPalette />

      {/* Clean 12x31 Hand-Paintable Grid */}
      <div
        {...bindPointerHandlers}
        className={[
          "rounded-xl border border-[#D8CBB4] bg-[#FFFDF8]/90 p-1.5 shadow-inner select-none",
          activeBrushMoodId ? "touch-none cursor-crosshair" : "",
        ].join(" ")}
      >
        <div className="grid grid-cols-[16px_repeat(12,minmax(0,1fr))] gap-[2px] mb-1">
          <div />
          {MONTH_SHORT_NAMES.map((m, idx) => (
            <div
              key={idx}
              className="text-center font-hand text-xs font-bold text-[#5A4C3E] leading-none"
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
              <span className="text-[8px] font-mono-code text-right pr-0.5 text-[#8A7865] leading-none">
                {rowIdx + 1}
              </span>
              {row.map((dateKey, colIdx) => {
                if (!dateKey) {
                  return (
                    <div
                      key={`empty-${rowIdx}-${colIdx}`}
                      className="h-[15px] rounded-[3px] bg-[#ECE2CE]/40"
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
                      showWeatherLayer={showWeatherLayer}
                      showMediaLayer={showWeatherLayer && settings.optionalPages.media}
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
