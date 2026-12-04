"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Sparkles, Sticker } from "lucide-react";
import { MediaTypeIcon } from "@/components/craft/CraftIcons";
import { DecorationDrawer, DecorationLayer } from "@/components/craft/DecorationLayer";
import { ScribbleBlock } from "@/components/craft/ScribbleBlock";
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

export function MonthSpreadPage() {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const activeMonth = useJournalStore((s) => s.activeMonth);
  const setActiveMonth = useJournalStore((s) => s.setActiveMonth);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);
  const justScribbledDates = useJournalStore((s) => s.justScribbledDates);

  const [decorateMode, setDecorateMode] = useState(false);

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
    <div className="relative p-3.5 pb-6 space-y-3.5">
      <DecorationLayer pageKey={pageKey} decorateMode={decorateMode} />

      {/* Header + Month Stepper */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveMonth(activeMonth === 1 ? 12 : activeMonth - 1)}
            aria-label="Previous month"
            className="w-7 h-7 rounded-full border border-[#D4C5AC] bg-[#FFFDF7] flex items-center justify-center hover:border-[#8D7B68]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h2 className="font-hand text-3xl font-bold text-[#2F261E] leading-none min-w-[130px] text-center">
            {MONTH_NAMES[activeMonth - 1]} {settings.activeYear}
          </h2>
          <button
            type="button"
            onClick={() => setActiveMonth(activeMonth === 12 ? 1 : activeMonth + 1)}
            aria-label="Next month"
            className="w-7 h-7 rounded-full border border-[#D4C5AC] bg-[#FFFDF7] flex items-center justify-center hover:border-[#8D7B68]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setDecorateMode((v) => !v)}
          className={[
            "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition",
            decorateMode
              ? "border-[#C85A32] bg-[#C85A32] text-[#FAF5EA]"
              : "border-[#D4C5AC] bg-[#FFFDF7] text-[#5A4C3E]",
          ].join(" ")}
        >
          <Sticker className="w-3.5 h-3.5" />
          {decorateMode ? "Done" : "Decorate"}
        </button>
      </div>

      {/* Month Strip Pills */}
      <div className="relative z-10 flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
        {MONTH_ABBR_NAMES.map((abbr, idx) => {
          const mNum = idx + 1;
          const active = mNum === activeMonth;
          return (
            <button
              key={abbr}
              type="button"
              onClick={() => setActiveMonth(mNum)}
              className={[
                "shrink-0 rounded-md px-2 py-1 text-[11px] font-bold transition",
                active
                  ? "bg-[#2F261E] text-[#FAF5EA]"
                  : "bg-[#EFE6D5] text-[#6B5B4B] hover:bg-[#E5D8C2]",
              ].join(" ")}
            >
              {abbr}
            </button>
          );
        })}
      </div>

      {/* Calendar Spread */}
      <div className="relative z-10 rounded-xl border border-[#D8CBB4] bg-[#FFFDF8]/90 p-2.5 shadow-xs">
        <div className="grid grid-cols-7 gap-1.5 mb-1.5">
          {MON_FIRST_HEADERS.map((d) => (
            <div
              key={d}
              className="text-center text-[10px] font-bold uppercase tracking-wider text-[#766859]"
            >
              {d}
            </div>
          ))}
        </div>

        <div className="space-y-1.5">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="grid grid-cols-7 gap-1.5">
              {week.map((cell, cIdx) => {
                if (!cell.dateKey || !cell.dayNumber) {
                  return (
                    <div
                      key={`pad-${wIdx}-${cIdx}`}
                      className="aspect-square rounded-[4px] bg-[#EFE7D6]/40"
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
                      onClick={() => openDaySheet(cell.dateKey)}
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Monthly Summary & Gentle Insights */}
      <div className="relative z-10 rounded-xl border border-[#D8CBB4] bg-[#FFFDF7]/95 p-3.5 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
            {MONTH_NAMES[activeMonth - 1]} Notes
          </h3>
          <span className="text-[11px] font-semibold text-[#766859]">
            {insights.filledDaysCount} days colored
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-[#EAE0CC] bg-[#FAF5EA] p-2.5">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-[#766859]">
              Top Mood
            </p>
            {insights.topMood ? (
              <div className="flex items-center gap-2 mt-1">
                <span
                  style={{ backgroundColor: insights.topMood.mood.color }}
                  className="w-4 h-4 rounded border border-[#2F261E]/25 shrink-0"
                />
                <span className="text-xs font-bold text-[#2F261E] truncate">
                  {insights.topMood.mood.label} ({insights.topMood.count}d)
                </span>
              </div>
            ) : (
              <p className="text-xs text-[#8A7865] mt-1">No moods yet</p>
            )}
          </div>

          <div className="rounded-lg border border-[#EAE0CC] bg-[#FAF5EA] p-2.5">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-[#766859]">
              Top Media / Outing
            </p>
            {insights.topMediaType && topMediaMeta ? (
              <div className="flex items-center gap-1.5 mt-1">
                <MediaTypeIcon type={topMediaMeta.id} className="w-4 h-4 text-[#2F261E]" />
                <span className="text-xs font-bold text-[#2F261E] truncate">
                  {topMediaMeta.label} ({insights.topMediaType.count})
                </span>
              </div>
            ) : (
              <p className="text-xs text-[#8A7865] mt-1">No logs yet</p>
            )}
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-lg bg-[#F4ECDC] px-3 py-2 text-xs text-[#4D3F32]">
          <Sparkles className="w-3.5 h-3.5 text-[#C85A32] shrink-0 mt-0.5" />
          <span>
            {insights.weekdayMoodInsight
              ? `${insights.weekdayMoodInsight}. `
              : "Every block tells a small story — no pressure for missed days. "}
            {insights.longestStreak > 0 &&
              `Longest gentle streak this month: ${insights.longestStreak} days.`}
          </span>
        </div>
      </div>

      {decorateMode && (
        <div className="relative z-10">
          <DecorationDrawer pageKey={pageKey} />
        </div>
      )}
    </div>
  );
}
