"use client";

import React from "react";
import { Eraser, Hand, Paintbrush } from "lucide-react";
import { ERASER_BRUSH_ID } from "@/components/craft/useHandPainter";
import { useJournalStore } from "@/store/useJournalStore";

export function MoodBrushPalette() {
  const moods = useJournalStore((s) => s.settings.moods);
  const activeBrushMoodId = useJournalStore((s) => s.activeBrushMoodId);
  const setActiveBrushMoodId = useJournalStore((s) => s.setActiveBrushMoodId);

  const activeMood = moods.find((m) => m.id === activeBrushMoodId);

  return (
    <div className="rounded-xl border border-[#DDD0B8] bg-[#FFFDF7] p-2 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#6B5B4B]">
          {activeBrushMoodId === ERASER_BRUSH_ID ? (
            <>
              <Eraser className="w-3 h-3 text-[#9E4F4F]" />
              Eraser — swipe squares to clear
            </>
          ) : activeMood ? (
            <>
              <Paintbrush className="w-3 h-3 text-[#C85A32]" />
              Paint: {activeMood.label} (draw in squares)
            </>
          ) : (
            <>
              <Hand className="w-3 h-3 text-[#5A4C3E]" />
              Tap any square to add notes &amp; sky
            </>
          )}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              setActiveBrushMoodId(
                activeBrushMoodId === ERASER_BRUSH_ID ? null : ERASER_BRUSH_ID
              )
            }
            aria-label="Eraser"
            className={[
              "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold transition",
              activeBrushMoodId === ERASER_BRUSH_ID
                ? "border-[#9E4F4F] bg-[#FCEAEA] text-[#9E4F4F]"
                : "border-[#D8CBB4] bg-[#FAF5EA] text-[#5A4C3E]",
            ].join(" ")}
          >
            <Eraser className="w-2.5 h-2.5" />
            Erase
          </button>

          <button
            type="button"
            onClick={() => setActiveBrushMoodId(null)}
            className={[
              "rounded-md border px-2 py-0.5 text-[10px] font-bold transition",
              activeBrushMoodId === null
                ? "border-[#2F261E] bg-[#2F261E] text-[#FAF5EA]"
                : "border-[#D8CBB4] bg-[#FAF5EA] text-[#5A4C3E]",
            ].join(" ")}
          >
            Edit Day
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1">
        {moods.map((mood) => {
          const selected = activeBrushMoodId === mood.id;
          return (
            <button
              key={mood.id}
              type="button"
              onClick={() => setActiveBrushMoodId(mood.id)}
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
  );
}
