"use client";

import React, { useMemo, useRef, useState } from "react";
import { Hand, Paintbrush } from "lucide-react";
import { ScribbleBlock } from "@/components/craft/ScribbleBlock";
import {
  buildYearGridMatrix,
  getLocalTodayKey,
  MONTH_SHORT_NAMES,
} from "@/lib/dateGrid";
import { useJournalStore } from "@/store/useJournalStore";

export function YearGridPage() {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const activeBrushMoodId = useJournalStore((s) => s.activeBrushMoodId);
  const setActiveBrushMoodId = useJournalStore((s) => s.setActiveBrushMoodId);
  const paintMoodOnDate = useJournalStore((s) => s.paintMoodOnDate);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);
  const justScribbledDates = useJournalStore((s) => s.justScribbledDates);

  const [showWeatherLayer, setShowWeatherLayer] = useState(true);

  const isDraggingRef = useRef(false);
  const paintedStrokeRef = useRef<Set<string>>(new Set());

  const todayKey = getLocalTodayKey();
  const matrix = useMemo(
    () => buildYearGridMatrix(settings.activeYear),
    [settings.activeYear]
  );

  const moodById = useMemo(
    () => new Map(settings.moods.map((m) => [m.id, m])),
    [settings.moods]
  );

  const paintFromPoint = (clientX: number, clientY: number) => {
    if (!activeBrushMoodId) return;
    const el = document.elementFromPoint(clientX, clientY);
    const cell = el?.closest("[data-date-key]") as HTMLElement | null;
    const dateKey = cell?.dataset.dateKey;
    if (!dateKey || paintedStrokeRef.current.has(dateKey)) return;
    paintedStrokeRef.current.add(dateKey);
    paintMoodOnDate(dateKey, activeBrushMoodId);
  };

  const handleGridPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeBrushMoodId) return;
    isDraggingRef.current = true;
    paintedStrokeRef.current.clear();
    paintFromPoint(e.clientX, e.clientY);
  };

  const handleGridPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeBrushMoodId || !isDraggingRef.current) return;
    paintFromPoint(e.clientX, e.clientY);
  };

  const stopDragging = () => {
    isDraggingRef.current = false;
    paintedStrokeRef.current.clear();
  };

  return (
    <div className="p-2.5 pb-4 space-y-2">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
            {settings.activeYear} Grid
          </h2>
          <span className="text-[11px] text-[#766859]">
            {activeBrushMoodId ? "Drag across days to paint" : "Tap a day to edit"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowWeatherLayer((v) => !v)}
          className={[
            "rounded-full border px-2 py-0.5 text-[10px] font-semibold transition",
            showWeatherLayer
              ? "border-[#6C8EAD] bg-[#6C8EAD]/15 text-[#2F261E]"
              : "border-[#D8CBB4] text-[#8A7865]",
          ].join(" ")}
        >
          Weather {showWeatherLayer ? "On" : "Off"}
        </button>
      </div>

      {/* Wrapped Mood Color Key + Mode Picker (never clips offscreen) */}
      <div className="rounded-xl border border-[#DDD0B8] bg-[#FFFDF7] p-2 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#6B5B4B]">
            {activeBrushMoodId ? (
              <>
                <Paintbrush className="w-3 h-3 text-[#C85A32]" />
                Painting: {moodById.get(activeBrushMoodId)?.label}
              </>
            ) : (
              <>
                <Hand className="w-3 h-3 text-[#5A4C3E]" />
                Mood Key — pick a color to paint, or Tap Day
              </>
            )}
          </span>

          <button
            type="button"
            onClick={() => setActiveBrushMoodId(null)}
            className={[
              "shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-bold transition",
              activeBrushMoodId === null
                ? "border-[#2F261E] bg-[#2F261E] text-[#FAF5EA]"
                : "border-[#D8CBB4] bg-[#FAF5EA] text-[#5A4C3E]",
            ].join(" ")}
          >
            Tap Day
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {settings.moods.map((mood) => {
            const selected = activeBrushMoodId === mood.id;
            return (
              <button
                key={mood.id}
                type="button"
                onClick={() => setActiveBrushMoodId(selected ? null : mood.id)}
                className={[
                  "flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold transition",
                  selected
                    ? "border-[#2F261E] bg-[#FFF4E0] ring-1 ring-[#2F261E]"
                    : "border-[#E4D9C3] bg-[#FAF5EA] hover:border-[#9E8B76]",
                ].join(" ")}
              >
                <span
                  style={{ backgroundColor: mood.color }}
                  className="w-3 h-3 rounded-sm border border-[#2F261E]/25 shrink-0"
                />
                <span className="text-[#2F261E] truncate">{mood.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact 12x31 Year Pixel Matrix */}
      <div
        onPointerDown={handleGridPointerDown}
        onPointerMove={handleGridPointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onPointerLeave={stopDragging}
        className={[
          "rounded-xl border border-[#D8CBB4] bg-[#FFFDF8]/90 p-1.5 shadow-inner select-none",
          activeBrushMoodId ? "touch-none cursor-crosshair" : "",
        ].join(" ")}
      >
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
                      key={`empty-${rowIdx}-${colIdx}`}
                      className="h-[15px] rounded-[3px] bg-[#ECE2CE]/40"
                    />
                  );
                }
                const entry = entries[dateKey];
                const mood = entry?.moodId ? moodById.get(entry.moodId) : undefined;
                return (
                  <div key={dateKey} className="h-[15px]">
                    <ScribbleBlock
                      dateKey={dateKey}
                      entry={entry}
                      mood={mood}
                      patternMode={settings.patternAccessibilityMode}
                      isToday={dateKey === todayKey}
                      justScribbledTimestamp={justScribbledDates[dateKey]}
                      size="compact"
                      showWeatherLayer={showWeatherLayer}
                      showMediaLayer={settings.optionalPages.media}
                      showEnergyDot={false}
                      onClick={() => {
                        if (activeBrushMoodId) return;
                        openDaySheet(dateKey);
                      }}
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
