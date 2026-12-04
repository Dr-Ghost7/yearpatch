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
  MONTH_NAMES,
  parseDateKey,
  WEEKDAY_NAMES,
  getWeekdayIndex,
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
  const prettyDate = `${weekday}, ${MONTH_NAMES[parsed.month - 1]} ${parsed.day}, ${parsed.year}`;

  const enabledCustomTrackers = settings.customTrackers.filter((t) => t.enabled);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1F1811]/45 backdrop-blur-[2px]"
      onClick={() => openDaySheet(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] max-h-[88dvh] overflow-y-auto rounded-t-3xl border-t-2 border-x border-[#CBBBA0] bg-[#FAF5EA] paper-surface p-4 pb-7 shadow-2xl"
      >
        {/* Sheet Handle + Header */}
        <div className="w-10 h-1 rounded-full bg-[#CBBBA0] mx-auto mb-3" />
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4D9C3]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openDaySheet(addDaysToDateKey(selectedDate, -1))}
              aria-label="Previous day"
              className="w-7 h-7 rounded-full border border-[#D4C5AC] bg-[#FFFDF7] flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div>
              <h3 className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
                {prettyDate}
              </h3>
              <p className="font-mono-code text-[10px] text-[#766859]">{selectedDate}</p>
            </div>
            <button
              type="button"
              onClick={() => openDaySheet(addDaysToDateKey(selectedDate, 1))}
              aria-label="Next day"
              className="w-7 h-7 rounded-full border border-[#D4C5AC] bg-[#FFFDF7] flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {entry && (
              <button
                type="button"
                onClick={() => clearDayEntry(selectedDate)}
                aria-label="Clear day"
                className="w-8 h-8 rounded-full border border-[#E4D9C3] bg-[#FFFDF7] text-[#9E4F4F] flex items-center justify-center hover:bg-[#FCEAEA]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => openDaySheet(null)}
              aria-label="Close day sheet"
              className="w-8 h-8 rounded-full bg-[#2F261E] text-[#FAF5EA] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4 pt-3.5">
          {/* 1. Mood (Expected Daily) */}
          <section>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#5A4C3E]">
                Mood Color
              </span>
              <span className="text-[10px] text-[#8A7865]">Daily core</span>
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
                      "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition",
                      selected
                        ? "border-[#2F261E] bg-[#FFFDF7] ring-1 ring-[#2F261E]"
                        : "border-[#DDD0B8] bg-[#FFFDF7]/80 hover:border-[#A8967E]",
                    ].join(" ")}
                  >
                    <span
                      style={{ backgroundColor: mood.color }}
                      className="w-4 h-4 rounded-md border border-[#2F261E]/25 shrink-0"
                    />
                    <span className="truncate text-[#2F261E]">{mood.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Weather (Expected Daily) */}
          <section>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#5A4C3E]">
                Weather
              </span>
              <span className="text-[10px] text-[#8A7865]">Daily core</span>
            </div>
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
                      "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold transition",
                      selected
                        ? "border-[#2F261E] bg-[#FFFDF7] ring-1 ring-[#2F261E]"
                        : "border-[#DDD0B8] bg-[#FFFDF7]/80 hover:border-[#A8967E]",
                    ].join(" ")}
                  >
                    <span style={{ color: w.color }}>
                      <WeatherIcon weather={w.id} className="w-4 h-4" />
                    </span>
                    <span>{w.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Optional Energy */}
          {settings.optionalPages.energy && (
            <section>
              <span className="block text-xs font-bold uppercase tracking-wider text-[#5A4C3E] mb-1.5">
                Energy Battery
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
                        "flex-1 flex flex-col items-center gap-1 rounded-xl border py-2 transition",
                        selected
                          ? "border-[#2F261E] bg-[#FFFDF7] ring-1 ring-[#2F261E]"
                          : "border-[#DDD0B8] bg-[#FFFDF7]/80",
                      ].join(" ")}
                    >
                      <BatteryFillIcon level={lvl} className="w-6 h-3 text-[#2F261E]" />
                      <span className="text-[10px] font-bold">{lvl}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* 4. Optional Focus / Study */}
          {settings.optionalPages.focus && (
            <section>
              <span className="block text-xs font-bold uppercase tracking-wider text-[#5A4C3E] mb-1.5">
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
                        "rounded-xl border py-2 text-xs font-bold transition",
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

          {/* 5. Optional Media / Outings */}
          {settings.optionalPages.media && (
            <section className="rounded-xl border border-[#DDD0B8] bg-[#FFFDF7]/90 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5A4C3E]">
                  Media / Outing
                </span>
                {entry?.media && (
                  <button
                    type="button"
                    onClick={() => upsertDayEntry(selectedDate, { media: undefined })}
                    className="text-[11px] font-semibold text-[#9E4F4F]"
                  >
                    Clear media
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
                        "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition",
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
                placeholder="Title (e.g. Spirited Away, Stardew, Coffee walk)..."
                className="w-full rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-2.5 py-2 text-xs text-[#2F261E] focus:outline-none focus:border-[#8D7B68]"
              />

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#766859]">Rating (optional)</span>
                <div className="flex items-center gap-1">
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
                            "w-4 h-4 transition",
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

          {/* 6. Optional Highlight */}
          {settings.optionalPages.highlights && (
            <section className="rounded-xl border border-[#DDD0B8] bg-[#FFFDF7]/90 p-3 space-y-2">
              <span className="block text-xs font-bold uppercase tracking-wider text-[#5A4C3E]">
                Highlight (1 word + 1 line)
              </span>
              <input
                type="text"
                value={entry?.highlightWord ?? ""}
                onChange={(e) =>
                  upsertDayEntry(selectedDate, { highlightWord: e.target.value })
                }
                placeholder="One word or emoji (e.g. Matcha, Cozy)"
                className="w-full rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-2.5 py-1.5 text-sm font-hand font-bold text-[#2F261E] focus:outline-none focus:border-[#8D7B68]"
              />
              <textarea
                rows={2}
                value={entry?.highlightNote ?? ""}
                onChange={(e) =>
                  upsertDayEntry(selectedDate, { highlightNote: e.target.value })
                }
                placeholder="A quiet line you want to remember..."
                className="w-full rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-2.5 py-1.5 text-xs text-[#2F261E] resize-none focus:outline-none focus:border-[#8D7B68]"
              />
            </section>
          )}

          {/* 7. Enabled Custom Trackers (up to 3) */}
          {enabledCustomTrackers.map((tracker) => {
            const currentChoice = entry?.custom?.[tracker.id];
            return (
              <section key={tracker.id}>
                <span className="block text-xs font-bold uppercase tracking-wider text-[#5A4C3E] mb-1.5">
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
                          "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition",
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
        </div>
      </div>
    </div>
  );
}
