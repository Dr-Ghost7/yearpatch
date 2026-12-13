"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { StickerArtwork } from "@/components/craft/CraftIcons";
import { addDaysToDateKey, MONTH_ABBR_NAMES, parseDateKey } from "@/lib/dateGrid";
import { STICKER_CATALOG } from "@/lib/stickers";
import { useJournalStore } from "@/store/useJournalStore";

export function HighlightsPage() {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const todayKey = useJournalStore((s) => s.todayKey);
  const openNoteSheet = useJournalStore((s) => s.openNoteSheet);

  const [query, setQuery] = useState("");
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  const yesterdayParsed = parseDateKey(yesterdayKey);
  const yesterdayEntry = entries[yesterdayKey];
  const hasYesterdayNote = Boolean(
    yesterdayEntry?.highlightWord?.trim() ||
      yesterdayEntry?.highlightNote?.trim() ||
      yesterdayEntry?.noteStickerId
  );
  const showYesterdayPrompt =
    !query.trim() &&
    !hasYesterdayNote &&
    yesterdayKey.startsWith(`${settings.activeYear}-`);
  const yesterdayLabel = yesterdayParsed
    ? `${MONTH_ABBR_NAMES[yesterdayParsed.month - 1]} ${yesterdayParsed.day}`
    : yesterdayKey;

  const moodById = useMemo(
    () => new Map(settings.moods.map((m) => [m.id, m])),
    [settings.moods]
  );

  const highlights = useMemo(() => {
    const prefix = `${settings.activeYear}-`;
    const list = Object.values(entries)
      .filter(
        (e) =>
          e.date.startsWith(prefix) &&
          (Boolean(e.highlightWord?.trim()) ||
            Boolean(e.highlightNote?.trim()) ||
            Boolean(e.noteStickerId))
      )
      .sort((a, b) => b.date.localeCompare(a.date));

    if (!query.trim()) return list;
    const q = query.trim().toLowerCase();
    return list.filter(
      (e) =>
        e.highlightWord?.toLowerCase().includes(q) ||
        e.highlightNote?.toLowerCase().includes(q)
    );
  }, [entries, settings.activeYear, query]);

  return (
    <div className="p-3 pb-5 space-y-2.5 min-h-full">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
            Daily Notes
          </h2>
          <p className="text-[11px] text-[#766859] mt-0.5">
            Short notes and memories from your days.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openNoteSheet(todayKey)}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#2F261E] px-4 py-2 text-xs font-bold text-[#FAF5EA] hover:bg-[#43372C]"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </div>

      {/* Note Search (matches Media tab symmetry) */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#8A7865] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your notes..."
          className="w-full rounded-xl border border-[#D8CBB4] bg-[#FFFDF7] pl-9 pr-3 py-2.5 text-[15px] text-[#2F261E] placeholder:text-[#9A8A78] focus:outline-none focus:border-[#2F261E]"
        />
      </div>

      <div className="space-y-2">
        {showYesterdayPrompt && (
          <button
            type="button"
            onClick={() => openNoteSheet(yesterdayKey)}
            className="w-full rounded-xl border border-dashed border-[#CBBBA0] bg-[#FAF5EA]/85 px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:border-[#8D7B68] hover:bg-[#EFE6D5]/60 transition"
          >
            <span className="text-xs font-semibold text-[#5A4C3E]">
              Missed yesterday ({yesterdayLabel})? Tap to write its note
            </span>
            <span className="rounded-full bg-[#EFE5D2] px-2.5 py-0.5 text-[11px] font-bold text-[#2F261E] shrink-0">
              + Yesterday
            </span>
          </button>
        )}

        {highlights.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D4C5AC] bg-[#FFFDF7]/60 p-5 text-center">
            <p className="font-hand text-xl text-[#5A4C3E]">No notes yet</p>
            <p className="text-xs text-[#8A7865] mt-0.5">
              Tap &ldquo;Add&rdquo; to write a note for today or yesterday.
            </p>
          </div>
        ) : (
          highlights.map((entry) => {
            const mood = entry.moodId ? moodById.get(entry.moodId) : undefined;
            const sticker = entry.noteStickerId
              ? STICKER_CATALOG.find((s) => s.id === entry.noteStickerId)
              : undefined;
            return (
              <button
                key={entry.date}
                type="button"
                onClick={() => openNoteSheet(entry.date)}
                className="w-full text-left rounded-xl border border-[#DDD0B8] bg-[#FFFDF7]/95 px-3.5 py-3 shadow-xs hover:border-[#A8967E] transition flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                      <span
                        style={{ backgroundColor: mood?.color ?? "#D8CBB4" }}
                        className="w-3.5 h-3.5 rounded-xs border border-[#2F261E]/20 shrink-0"
                      />
                      <span className="font-hand text-2xl font-bold text-[#2F261E] leading-[1.35] py-0.5 break-words">
                        {entry.highlightWord || "Note"}
                      </span>
                      {mood && (
                        <span className="text-xs text-[#766859] font-semibold">
                          ({mood.label})
                        </span>
                      )}
                    </div>
                    <span className="font-mono-code text-[11px] text-[#8A7865] shrink-0 pt-1">
                      {entry.date}
                    </span>
                  </div>
                  {entry.highlightNote && (
                    <p className="text-sm text-[#4D3F32] mt-1.5 leading-snug pl-3 border-l-2 border-[#E4D9C3]">
                      {entry.highlightNote}
                    </p>
                  )}
                </div>

                {sticker && (
                  <div className="shrink-0">
                    <StickerArtwork
                      stickerId={sticker.id}
                      color={sticker.color}
                      imageSrc={sticker.imageSrc}
                      name={sticker.name}
                    />
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
