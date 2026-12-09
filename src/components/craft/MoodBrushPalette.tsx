"use client";

import React from "react";
import { Eraser, PenLine } from "lucide-react";
import { PatternSwatch } from "@/components/craft/PatternOverlay";
import { ERASER_BRUSH_ID } from "@/components/craft/useHandPainter";
import { useJournalStore } from "@/store/useJournalStore";

export function MoodBrushPalette() {
  const moods = useJournalStore((s) => s.settings.moods);
  const patternMode = useJournalStore((s) => s.settings.patternAccessibilityMode);
  const activeBrushMoodId = useJournalStore((s) => s.activeBrushMoodId);
  const setActiveBrushMoodId = useJournalStore((s) => s.setActiveBrushMoodId);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-[#766859]">
          {activeBrushMoodId === ERASER_BRUSH_ID
            ? "Tap or drag today\u2019s box to erase"
            : activeBrushMoodId
              ? "Paint today\u2019s box \u2022 older days locked"
              : "Tap any square to view or add today\u2019s entry"}
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              setActiveBrushMoodId(
                activeBrushMoodId === ERASER_BRUSH_ID ? null : ERASER_BRUSH_ID
              )
            }
            aria-label="Eraser"
            className={[
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition",
              activeBrushMoodId === ERASER_BRUSH_ID
                ? "bg-[#FCEAEA] text-[#9E4F4F]"
                : "text-[#766859] hover:bg-[#EFE6D5]",
            ].join(" ")}
          >
            <Eraser className="w-3 h-3" />
            Erase
          </button>

          <button
            type="button"
            onClick={() => setActiveBrushMoodId(null)}
            className={[
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition",
              activeBrushMoodId === null
                ? "bg-[#2F261E] text-[#FAF5EA]"
                : "text-[#766859] hover:bg-[#EFE6D5]",
            ].join(" ")}
          >
            <PenLine className="w-3 h-3" />
            Edit
          </button>
        </div>
      </div>

      {/* Simple Color Key */}
      <div className="grid grid-cols-3 gap-x-2 gap-y-1">
        {moods.map((mood) => {
          const selected = activeBrushMoodId === mood.id;
          return (
            <button
              key={mood.id}
              type="button"
              onClick={() => setActiveBrushMoodId(mood.id)}
              className={[
                "flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] transition text-left",
                selected
                  ? "bg-[#EFE5D2] font-bold text-[#2F261E] ring-1 ring-[#2F261E]/70"
                  : "font-medium text-[#4D3F32] hover:bg-[#F3EBD9]",
              ].join(" ")}
            >
              <PatternSwatch
                color={mood.color}
                pattern={patternMode ? mood.pattern : "solid"}
                className="w-3 h-3 rounded-[3px] shrink-0"
              />
              <span className="truncate">{mood.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
