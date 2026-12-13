"use client";

import React, { useMemo, useState } from "react";
import { WeatherIcon } from "@/components/craft/CraftIcons";
import {
  buildMonthCalendarWeeks,
  buildYearGridMatrix,
  isEditableDateKey,
  MONTH_NAMES,
  MONTH_SHORT_NAMES,
} from "@/lib/dateGrid";
import { WEATHER_OPTIONS } from "@/lib/defaults";
import { useJournalStore } from "@/store/useJournalStore";
import type { WeatherId } from "@/types/journal";

export function WeatherPage() {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const todayKey = useJournalStore((s) => s.todayKey);
  const activeMonth = useJournalStore((s) => s.activeMonth);
  const setActiveMonth = useJournalStore((s) => s.setActiveMonth);
  const upsertDayEntry = useJournalStore((s) => s.upsertDayEntry);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);

  const [viewMode, setViewMode] = useState<"year" | "month">("month");
  const [activeWeatherBrush, setActiveWeatherBrush] = useState<WeatherId | null>("sunny");

  const matrix = useMemo(() => buildYearGridMatrix(settings.activeYear), [settings.activeYear]);
  const weeks = useMemo(
    () => buildMonthCalendarWeeks(settings.activeYear, activeMonth, true),
    [settings.activeYear, activeMonth]
  );

  const counts = useMemo(() => {
    const map = new Map<WeatherId, number>();
    for (const entry of Object.values(entries)) {
      if (entry.date.startsWith(String(settings.activeYear)) && entry.weather) {
        map.set(entry.weather, (map.get(entry.weather) ?? 0) + 1);
      }
    }
    return map;
  }, [entries, settings.activeYear]);

  const handleDayClick = (dateKey: string) => {
    if (activeWeatherBrush && isEditableDateKey(dateKey, todayKey)) {
      upsertDayEntry(dateKey, { weather: activeWeatherBrush });
    } else {
      openDaySheet(dateKey);
    }
  };

  return (
    <div className="px-3 py-2 space-y-2 pb-4">
      {/* Year / Month Toggle */}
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
          {viewMode === "year" ? `${settings.activeYear} Weather` : "Monthly Weather"}
        </span>
      </div>

      {/* Weather Picker */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setActiveWeatherBrush(null)}
          className={[
            "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition",
            activeWeatherBrush === null
              ? "bg-[#2F261E] text-[#FAF5EA]"
              : "text-[#6B5B4B] hover:bg-[#EFE6D5]",
          ].join(" ")}
        >
          Edit
        </button>
        {WEATHER_OPTIONS.map((w) => {
          const active = activeWeatherBrush === w.id;
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => setActiveWeatherBrush(active ? null : w.id)}
              className={[
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition",
                active
                  ? "bg-[#EFE5D2] font-bold text-[#2F261E] ring-1 ring-[#2F261E]/70"
                  : "font-medium text-[#5A4C3E] hover:bg-[#F3EBD9]",
              ].join(" ")}
            >
              <span style={{ color: w.color }}>
                <WeatherIcon weather={w.id} className="w-3.5 h-3.5" />
              </span>
              <span>{w.label}</span>
              <span className="text-[11px] text-[#8A7865] font-mono-code">
                {counts.get(w.id) ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {viewMode === "month" ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              onClick={() => setActiveMonth(activeMonth === 1 ? 12 : activeMonth - 1)}
              className="w-9 h-9 rounded-full flex items-center justify-center text-base font-bold hover:bg-[#EFE6D5]"
            >
              ‹
            </button>
            <span className="font-hand text-3xl font-bold text-[#2F261E]">
              {MONTH_NAMES[activeMonth - 1]} {settings.activeYear}
            </span>
            <button
              type="button"
              onClick={() => setActiveMonth(activeMonth === 12 ? 1 : activeMonth + 1)}
              className="w-9 h-9 rounded-full flex items-center justify-center text-base font-bold hover:bg-[#EFE6D5]"
            >
              ›
            </button>
          </div>

          <div className="space-y-1">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-cols-7 gap-1">
                {week.map((cell, cIdx) => {
                  if (!cell.dateKey || !cell.dayNumber) {
                    return (
                      <div
                        key={`wm-pad-${wIdx}-${cIdx}`}
                        className="aspect-square rounded-[3px] bg-[#EFE7D6]/35"
                      />
                    );
                  }
                  const entry = entries[cell.dateKey];
                  const meta = entry?.weather
                    ? WEATHER_OPTIONS.find((w) => w.id === entry.weather)
                    : undefined;
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() => handleDayClick(cell.dateKey!)}
                      aria-label={`${cell.dateKey} weather ${meta?.label ?? "unset"}`}
                      style={{
                        backgroundColor: meta ? `${meta.color}24` : undefined,
                      }}
                      className={[
                        "aspect-square rounded-[4px] border flex flex-col items-center justify-center gap-0.5 transition active:scale-95",
                        meta
                          ? "border-[#5D4C3B]/40"
                          : "border-[#DDD0B8] bg-[#FFFDF8] hover:border-[#9E8B76]",
                        cell.dateKey === todayKey ? "ring-1 ring-[#C85A32]" : "",
                      ].join(" ")}
                    >
                      <span className="text-xs font-bold text-[#5A4C3E] leading-none">
                        {cell.dayNumber}
                      </span>
                      {meta && (
                        <span style={{ color: meta.color }}>
                          <WeatherIcon weather={meta.id} className="w-4 h-4" strokeWidth={2.2} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div>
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
                        key={`w-empty-${rowIdx}-${colIdx}`}
                        className="h-[clamp(11px,1.58dvh,14px)] rounded-[2px] bg-[#EAE0CC]/35"
                      />
                    );
                  }
                  const entry = entries[dateKey];
                  const meta = entry?.weather
                    ? WEATHER_OPTIONS.find((w) => w.id === entry.weather)
                    : undefined;

                  return (
                    <button
                      key={dateKey}
                      type="button"
                      onClick={() => handleDayClick(dateKey)}
                      aria-label={`${dateKey} weather ${meta?.label ?? "unset"}`}
                      style={{
                        backgroundColor: meta ? `${meta.color}24` : undefined,
                      }}
                      className={[
                        "h-[clamp(11px,1.58dvh,14px)] rounded-[2px] border flex items-center justify-center transition active:scale-90",
                        meta
                          ? "border-[#5D4C3B]/35"
                          : "border-[#D4C7AF]/65 bg-[#FFFDF8]/80 hover:border-[#8D7B68]",
                        dateKey === todayKey ? "ring-1 ring-[#C85A32]" : "",
                      ].join(" ")}
                    >
                      {meta && (
                        <span style={{ color: meta.color }}>
                          <WeatherIcon weather={meta.id} className="w-2.5 h-2.5" strokeWidth={2.2} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
