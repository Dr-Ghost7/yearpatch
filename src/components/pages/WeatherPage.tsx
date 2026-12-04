"use client";

import React, { useMemo, useState } from "react";
import { WeatherIcon } from "@/components/craft/CraftIcons";
import { buildYearGridMatrix, getLocalTodayKey, MONTH_SHORT_NAMES } from "@/lib/dateGrid";
import { WEATHER_OPTIONS } from "@/lib/defaults";
import { useJournalStore } from "@/store/useJournalStore";
import type { WeatherId } from "@/types/journal";

export function WeatherPage() {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const upsertDayEntry = useJournalStore((s) => s.upsertDayEntry);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);

  const [activeWeatherBrush, setActiveWeatherBrush] = useState<WeatherId | null>("sunny");

  const todayKey = getLocalTodayKey();
  const matrix = useMemo(() => buildYearGridMatrix(settings.activeYear), [settings.activeYear]);

  const counts = useMemo(() => {
    const map = new Map<WeatherId, number>();
    for (const entry of Object.values(entries)) {
      if (entry.date.startsWith(String(settings.activeYear)) && entry.weather) {
        map.set(entry.weather, (map.get(entry.weather) ?? 0) + 1);
      }
    }
    return map;
  }, [entries, settings.activeYear]);

  return (
    <div className="p-2.5 pb-4 space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
          Weather • {settings.activeYear}
        </h2>
        <span className="text-[11px] text-[#766859]">
          {activeWeatherBrush ? "Tap days to stamp" : "Tap a day to edit"}
        </span>
      </div>

      {/* Wrapped Weather Picker */}
      <div className="rounded-xl border border-[#D8CBB4] bg-[#FFFDF7] p-2 flex flex-wrap gap-1">
        <button
          type="button"
          onClick={() => setActiveWeatherBrush(null)}
          className={[
            "rounded-lg border px-2 py-1 text-[11px] font-bold transition",
            activeWeatherBrush === null
              ? "border-[#2F261E] bg-[#2F261E] text-[#FAF5EA]"
              : "border-[#D8CBB4] bg-[#FAF5EA] text-[#5A4C3E]",
          ].join(" ")}
        >
          Tap Day
        </button>
        {WEATHER_OPTIONS.map((w) => {
          const active = activeWeatherBrush === w.id;
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => setActiveWeatherBrush(active ? null : w.id)}
              className={[
                "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition",
                active
                  ? "border-[#2F261E] bg-[#FFF4E0] ring-1 ring-[#2F261E]"
                  : "border-[#E4D9C3] bg-[#FAF5EA] hover:border-[#9E8B76]",
              ].join(" ")}
            >
              <span style={{ color: w.color }}>
                <WeatherIcon weather={w.id} className="w-3 h-3" />
              </span>
              <span>{w.label}</span>
              <span className="text-[10px] text-[#8A7865] font-mono-code">
                {counts.get(w.id) ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Compact 12x31 Weather Pixel Grid */}
      <div className="rounded-xl border border-[#D8CBB4] bg-[#FFFDF8]/90 p-1.5 shadow-inner">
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
                      key={`w-empty-${rowIdx}-${colIdx}`}
                      className="h-[15px] rounded-[3px] bg-[#ECE2CE]/40"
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
                    onClick={() => {
                      if (activeWeatherBrush) {
                        upsertDayEntry(dateKey, { weather: activeWeatherBrush });
                      } else {
                        openDaySheet(dateKey);
                      }
                    }}
                    aria-label={`${dateKey} weather ${meta?.label ?? "unset"}`}
                    style={{
                      backgroundColor: meta ? `${meta.color}24` : undefined,
                    }}
                    className={[
                      "h-[15px] rounded-[3px] border flex items-center justify-center transition active:scale-90",
                      meta
                        ? "border-[#5D4C3B]/35"
                        : "border-[#D4C7AF]/60 bg-[#FFFDF8]/70 hover:border-[#8D7B68]",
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
    </div>
  );
}
