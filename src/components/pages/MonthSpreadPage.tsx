"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Sticker } from "lucide-react";
import { MediaTypeIcon } from "@/components/craft/CraftIcons";
import { DecorationDrawer, DecorationLayer } from "@/components/craft/DecorationLayer";
import { MoodBrushPalette } from "@/components/craft/MoodBrushPalette";
import { ScribbleBlock } from "@/components/craft/ScribbleBlock";
import { useHandPainter } from "@/components/craft/useHandPainter";
import {
  buildMonthCalendarWeeks,
  computeJournalInsights,
  getLocalTodayKey,
  MONTH_ABBR_NAMES,
  MONTH_NAMES,
} from "@/lib/dateGrid";
import { MEDIA_OPTIONS } from "@/lib/defaults";
import { useJournalStore } from "@/store/useJournalStore";

const MON_FIRST_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function MonthSpreadPage({ embedded = false }: { embedded?: boolean }) {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const activeMonth = useJournalStore((s) => s.activeMonth);
  const setActiveMonth = useJournalStore((s) => s.setActiveMonth);
  const activeBrushMoodId = useJournalStore((s) => s.activeBrushMoodId);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);
  const justScribbledDates = useJournalStore((s) => s.justScribbledDates);

  const [decorateMode, setDecorateMode] = useState(false);

  const { liveStroke, bindPointerHandlers } = useHandPainter(
    decorateMode ? null : activeBrushMoodId
  );

  const todayKey = getLocalTodayKey();
  const pageKey = `month-${settings.activeYear}-${String(activeMonth).padStart(2, "0")}`;

  const weeks = useMemo(
    () => buildMonthCalendarWeeks(settings.activeYear, activeMonth, true),
    [settings.activeYear, activeMonth]
  );

  const moodById = useMemo(
    () => new Map(settings.moods.map((m) => [m.id, m])),
    [settings.moods]
  );

  const insights = useMemo(
    () => computeJournalInsights(settings.activeYear, entries, settings.moods, activeMonth),
    [settings.activeYear, entries, settings.moods, activeMonth]
  );

  const topMediaMeta = insights.topMediaType
    ? MEDIA_OPTIONS.find((m) => m.id === insights.topMediaType?.type)
    : null;

  return (
    <div className={embedded ? "relative pb-4 space-y-2" : "relative px-3 py-2.5 pb-5 space-y-2.5"}>
      <DecorationLayer pageKey={pageKey} decorateMode={decorateMode} />

      {/* Month Header */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveMonth(activeMonth === 1 ? 12 : activeMonth - 1)}
            aria-label="Previous month"
            className="w-7 h-7 rounded-full flex items-center justify-center text-[#5A4C3E] hover:bg-[#EFE6D5]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h2 className="font-hand text-2xl font-bold text-[#2F261E] leading-none min-w-[116px] text-center">
            {MONTH_NAMES[activeMonth - 1]}
          </h2>
          <button
            type="button"
            onClick={() => setActiveMonth(activeMonth === 12 ? 1 : activeMonth + 1)}
            aria-label="Next month"
            className="w-7 h-7 rounded-full flex items-center justify-center text-[#5A4C3E] hover:bg-[#EFE6D5]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setDecorateMode((v) => !v)}
          className={[
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition",
            decorateMode
              ? "bg-[#C85A32] text-[#FAF5EA]"
              : "text-[#6B5B4B] hover:bg-[#EFE6D5]",
          ].join(" ")}
        >
          <Sticker className="w-3.5 h-3.5" />
          {decorateMode ? "Done" : "Stickers"}
        </button>
      </div>

      {/* Decoration Drawer right at top so it's immediately visible */}
      {decorateMode && (
        <div className="relative z-30">
          <DecorationDrawer pageKey={pageKey} />
        </div>
      )}

      {/* 12 Months Strip */}
      <div className="relative z-10 grid grid-cols-6 gap-1">
        {MONTH_ABBR_NAMES.map((abbr, idx) => {
          const mNum = idx + 1;
          const active = mNum === activeMonth;
          return (
            <button
              key={abbr}
              type="button"
              onClick={() => setActiveMonth(mNum)}
              className={[
                "rounded-md py-0.5 text-[11px] font-semibold transition text-center",
                active
                  ? "bg-[#2F261E] text-[#FAF5EA]"
                  : "text-[#766859] hover:bg-[#EFE6D5]",
              ].join(" ")}
            >
              {abbr}
            </button>
          );
        })}
      </div>

      {/* Color Key & Painter */}
      <div className="relative z-10">
        <MoodBrushPalette />
      </div>

      {/* Calendar Spread */}
      <div
        {...bindPointerHandlers}
        className={[
          "relative z-10 select-none pt-1",
          !decorateMode && activeBrushMoodId ? "touch-none cursor-crosshair" : "",
        ].join(" ")}
      >
        <div className="grid grid-cols-7 gap-1 mb-1">
          {MON_FIRST_HEADERS.map((d) => (
            <div
              key={d}
              className="text-center text-[10px] font-semibold text-[#8A7865]"
            >
              {d}
            </div>
          ))}
        </div>

        <div className="space-y-1">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="grid grid-cols-7 gap-1">
              {week.map((cell, cIdx) => {
                if (!cell.dateKey || !cell.dayNumber) {
                  return (
                    <div
                      key={`pad-${wIdx}-${cIdx}`}
                      className="aspect-square rounded-[3px] bg-[#EFE7D6]/35"
                    />
                  );
                }
                const entry = entries[cell.dateKey];
                const mood = entry?.moodId ? moodById.get(entry.moodId) : undefined;
                return (
                  <div key={cell.dateKey} className="aspect-square">
                    <ScribbleBlock
                      dateKey={cell.dateKey}
                      entry={entry}
                      mood={mood}
                      moodMap={moodById}
                      liveStroke={
                        liveStroke?.dateKey === cell.dateKey
                          ? liveStroke.stroke
                          : undefined
                      }
                      patternMode={settings.patternAccessibilityMode}
                      isToday={cell.dateKey === todayKey}
                      justScribbledTimestamp={justScribbledDates[cell.dateKey]}
                      size="month"
                      dayNumberLabel={cell.dayNumber}
                      showWeatherLayer
                      showMediaLayer={settings.optionalPages.media}
                      showEnergyDot={
                        settings.optionalPages.energy || settings.optionalPages.focus
                      }
                      onClick={() => {
                        if (!decorateMode && activeBrushMoodId) return;
                        openDaySheet(cell.dateKey);
                      }}
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Simple Month Summary Line */}
      <div className="relative z-10 border-t border-[#E6DAC4] pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5A4C3E]">
        <span>{insights.filledDaysCount} days logged</span>
        {insights.topMood && (
          <span className="inline-flex items-center gap-1 font-semibold">
            <span
              style={{ backgroundColor: insights.topMood.mood.color }}
              className="w-2.5 h-2.5 rounded-xs"
            />
            Mostly {insights.topMood.mood.label}
          </span>
        )}
        {insights.topMediaType && topMediaMeta && (
          <span className="inline-flex items-center gap-1 font-semibold">
            <MediaTypeIcon type={topMediaMeta.id} className="w-3 h-3" />
            {topMediaMeta.label} ({insights.topMediaType.count})
          </span>
        )}
      </div>
    </div>
  );
}
