"use client";

import React, { useMemo } from "react";
import { ChevronLeft, ChevronRight, Heart, Trash2, X } from "lucide-react";
import {
  BatteryFillIcon,
  MediaTypeIcon,
  WeatherIcon,
} from "@/components/craft/CraftIcons";
import {
  addDaysToDateKey,
  getWeekdayIndex,
  MONTH_ABBR_NAMES,
  parseDateKey,
  WEEKDAY_NAMES,
} from "@/lib/dateGrid";
import { MEDIA_OPTIONS, WEATHER_OPTIONS } from "@/lib/defaults";
import { useJournalStore } from "@/store/useJournalStore";
import type { EnergyLevel, FocusStatus, MediaType } from "@/types/journal";

export function DayEntrySheet() {
  const selectedDate = useJournalStore((s) => s.selectedDate);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const upsertDayEntry = useJournalStore((s) => s.upsertDayEntry);
  const clearDayEntry = useJournalStore((s) => s.clearDayEntry);

  const parsed = useMemo(
    () => (selectedDate ? parseDateKey(selectedDate) : null),
    [selectedDate]
  );

  if (!selectedDate || !parsed) return null;

  const entry = entries[selectedDate];
  const weekday = WEEKDAY_NAMES[getWeekdayIndex(selectedDate)];
  const prettyDate = `${weekday}, ${MONTH_ABBR_NAMES[parsed.month - 1]} ${parsed.day}, ${parsed.year}`;

  const enabledCustomTrackers = settings.customTrackers.filter((t) => t.enabled);

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#1F1811]/45 backdrop-blur-[2px]"
      onClick={() => openDaySheet(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[86%] flex flex-col rounded-t-3xl border-t border-[#CBBBA0] bg-[#FAF5EA] paper-surface shadow-2xl overflow-hidden"
      >
        <div className="shrink-0 px-3.5 pt-2.5 pb-2.5 border-b border-[#E4D9C3]">
          <div className="w-9 h-1 rounded-full bg-[#CBBBA0] mx-auto mb-2" />
          <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => openDaySheet(addDaysToDateKey(selectedDate, -1))}
              aria-label="Previous day"
              className="w-7 h-7 shrink-0 rounded-full border border-[#D4C5AC] bg-[#FFFDF7] flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h3 className="font-hand text-2xl font-bold text-[#2F261E] leading-none whitespace-nowrap">
                {prettyDate}
              </h3>
              <p className="font-mono-code text-[10px] text-[#766859]">{selectedDate}</p>
            </div>
            <button
              type="button"
              onClick={() => openDaySheet(addDaysToDateKey(selectedDate, 1))}
              aria-label="Next day"
              className="w-7 h-7 shrink-0 rounded-full border border-[#D4C5AC] bg-[#FFFDF7] flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {entry && (
              <button
                type="button"
                onClick={() => clearDayEntry(selectedDate)}
                aria-label="Clear day"
                className="w-7 h-7 rounded-full border border-[#E4D9C3] bg-[#FFFDF7] text-[#9E4F4F] flex items-center justify-center hover:bg-[#FCEAEA]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => openDaySheet(null)}
              aria-label="Close day sheet"
              className="w-7 h-7 rounded-full bg-[#2F261E] text-[#FAF5EA] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-3.5 pt-2.5 pb-6 space-y-3">
          {/* Mood */}
          <section>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A4C3E]">
                Mood
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {settings.moods.map((mood) => {
                const selected = entry?.moodId === mood.id;
                return (
                  <button
                    key={mood.id}
                    type="button"
                    onClick={() =>
                      upsertDayEntry(selectedDate, {
                        moodId: selected ? undefined : mood.id,
                      })
                    }
                    className={[
                      "flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left text-xs font-bold transition",
                      selected
                        ? "border-[#2F261E] bg-[#FFFDF7] ring-1 ring-[#2F261E]"
                        : "border-[#DDD0B8] bg-[#FFFDF7]/80 hover:border-[#A8967E]",
                    ].join(" ")}
                  >
                    <span
                      style={{ backgroundColor: mood.color }}
                      className="w-3.5 h-3.5 rounded-sm border border-[#2F261E]/25 shrink-0"
                    />
                    <span className="truncate text-[#2F261E]">{mood.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Weather */}
          <section>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#5A4C3E] mb-1">
              Weather
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {WEATHER_OPTIONS.map((w) => {
                const selected = entry?.weather === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() =>
                      upsertDayEntry(selectedDate, {
                        weather: selected ? undefined : w.id,
                      })
                    }
                    className={[
                      "flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition",
                      selected
                        ? "border-[#2F261E] bg-[#FFFDF7] ring-1 ring-[#2F261E]"
                        : "border-[#DDD0B8] bg-[#FFFDF7]/80 hover:border-[#A8967E]",
                    ].join(" ")}
                  >
                    <span style={{ color: w.color }}>
                      <WeatherIcon weather={w.id} className="w-3.5 h-3.5" />
                    </span>
                    <span>{w.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Energy + Focus */}
          {(settings.optionalPages.energy || settings.optionalPages.focus) && (
            <div className="grid grid-cols-1 gap-2.5">
              {settings.optionalPages.energy && (
                <section>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#5A4C3E] mb-1">
                    Energy
                  </span>
                  <div className="flex items-center gap-1.5">
                    {([1, 2, 3, 4, 5] as EnergyLevel[]).map((lvl) => {
                      const selected = entry?.energy === lvl;
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() =>
                            upsertDayEntry(selectedDate, {
                              energy: selected ? undefined : lvl,
                            })
                          }
                          className={[
                            "flex-1 flex items-center justify-center gap-1 rounded-xl border py-1.5 transition",
                            selected
                              ? "border-[#2F261E] bg-[#FFFDF7] ring-1 ring-[#2F261E]"
                              : "border-[#DDD0B8] bg-[#FFFDF7]/80",
                          ].join(" ")}
                        >
                          <BatteryFillIcon level={lvl} className="w-5 h-2.5 text-[#2F261E]" />
                          <span className="text-[10px] font-bold">{lvl}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {settings.optionalPages.focus && (
                <section>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#5A4C3E] mb-1">
                    Focus / Study
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "done", label: "Done" },
                        { id: "partly", label: "Partly" },
                        { id: "rest", label: "Not today" },
                      ] as { id: FocusStatus; label: string }[]
                    ).map((opt) => {
                      const selected = entry?.focus === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            upsertDayEntry(selectedDate, {
                              focus: selected ? undefined : opt.id,
                            })
                          }
                          className={[
                            "rounded-xl border py-1.5 text-xs font-bold transition",
                            selected
                              ? "border-[#2F261E] bg-[#2F261E] text-[#FAF5EA]"
                              : "border-[#DDD0B8] bg-[#FFFDF7]/80 text-[#5A4C3E]",
                          ].join(" ")}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Media / Outings */}
          {settings.optionalPages.media && (
            <section className="rounded-xl border border-[#DDD0B8] bg-[#FFFDF7]/90 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A4C3E]">
                  Media / Outing
                </span>
                {entry?.media && (
                  <button
                    type="button"
                    onClick={() => upsertDayEntry(selectedDate, { media: undefined })}
                    className="text-[11px] font-semibold text-[#9E4F4F]"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1">
                {MEDIA_OPTIONS.map((opt) => {
                  const selected = entry?.media?.type === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        upsertDayEntry(selectedDate, {
                          media: {
                            type: opt.id as MediaType,
                            title: entry?.media?.title ?? "",
                            rating: entry?.media?.rating,
                          },
                        })
                      }
                      className={[
                        "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition",
                        selected
                          ? "border-[#2F261E] bg-[#FFF4E0] ring-1 ring-[#2F261E]"
                          : "border-[#E4D9C3] bg-[#FAF5EA] text-[#5A4C3E]",
                      ].join(" ")}
                    >
                      <span style={{ color: opt.accent }}>
                        <MediaTypeIcon type={opt.id} className="w-3 h-3" />
                      </span>
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={entry?.media?.title ?? ""}
                  onChange={(e) =>
                    upsertDayEntry(selectedDate, {
                      media: {
                        type: entry?.media?.type ?? "book",
                        title: e.target.value,
                        rating: entry?.media?.rating,
                      },
                    })
                  }
                  placeholder="Title (e.g. Spirited Away, Stardew)..."
                  className="flex-1 min-w-0 rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-2.5 py-1.5 text-xs text-[#2F261E] focus:outline-none focus:border-[#8D7B68]"
                />

                <div className="flex items-center gap-0.5 shrink-0">
                  {([1, 2, 3, 4, 5] as const).map((star) => {
                    const active = (entry?.media?.rating ?? 0) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() =>
                          upsertDayEntry(selectedDate, {
                            media: {
                              type: entry?.media?.type ?? "book",
                              title: entry?.media?.title ?? "",
                              rating: entry?.media?.rating === star ? undefined : star,
                            },
                          })
                        }
                        aria-label={`Rate ${star} hearts`}
                        className="p-0.5"
                      >
                        <Heart
                          className={[
                            "w-3.5 h-3.5 transition",
                            active
                              ? "fill-[#E07A8B] text-[#E07A8B]"
                              : "text-[#D4C5AC]",
                          ].join(" ")}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* Highlight Note */}
          {settings.optionalPages.highlights && (
            <section className="rounded-xl border border-[#DDD0B8] bg-[#FFFDF7]/90 p-2.5 space-y-1.5">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#5A4C3E]">
                Quick Note
              </span>
              <input
                type="text"
                value={entry?.highlightWord ?? ""}
                onChange={(e) =>
                  upsertDayEntry(selectedDate, { highlightWord: e.target.value })
                }
                placeholder="One word (e.g. Coffee, Cozy)"
                className="w-full rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-2.5 py-1 text-sm font-hand font-bold text-[#2F261E] focus:outline-none focus:border-[#8D7B68]"
              />
              <input
                type="text"
                value={entry?.highlightNote ?? ""}
                onChange={(e) =>
                  upsertDayEntry(selectedDate, { highlightNote: e.target.value })
                }
                placeholder="One short line about today..."
                className="w-full rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-2.5 py-1.5 text-xs text-[#2F261E] focus:outline-none focus:border-[#8D7B68]"
              />
            </section>
          )}

          {/* Custom Trackers */}
          {enabledCustomTrackers.map((tracker) => {
            const currentChoice = entry?.custom?.[tracker.id];
            return (
              <section key={tracker.id}>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#5A4C3E] mb-1">
                  {tracker.name}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {tracker.options.map((opt) => {
                    const selected = currentChoice === opt.id;
                    const nextCustom = { ...(entry?.custom ?? {}) };
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (selected) {
                            delete nextCustom[tracker.id];
                          } else {
                            nextCustom[tracker.id] = opt.id;
                          }
                          upsertDayEntry(selectedDate, { custom: nextCustom });
                        }}
                        className={[
                          "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition",
                          selected
                            ? "border-[#2F261E] bg-[#FFFDF7] ring-1 ring-[#2F261E]"
                            : "border-[#DDD0B8] bg-[#FFFDF7]/80",
                        ].join(" ")}
                      >
                        <span
                          style={{ backgroundColor: opt.color }}
                          className="w-3 h-3 rounded-full"
                        />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}

          <div className="pt-1 pb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#8A7865]">Saved automatically</span>
            <button
              type="button"
              onClick={() => openDaySheet(null)}
              className="rounded-xl bg-[#2F261E] px-5 py-2 text-xs font-bold text-[#FAF5EA] hover:bg-[#43372C] transition"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
