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
    <div className="relative min-h-[540px] flex flex-col justify-between p-4 pb-6">
      <DecorationLayer pageKey="cover" decorateMode={decorateMode} />

      {/* Top Cover Controls */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="inline-flex items-center gap-1 rounded-full border border-[#D4C5AC] bg-[#FFFDF7]/90 px-2.5 py-1 text-xs font-semibold text-[#5A4C3E] shadow-xs">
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
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition",
            decorateMode
              ? "border-[#C85A32] bg-[#C85A32] text-[#FAF5EA]"
              : "border-[#D4C5AC] bg-[#FFFDF7]/90 text-[#5A4C3E] hover:border-[#B69F83]",
          ].join(" ")}
        >
          <Sticker className="w-3.5 h-3.5" />
          {decorateMode ? "Done Decorating" : "Washi & Stickers"}
        </button>
      </div>

      {/* Center Bookplate Cover */}
      <div className="relative z-10 my-6 mx-auto w-full max-w-[320px] rounded-2xl border-2 border-[#CBBBA0] bg-[#FFFDF8]/92 p-6 shadow-[0_10px_28px_rgba(74,56,36,0.12)]">
        {/* Corner stitch accent */}
        <div className="absolute inset-2 rounded-xl border border-dashed border-[#DFD2BA] pointer-events-none" />

        <div className="relative text-center space-y-2 py-2">
          <p className="text-[11px] uppercase tracking-[0.2em] font-bold text-[#8A7865]">
            Hand-Crafted Bullet Journal
          </p>
          <h1 className="font-hand text-5xl font-bold text-[#2F261E] leading-none">
            {settings.title}
          </h1>
          <p className="font-hand text-2xl text-[#766859]">
            {settings.ownerName} • {settings.activeYear}
          </p>

          {/* Little mood swatch ribbon */}
          <div className="flex items-center justify-center gap-1.5 pt-3">
            {settings.moods.map((mood) => (
              <span
                key={mood.id}
                title={mood.label}
                style={{ backgroundColor: mood.color }}
                className="w-5 h-5 rounded-md border border-[#2F261E]/20 shadow-xs"
              />
            ))}
          </div>
        </div>

        {/* Gentle Stats Row */}
        <div className="relative mt-5 grid grid-cols-3 gap-2 border-t border-[#EAE0CC] pt-4 text-center">
          <div>
            <p className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
              {insights.filledDaysCount}
              <span className="text-sm font-sans text-[#8A7865]">/{totalDays}</span>
            </p>
            <p className="text-[10px] uppercase tracking-wide text-[#766859] mt-1">
              Days Inked
            </p>
          </div>
          <div>
            <p className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
              {insights.longestStreak}d
            </p>
            <p className="text-[10px] uppercase tracking-wide text-[#766859] mt-1">
              Best Streak
            </p>
          </div>
          <div>
            <p className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
              {unlockedCount}
              <span className="text-sm font-sans text-[#8A7865]">
                /{STICKER_CATALOG.length}
              </span>
            </p>
            <p className="text-[10px] uppercase tracking-wide text-[#766859] mt-1">
              Stickers
            </p>
          </div>
        </div>
      </div>

      {/* Primary Actions */}
      <div className="relative z-10 space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => openDaySheet(todayKey)}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#2F261E] px-4 py-3 text-sm font-bold text-[#FAF5EA] shadow-sm hover:bg-[#43372C] active:scale-[0.98] transition"
          >
            <Sparkles className="w-4 h-4 text-[#F4A261]" />
            Color Today
          </button>

          <button
            type="button"
            onClick={() => setPage("year")}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#CBBBA0] bg-[#FFFDF7] px-4 py-3 text-sm font-bold text-[#2F261E] shadow-xs hover:border-[#8D7B68] active:scale-[0.98] transition"
          >
            <Calendar className="w-4 h-4 text-[#8AB17D]" />
            Year Grid
            <ArrowRight className="w-3.5 h-3.5 text-[#8A7865]" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPage("month")}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBBBA0] bg-[#F6EFE0]/80 px-4 py-2.5 text-xs font-semibold text-[#5A4C3E] hover:bg-[#EFE5D1] transition"
        >
          <BookOpen className="w-3.5 h-3.5" />
          Open This Month&apos;s Spread
        </button>

        <p className="text-center text-[11px] text-[#766859] pt-1">
          Private by default — everything stays in your browser&apos;s IndexedDB.
        </p>

        {decorateMode && <DecorationDrawer pageKey="cover" />}
      </div>
    </div>
  );
}
