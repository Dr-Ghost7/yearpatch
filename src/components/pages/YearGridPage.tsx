"use client";

import React, { useMemo, useRef, useState } from "react";
import { Eye, Hand, Paintbrush } from "lucide-react";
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
  const [showMediaLayer, setShowMediaLayer] = useState(true);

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
    <div className="p-3 pb-5 space-y-3">
      {/* Page Title & Quick Layer Toggles */}
      <div className="flex items-end justify-between gap-2">
        <div>
          <h2 className="font-hand text-3xl font-bold text-[#2F261E] leading-none">
            {settings.activeYear} in Pixels
          </h2>
          <p className="text-[11px] text-[#766859] mt-0.5">
            {activeBrushMoodId
              ? "Drag across days to scribble-color them at once."
              : "Tap any block to inspect or log weather, media & notes."}
          </p>
        </div>

        <div className="flex items-center gap-1">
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
            Weather
          </button>
          <button
            type="button"
            onClick={() => setShowMediaLayer((v) => !v)}
            className={[
              "rounded-full border px-2 py-0.5 text-[10px] font-semibold transition",
              showMediaLayer
                ? "border-[#E07A8B] bg-[#E07A8B]/15 text-[#2F261E]"
                : "border-[#D8CBB4] text-[#8A7865]",
            ].join(" ")}
          >
            Media
          </button>
        </div>
      </div>

      {/* Marker Palette Bar */}
      <div className="rounded-xl border border-[#DDD0B8] bg-[#FFFDF7]/90 p-2 shadow-xs">
        <div className="flex items-center justify-between mb-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5A4C3E]">
            {activeBrushMoodId ? (
              <>
                <Paintbrush className="w-3.5 h-3.5 text-[#C85A32]" />
                Scribble Marker Active
              </>
            ) : (
              <>
                <Hand className="w-3.5 h-3.5 text-[#5A4C3E]" />
                Inspect Mode (Tap a day)
              </>
            )}
          </span>
          {activeBrushMoodId && (
            <button
              type="button"
              onClick={() => setActiveBrushMoodId(null)}
              className="inline-flex items-center gap-1 rounded-full bg-[#2F261E] px-2 py-0.5 text-[10px] font-bold text-[#FAF5EA]"
            >
              <Eye className="w-3 h-3" />
              Switch to Tap
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setActiveBrushMoodId(null)}
            className={[
              "shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition",
              activeBrushMoodId === null
                ? "border-[#2F261E] bg-[#2F261E] text-[#FAF5EA]"
                : "border-[#D8CBB4] bg-[#FAF5EA] text-[#5A4C3E]",
            ].join(" ")}
          >
            Tap
          </button>
          {settings.moods.map((mood) => {
            const selected = activeBrushMoodId === mood.id;
            return (
              <button
                key={mood.id}
                type="button"
                onClick={() => setActiveBrushMoodId(selected ? null : mood.id)}
                className={[
                  "shrink-0 inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold transition",
                  selected
                    ? "border-[#2F261E] bg-[#FFF4E0] ring-1 ring-[#2F261E]"
                    : "border-[#D8CBB4] bg-[#FAF5EA] hover:border-[#9E8B76]",
                ].join(" ")}
              >
                <span
                  style={{ backgroundColor: mood.color }}
                  className="w-3.5 h-3.5 rounded-sm border border-[#2F261E]/25"
                />
                <span className="text-[#2F261E]">{mood.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 12x31 Year Pixel Matrix */}
      <div
        onPointerDown={handleGridPointerDown}
        onPointerMove={handleGridPointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onPointerLeave={stopDragging}
        className={[
          "rounded-xl border border-[#D8CBB4] bg-[#FFFDF8]/85 p-2 shadow-inner select-none",
          activeBrushMoodId ? "touch-none cursor-crosshair" : "",
        ].join(" ")}
      >
        {/* Month Headers */}
        <div className="grid grid-cols-[18px_repeat(12,minmax(0,1fr))] gap-[3px] mb-1">
          <div />
          {MONTH_SHORT_NAMES.map((m, idx) => (
            <div
              key={idx}
              className="text-center font-hand text-sm font-bold text-[#5A4C3E] leading-none"
            >
              {m}
            </div>
          ))}
        </div>

        {/* 31 Day Rows */}
        <div className="space-y-[3px]">
          {matrix.map((row, rowIdx) => (
            <div
              key={rowIdx}
              className="grid grid-cols-[18px_repeat(12,minmax(0,1fr))] gap-[3px] items-center"
            >
              <span className="text-[9px] font-mono-code text-right pr-0.5 text-[#8A7865] leading-none">
                {rowIdx + 1}
              </span>
              {row.map((dateKey, colIdx) => {
                if (!dateKey) {
                  return (
                    <div
                      key={`empty-${rowIdx}-${colIdx}`}
                      className="aspect-square rounded-[4px] bg-[#ECE2CE]/40"
                    />
                  );
                }
                const entry = entries[dateKey];
                const mood = entry?.moodId ? moodById.get(entry.moodId) : undefined;
                return (
                  <div key={dateKey} className="aspect-square">
                    <ScribbleBlock
                      dateKey={dateKey}
                      entry={entry}
                      mood={mood}
                      patternMode={settings.patternAccessibilityMode}
                      isToday={dateKey === todayKey}
                      justScribbledTimestamp={justScribbledDates[dateKey]}
                      size="compact"
                      showWeatherLayer={showWeatherLayer}
                      showMediaLayer={showMediaLayer}
                      showEnergyDot={
                        settings.optionalPages.energy || settings.optionalPages.focus
                      }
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
