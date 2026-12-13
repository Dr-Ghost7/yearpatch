"use client";

import React, { useMemo } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { DayLockStatus } from "@/components/craft/DayLockStatus";
import { MediaEditorFields } from "@/components/craft/MediaEditorFields";
import {
  addDaysToDateKey,
  getWeekdayIndex,
  isEditableDateKey,
  MONTH_ABBR_NAMES,
  parseDateKey,
  WEEKDAY_NAMES,
} from "@/lib/dateGrid";
import { useJournalStore } from "@/store/useJournalStore";

export function MediaEntrySheet() {
  const selectedMediaDate = useJournalStore((s) => s.selectedMediaDate);
  const todayKey = useJournalStore((s) => s.todayKey);
  const openMediaSheet = useJournalStore((s) => s.openMediaSheet);
  const entries = useJournalStore((s) => s.entries);
  const upsertDayEntry = useJournalStore((s) => s.upsertDayEntry);

  const parsed = useMemo(
    () => (selectedMediaDate ? parseDateKey(selectedMediaDate) : null),
    [selectedMediaDate]
  );

  if (!selectedMediaDate || !parsed) return null;

  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  const isToday = selectedMediaDate === todayKey;
  const isYesterday = selectedMediaDate === yesterdayKey;
  const canEdit = isEditableDateKey(selectedMediaDate, todayKey);
  const entry = entries[selectedMediaDate];
  const weekday = WEEKDAY_NAMES[getWeekdayIndex(selectedMediaDate)];
  const prettyDate = `${weekday}, ${MONTH_ABBR_NAMES[parsed.month - 1]} ${parsed.day}, ${parsed.year}`;

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#1F1811]/45 backdrop-blur-[2px]"
      onClick={() => openMediaSheet(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[80%] flex flex-col rounded-t-3xl border-t border-[#CBBBA0] bg-[#FAF5EA] paper-surface shadow-2xl overflow-hidden"
      >
        <div className="shrink-0 px-3.5 pt-2.5 pb-2.5 border-b border-[#E4D9C3]">
          <div className="w-9 h-1 rounded-full bg-[#CBBBA0] mx-auto mb-2" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => openMediaSheet(addDaysToDateKey(selectedMediaDate, -1))}
                aria-label="Previous day"
                className="w-9 h-9 shrink-0 rounded-full border border-[#D4C5AC] bg-[#FFFDF7] flex items-center justify-center"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h3 className="font-hand text-2xl font-bold text-[#2F261E] leading-none whitespace-nowrap">
                  {prettyDate}
                </h3>
                <p className="font-mono-code text-[11px] text-[#766859]">
                  {selectedMediaDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openMediaSheet(addDaysToDateKey(selectedMediaDate, 1))}
                aria-label="Next day"
                className="w-9 h-9 shrink-0 rounded-full border border-[#D4C5AC] bg-[#FFFDF7] flex items-center justify-center"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => openMediaSheet(null)}
                aria-label="Close media sheet"
                className="w-9 h-9 rounded-full bg-[#2F261E] text-[#FAF5EA] flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg bg-[#EFE5D2] p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => openMediaSheet(yesterdayKey)}
                className={[
                  "rounded-md px-2.5 py-1 text-[11px] font-bold transition",
                  isYesterday
                    ? "bg-[#2F261E] text-[#FAF5EA]"
                    : "text-[#6B5B4B] hover:text-[#2F261E]",
                ].join(" ")}
              >
                Yesterday
              </button>
              <button
                type="button"
                onClick={() => openMediaSheet(todayKey)}
                className={[
                  "rounded-md px-2.5 py-1 text-[11px] font-bold transition",
                  isToday
                    ? "bg-[#2F261E] text-[#FAF5EA]"
                    : "text-[#6B5B4B] hover:text-[#2F261E]",
                ].join(" ")}
              >
                Today
              </button>
            </div>

            <DayLockStatus dateKey={selectedMediaDate} />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-3.5 pt-3 pb-6 space-y-3">
          <div className="rounded-xl border border-[#DDD0B8] bg-[#FFFDF7]/90 p-3">
            <MediaEditorFields
              media={entry?.media}
              disabled={!canEdit}
              onChange={(nextMedia) =>
                upsertDayEntry(selectedMediaDate, { media: nextMedia })
              }
            />
          </div>

          <div className="pt-1 flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#8A7865]">Saved automatically</span>
            <button
              type="button"
              onClick={() => openMediaSheet(null)}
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
