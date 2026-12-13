"use client";

import React, { useMemo } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { StickerArtwork } from "@/components/craft/CraftIcons";
import { DayLockStatus } from "@/components/craft/DayLockStatus";
import { HorizontalShelf } from "@/components/craft/HorizontalShelf";
import {
  addDaysToDateKey,
  getWeekdayIndex,
  isEditableDateKey,
  MONTH_ABBR_NAMES,
  parseDateKey,
  sanitizeOneWord,
  WEEKDAY_NAMES,
} from "@/lib/dateGrid";
import { STICKER_CATALOG } from "@/lib/stickers";
import { useJournalStore } from "@/store/useJournalStore";

export function NoteEntrySheet() {
  const selectedNoteDate = useJournalStore((s) => s.selectedNoteDate);
  const todayKey = useJournalStore((s) => s.todayKey);
  const openNoteSheet = useJournalStore((s) => s.openNoteSheet);
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const upsertDayEntry = useJournalStore((s) => s.upsertDayEntry);

  const parsed = useMemo(
    () => (selectedNoteDate ? parseDateKey(selectedNoteDate) : null),
    [selectedNoteDate]
  );

  const unlockedStickers = useMemo(() => {
    const ctx = {
      year: settings.activeYear,
      entries,
      moods: settings.moods,
      settings,
    };
    return STICKER_CATALOG.filter((s) => s.isUnlocked(ctx));
  }, [settings, entries]);

  if (!selectedNoteDate || !parsed) return null;

  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  const isToday = selectedNoteDate === todayKey;
  const isYesterday = selectedNoteDate === yesterdayKey;
  const canEdit = isEditableDateKey(selectedNoteDate, todayKey);
  const entry = entries[selectedNoteDate];
  const weekday = WEEKDAY_NAMES[getWeekdayIndex(selectedNoteDate)];
  const prettyDate = `${weekday}, ${MONTH_ABBR_NAMES[parsed.month - 1]} ${parsed.day}, ${parsed.year}`;

  const hasNote = Boolean(
    entry?.highlightWord || entry?.highlightNote || entry?.noteStickerId
  );

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#1F1811]/45 backdrop-blur-[2px]"
      onClick={() => openNoteSheet(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[84%] flex flex-col rounded-t-3xl border-t border-[#CBBBA0] bg-[#FAF5EA] paper-surface shadow-2xl overflow-hidden"
      >
        <div className="shrink-0 px-3.5 pt-2.5 pb-2.5 border-b border-[#E4D9C3]">
          <div className="w-9 h-1 rounded-full bg-[#CBBBA0] mx-auto mb-2" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => openNoteSheet(addDaysToDateKey(selectedNoteDate, -1))}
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
                  {selectedNoteDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openNoteSheet(addDaysToDateKey(selectedNoteDate, 1))}
                aria-label="Next day"
                className="w-9 h-9 shrink-0 rounded-full border border-[#D4C5AC] bg-[#FFFDF7] flex items-center justify-center"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => openNoteSheet(null)}
                aria-label="Close note sheet"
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
                onClick={() => openNoteSheet(yesterdayKey)}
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
                onClick={() => openNoteSheet(todayKey)}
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

            <DayLockStatus dateKey={selectedNoteDate} />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-3.5 pt-3 pb-6 space-y-3">
          <div className="rounded-xl border border-[#DDD0B8] bg-[#FFFDF7]/95 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A4C3E]">
                Daily Note
              </span>
              {hasNote && canEdit && (
                <button
                  type="button"
                  onClick={() =>
                    upsertDayEntry(selectedNoteDate, {
                      highlightWord: undefined,
                      highlightNote: undefined,
                      noteStickerId: undefined,
                    })
                  }
                  className="text-[11px] font-semibold text-[#9E4F4F]"
                >
                  Clear
                </button>
              )}
            </div>

            <input
              type="text"
              readOnly={!canEdit}
              disabled={!canEdit}
              value={entry?.highlightWord ?? ""}
              onKeyDown={(e) => {
                if (e.key === " ") e.preventDefault();
              }}
              onChange={(e) =>
                upsertDayEntry(selectedNoteDate, {
                  highlightWord: sanitizeOneWord(e.target.value),
                })
              }
              placeholder={canEdit ? "One word (e.g. Coffee, Cozy)" : "No word logged"}
              className="w-full rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-3 py-2 text-2xl leading-[1.35] font-hand font-bold text-[#2F261E] focus:outline-none focus:border-[#8D7B68] disabled:opacity-75"
            />

            <textarea
              rows={4}
              readOnly={!canEdit}
              disabled={!canEdit}
              value={entry?.highlightNote ?? ""}
              onChange={(e) =>
                upsertDayEntry(selectedNoteDate, { highlightNote: e.target.value })
              }
              placeholder={
                canEdit
                  ? isToday
                    ? "Write whatever happened today..."
                    : "Write whatever happened yesterday..."
                  : "No note logged"
              }
              className="w-full rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-3 py-2.5 text-[15px] text-[#2F261E] leading-relaxed resize-none focus:outline-none focus:border-[#8D7B68] disabled:opacity-75"
            />

            {/* Choose a sticker to display beside this note */}
            <div className="pt-1 space-y-1.5">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#766859]">
                Note Sticker
              </span>
              <HorizontalShelf>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() =>
                    upsertDayEntry(selectedNoteDate, { noteStickerId: undefined })
                  }
                  className={[
                    "shrink-0 h-12 px-2.5 rounded-xl border text-[11px] font-semibold transition disabled:opacity-70",
                    !entry?.noteStickerId
                      ? "border-[#2F261E] bg-[#FFF4E0] text-[#2F261E]"
                      : "border-[#E4D9C3] bg-[#FAF5EA] text-[#766859]",
                  ].join(" ")}
                >
                  None
                </button>
                {unlockedStickers.map((st) => {
                  const selected = entry?.noteStickerId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      disabled={!canEdit}
                      onClick={() =>
                        upsertDayEntry(selectedNoteDate, {
                          noteStickerId: selected ? undefined : st.id,
                        })
                      }
                      aria-label={`Attach ${st.name} sticker`}
                      className={[
                        "shrink-0 rounded-xl border p-1 transition disabled:opacity-70",
                        selected
                          ? "border-[#2F261E] bg-[#FFF4E0] ring-1 ring-[#2F261E]"
                          : "border-[#E4D9C3] bg-[#FAF5EA] hover:border-[#A8967E]",
                      ].join(" ")}
                    >
                      <StickerArtwork
                        stickerId={st.id}
                        color={st.color}
                        imageSrc={st.imageSrc}
                        name={st.name}
                      />
                    </button>
                  );
                })}
              </HorizontalShelf>
            </div>
          </div>

          <div className="pt-1 flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#8A7865]">Saved automatically</span>
            <button
              type="button"
              onClick={() => openNoteSheet(null)}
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
