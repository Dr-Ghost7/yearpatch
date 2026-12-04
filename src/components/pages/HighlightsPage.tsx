"use client";

import React, { useMemo, useState } from "react";
import { Plus, Sticker } from "lucide-react";
import { DecorationDrawer, DecorationLayer } from "@/components/craft/DecorationLayer";
import { getLocalTodayKey } from "@/lib/dateGrid";
import { useJournalStore } from "@/store/useJournalStore";

export function HighlightsPage() {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);

  const [decorateMode, setDecorateMode] = useState(false);

  const todayKey = getLocalTodayKey();
  const moodById = useMemo(
    () => new Map(settings.moods.map((m) => [m.id, m])),
    [settings.moods]
  );

  const highlights = useMemo(() => {
    const prefix = `${settings.activeYear}-`;
    return Object.values(entries)
      .filter(
        (e) =>
          e.date.startsWith(prefix) &&
          (Boolean(e.highlightWord?.trim()) || Boolean(e.highlightNote?.trim()))
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, settings.activeYear]);

  return (
    <div className="relative p-3.5 pb-6 space-y-3 min-h-[520px]">
      <DecorationLayer pageKey="highlights" decorateMode={decorateMode} />

      <div className="relative z-10 flex items-start justify-between gap-2">
        <div>
          <h2 className="font-hand text-3xl font-bold text-[#2F261E] leading-none">
            One-Line Highlights
          </h2>
          <p className="text-[11px] text-[#766859] mt-0.5">
            One word or emoji, plus a quiet line from the day.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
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
          <button
            type="button"
            onClick={() => openDaySheet(todayKey)}
            className="inline-flex items-center gap-1 rounded-full bg-[#2F261E] px-2.5 py-1 text-[11px] font-bold text-[#FAF5EA]"
          >
            <Plus className="w-3.5 h-3.5" />
            Today
          </button>
        </div>
      </div>

      <div className="relative z-10 space-y-2.5">
        {highlights.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D4C5AC] bg-[#FFFDF7]/60 p-6 text-center">
            <p className="font-hand text-2xl text-[#5A4C3E]">Empty commonplace page</p>
            <p className="text-xs text-[#8A7865] mt-1">
              Tap &ldquo;Today&rdquo; or any pixel block to save one word and a short line.
            </p>
          </div>
        ) : (
          highlights.map((entry) => {
            const mood = entry.moodId ? moodById.get(entry.moodId) : undefined;
            return (
              <button
                key={entry.date}
                type="button"
                onClick={() => openDaySheet(entry.date)}
                className="w-full text-left rounded-xl border border-[#DDD0B8] bg-[#FFFDF7]/92 p-3 shadow-xs hover:border-[#A8967E] transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      style={{ backgroundColor: mood?.color ?? "#D8CBB4" }}
                      className="w-3 h-3 rounded-sm border border-[#2F261E]/20"
                    />
                    <span className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
                      {entry.highlightWord || "Note"}
                    </span>
                  </div>
                  <span className="font-mono-code text-[10px] text-[#8A7865]">
                    {entry.date}
                  </span>
                </div>
                {entry.highlightNote && (
                  <p className="text-xs text-[#4D3F32] mt-1.5 leading-relaxed pl-5 border-l-2 border-[#E4D9C3]">
                    {entry.highlightNote}
                  </p>
                )}
              </button>
            );
          })
        )}
      </div>

      {decorateMode && (
        <div className="relative z-10">
          <DecorationDrawer pageKey="highlights" />
        </div>
      )}
    </div>
  );
}
