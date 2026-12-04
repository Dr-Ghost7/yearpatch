"use client";

import React, { useState } from "react";
import { ArrowRight, BookOpen, Calendar, Sparkles, Sticker } from "lucide-react";
import { DecorationDrawer, DecorationLayer } from "@/components/craft/DecorationLayer";
import { computeJournalInsights, getDaysInYear, getLocalTodayKey } from "@/lib/dateGrid";
import { STICKER_CATALOG } from "@/lib/stickers";
import { useJournalStore } from "@/store/useJournalStore";

export function CoverPage() {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const setPage = useJournalStore((s) => s.setPage);
  const setActiveYear = useJournalStore((s) => s.setActiveYear);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);

  const [decorateMode, setDecorateMode] = useState(false);

  const todayKey = getLocalTodayKey();
  const insights = computeJournalInsights(settings.activeYear, entries, settings.moods);
  const totalDays = getDaysInYear(settings.activeYear);
  const unlockedCount = STICKER_CATALOG.filter((st) =>
    st.isUnlocked({
      year: settings.activeYear,
      entries,
      moods: settings.moods,
    })
  ).length;

  return (
    <div className="relative flex flex-col justify-between p-3.5 pb-4 min-h-full gap-3">
      <DecorationLayer pageKey="cover" decorateMode={decorateMode} />

      {/* Top Controls */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="inline-flex items-center gap-1 rounded-full border border-[#D4C5AC] bg-[#FFFDF7] px-2.5 py-1 text-xs font-semibold text-[#5A4C3E]">
          <button
            type="button"
            onClick={() => setActiveYear(settings.activeYear - 1)}
            className="px-1 hover:text-[#C85A32]"
            aria-label="Previous year"
          >
            ‹
          </button>
          <span className="font-mono-code text-[12px] px-1">{settings.activeYear}</span>
          <button
            type="button"
            onClick={() => setActiveYear(settings.activeYear + 1)}
            className="px-1 hover:text-[#C85A32]"
            aria-label="Next year"
          >
            ›
          </button>
        </div>

        <button
          type="button"
          onClick={() => setDecorateMode((v) => !v)}
          className={[
            "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition",
            decorateMode
              ? "border-[#C85A32] bg-[#C85A32] text-[#FAF5EA]"
              : "border-[#D4C5AC] bg-[#FFFDF7] text-[#5A4C3E] hover:border-[#B69F83]",
          ].join(" ")}
        >
          <Sticker className="w-3.5 h-3.5" />
          {decorateMode ? "Done" : "Stickers"}
        </button>
      </div>

      {/* Center Bookplate Card (extra top margin leaves room for tape/stickers) */}
      <div className="relative z-10 mt-6 mb-2 mx-auto w-full rounded-2xl border-2 border-[#CBBBA0] bg-[#FFFDF8]/95 p-4 shadow-[0_8px_22px_rgba(74,56,36,0.1)]">
        <div className="text-center space-y-1">
          <p className="text-[10px] uppercase tracking-[0.18em] font-bold text-[#8A7865]">
            Year in Pixels
          </p>
          <h1 className="font-hand text-4xl font-bold text-[#2F261E] leading-none">
            {settings.title}
          </h1>
          <p className="font-hand text-xl text-[#766859]">
            {settings.ownerName} • {settings.activeYear}
          </p>
        </div>

        {/* Clear Mood Color Key */}
        <div className="mt-3 pt-3 border-t border-[#EAE0CC]">
          <p className="text-[10px] uppercase tracking-wider font-bold text-[#8A7865] text-center mb-2">
            Mood Color Key
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {settings.moods.map((mood) => (
              <div
                key={mood.id}
                className="flex items-center gap-1.5 rounded-lg border border-[#EAE0CC] bg-[#FAF5EA] px-2 py-1"
              >
                <span
                  style={{ backgroundColor: mood.color }}
                  className="w-3.5 h-3.5 rounded-sm border border-[#2F261E]/20 shrink-0"
                />
                <span className="text-[11px] font-bold text-[#2F261E] truncate">
                  {mood.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Compact Stats */}
        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#EAE0CC] pt-3 text-center">
          <div>
            <p className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
              {insights.filledDaysCount}
              <span className="text-xs font-sans text-[#8A7865]">/{totalDays}</span>
            </p>
            <p className="text-[10px] text-[#766859] mt-0.5">Days logged</p>
          </div>
          <div>
            <p className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
              {insights.longestStreak}d
            </p>
            <p className="text-[10px] text-[#766859] mt-0.5">Best run</p>
          </div>
          <div>
            <p className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
              {unlockedCount}
              <span className="text-xs font-sans text-[#8A7865]">
                /{STICKER_CATALOG.length}
              </span>
            </p>
            <p className="text-[10px] text-[#766859] mt-0.5">Stickers</p>
          </div>
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="relative z-10 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => openDaySheet(todayKey)}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#2F261E] px-3 py-2.5 text-xs font-bold text-[#FAF5EA] shadow-xs hover:bg-[#43372C] transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F4A261]" />
            Log Today
          </button>

          <button
            type="button"
            onClick={() => setPage("year")}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#CBBBA0] bg-[#FFFDF7] px-3 py-2.5 text-xs font-bold text-[#2F261E] hover:border-[#8D7B68] transition"
          >
            <Calendar className="w-3.5 h-3.5 text-[#8AB17D]" />
            Year Grid
            <ArrowRight className="w-3.5 h-3.5 text-[#8A7865]" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPage("month")}
          className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#CBBBA0] bg-[#F6EFE0]/80 px-3 py-2 text-xs font-semibold text-[#5A4C3E] hover:bg-[#EFE5D1] transition"
        >
          <BookOpen className="w-3.5 h-3.5" />
          View This Month
        </button>

        <p className="text-center text-[10px] text-[#766859]">
          Saved locally on your device. No account needed.
        </p>

        {decorateMode && <DecorationDrawer pageKey="cover" />}
      </div>
    </div>
  );
}
