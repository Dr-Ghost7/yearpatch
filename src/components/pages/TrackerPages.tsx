"use client";

import React, { useMemo, useState } from "react";
import { Eraser, PenLine } from "lucide-react";
import { ERASER_BRUSH_ID, useHandPainter } from "@/components/craft/useHandPainter";
import {
  buildMonthCalendarWeeks,
  buildYearGridMatrix,
  getLocalTodayKey,
  MONTH_NAMES,
  MONTH_SHORT_NAMES,
} from "@/lib/dateGrid";
import { useJournalStore } from "@/store/useJournalStore";
import type { CustomTrackerConfig, DayEntry, HandStroke } from "@/types/journal";

interface TrackerOptionItem {
  id: string;
  label: string;
  color: string;
}

function pointsToSvgPath(points: [number, number][]): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    const [x, y] = points[0];
    return `M ${x} ${y} L ${(x + 0.1).toFixed(1)} ${(y + 0.1).toFixed(1)}`;
  }
  return points
    .map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x} ${y}`)
    .join(" ");
}

function TrackerCell({
  dateKey,
  dayNumber,
  strokes,
  fallbackColor,
  optionColorMap,
  liveStroke,
  isToday,
  compact,
  onClick,
}: {
  dateKey: string;
  dayNumber?: number;
  strokes?: HandStroke[];
  fallbackColor?: string;
  optionColorMap: Map<string, string>;
  liveStroke?: HandStroke;
  isToday: boolean;
  compact: boolean;
  onClick?: () => void;
}) {
  const allStrokes = liveStroke ? [...(strokes ?? []), liveStroke] : strokes ?? [];
  const hasStrokes = allStrokes.length > 0;
  const hasPaint = hasStrokes || Boolean(fallbackColor);

  return (
    <button
      type="button"
      data-date-key={dateKey}
      onClick={onClick}
      aria-label={dateKey}
      className={[
        "relative w-full h-full rounded-[3px] border transition-transform select-none overflow-hidden",
        hasPaint
          ? "border-[#5D4C3B]/45"
          : "border-[#D4C7AF]/75 bg-[#FFFDF8]/85 hover:border-[#8D7B68]",
        isToday ? "ring-[1.5px] ring-[#C85A32] ring-offset-1 ring-offset-[#FAF5EA]" : "",
      ].join(" ")}
    >
      {hasPaint && (
        <svg
          viewBox="0 0 36 36"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {hasStrokes ? (
            allStrokes.map((st, idx) => (
              <path
                key={idx}
                d={pointsToSvgPath(st.points)}
                fill="none"
                stroke={optionColorMap.get(st.moodId) ?? fallbackColor ?? "#8AB17D"}
                strokeWidth="8.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.88"
              />
            ))
          ) : (
            fallbackColor && (
              <rect
                x="2"
                y="2"
                width="32"
                height="32"
                rx="4"
                fill={fallbackColor}
                fillOpacity="0.85"
              />
            )
          )}
        </svg>
      )}
      {!compact && dayNumber !== undefined && (
        <span
          className={[
            "relative z-10 text-[10px] font-bold pointer-events-none",
            hasPaint
              ? "text-[#241C14]/90 drop-shadow-[0_1px_0_rgba(255,255,255,0.75)]"
              : "text-[#6B5B4B]",
          ].join(" ")}
        >
          {dayNumber}
        </span>
      )}
    </button>
  );
}

function PaintableTrackerPage({
  trackerId,
  title,
  subtitle,
  options,
  getOptionId,
}: {
  trackerId: string;
  title: string;
  subtitle: string;
  options: TrackerOptionItem[];
  getOptionId: (entry?: DayEntry) => string | undefined;
}) {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const activeMonth = useJournalStore((s) => s.activeMonth);
  const setActiveMonth = useJournalStore((s) => s.setActiveMonth);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);
  const appendTrackerStroke = useJournalStore((s) => s.appendTrackerStroke);
  const setTrackerValue = useJournalStore((s) => s.setTrackerValue);
  const eraseTrackerOnDate = useJournalStore((s) => s.eraseTrackerOnDate);

  const [viewMode, setViewMode] = useState<"month" | "year">("month");
  const [brushId, setBrushId] = useState<string | null>(options[0]?.id ?? null);

  const painterCallbacks = useMemo(
    () => ({
      onStroke: (dateKey: string, optId: string, points: [number, number][]) =>
        appendTrackerStroke(dateKey, trackerId, optId, points),
      onTap: (dateKey: string, optId: string) =>
        setTrackerValue(dateKey, trackerId, optId),
      onErase: (dateKey: string) => eraseTrackerOnDate(dateKey, trackerId),
    }),
    [appendTrackerStroke, eraseTrackerOnDate, setTrackerValue, trackerId]
  );

  const { liveStroke, bindPointerHandlers } = useHandPainter(brushId, painterCallbacks);

  const todayKey = getLocalTodayKey();
  const optionColorMap = useMemo(
    () => new Map(options.map((o) => [o.id, o.color])),
    [options]
  );

  const weeks = useMemo(
    () => buildMonthCalendarWeeks(settings.activeYear, activeMonth, true),
    [settings.activeYear, activeMonth]
  );
  const matrix = useMemo(
    () => buildYearGridMatrix(settings.activeYear),
    [settings.activeYear]
  );

  return (
    <div className="px-3 py-2.5 pb-4 space-y-2.5">
      {/* Header + Month/Year Toggle */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-hand text-2xl font-bold text-[#2F261E] leading-none truncate">
            {title}
          </h2>
          <p className="text-[11px] text-[#766859] truncate">{subtitle}</p>
        </div>

        <div className="inline-flex rounded-lg bg-[#EFE5D2] p-0.5 shrink-0">
          {(["month", "year"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={[
                "rounded-md px-2.5 py-1 text-[11px] font-bold capitalize transition",
                viewMode === mode
                  ? "bg-[#2F261E] text-[#FAF5EA]"
                  : "text-[#6B5B4B] hover:text-[#2F261E]",
              ].join(" ")}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Paint Brush Color Picker */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-[#766859]">
            {brushId === ERASER_BRUSH_ID
              ? "Drag or tap squares to erase"
              : brushId
                ? "Pick a color, then draw inside squares"
                : "Tap any square to open day details"}
          </span>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                setBrushId(brushId === ERASER_BRUSH_ID ? null : ERASER_BRUSH_ID)
              }
              className={[
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition",
                brushId === ERASER_BRUSH_ID
                  ? "bg-[#FCEAEA] text-[#9E4F4F]"
                  : "text-[#766859] hover:bg-[#EFE6D5]",
              ].join(" ")}
            >
              <Eraser className="w-3 h-3" />
              Erase
            </button>
            <button
              type="button"
              onClick={() => setBrushId(null)}
              className={[
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition",
                brushId === null
                  ? "bg-[#2F261E] text-[#FAF5EA]"
                  : "text-[#766859] hover:bg-[#EFE6D5]",
              ].join(" ")}
            >
              <PenLine className="w-3 h-3" />
              Edit
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1">
          {options.map((opt) => {
            const active = brushId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBrushId(opt.id)}
                className={[
                  "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] transition",
                  active
                    ? "bg-[#EFE5D2] font-bold text-[#2F261E] ring-1 ring-[#2F261E]/70"
                    : "font-medium text-[#4D3F32] hover:bg-[#F3EBD9]",
                ].join(" ")}
              >
                <span
                  style={{ backgroundColor: opt.color }}
                  className="w-3 h-3 rounded-[3px] shrink-0"
                />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Month or Year Paintable Grid */}
      {viewMode === "month" ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              onClick={() => setActiveMonth(activeMonth === 1 ? 12 : activeMonth - 1)}
              className="w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold hover:bg-[#EFE6D5]"
            >
              ‹
            </button>
            <span className="font-hand text-2xl font-bold text-[#2F261E]">
              {MONTH_NAMES[activeMonth - 1]} {settings.activeYear}
            </span>
            <button
              type="button"
              onClick={() => setActiveMonth(activeMonth === 12 ? 1 : activeMonth + 1)}
              className="w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold hover:bg-[#EFE6D5]"
            >
              ›
            </button>
          </div>

          <div
            {...bindPointerHandlers}
            className={[
              "space-y-1 select-none",
              brushId ? "touch-none cursor-crosshair" : "",
            ].join(" ")}
          >
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-cols-7 gap-1">
                {week.map((cell, cIdx) => {
                  if (!cell.dateKey || !cell.dayNumber) {
                    return (
                      <div
                        key={`pad-${wIdx}-${cIdx}`}
                        className="aspect-square rounded-[3px] bg-[#EFE7D6]/35"
                      />
                    );
                  }
                  const entry = entries[cell.dateKey];
                  const valId = getOptionId(entry);
                  const fallbackColor = valId ? optionColorMap.get(valId) : undefined;
                  return (
                    <div key={cell.dateKey} className="aspect-square">
                      <TrackerCell
                        dateKey={cell.dateKey}
                        dayNumber={cell.dayNumber}
                        strokes={entry?.customStrokes?.[trackerId]}
                        fallbackColor={fallbackColor}
                        optionColorMap={optionColorMap}
                        liveStroke={
                          liveStroke?.dateKey === cell.dateKey
                            ? liveStroke.stroke
                            : undefined
                        }
                        isToday={cell.dateKey === todayKey}
                        compact={false}
                        onClick={() => {
                          if (brushId) return;
                          openDaySheet(cell.dateKey!);
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div
          {...bindPointerHandlers}
          className={[
            "select-none",
            brushId ? "touch-none cursor-crosshair" : "",
          ].join(" ")}
        >
          <div className="grid grid-cols-[16px_repeat(12,minmax(0,1fr))] gap-[2px] mb-1">
            <div />
            {MONTH_SHORT_NAMES.map((m, idx) => (
              <div
                key={idx}
                className="text-center font-hand text-xs font-bold text-[#6B5B4B] leading-none"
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
                <span className="text-[8px] font-mono-code text-right pr-0.5 text-[#9A8A78] leading-none">
                  {rowIdx + 1}
                </span>
                {row.map((dateKey, colIdx) => {
                  if (!dateKey) {
                    return (
                      <div
                        key={`t-empty-${rowIdx}-${colIdx}`}
                        className="h-[14px] rounded-[2px] bg-[#EAE0CC]/35"
                      />
                    );
                  }
                  const entry = entries[dateKey];
                  const valId = getOptionId(entry);
                  const fallbackColor = valId ? optionColorMap.get(valId) : undefined;
                  return (
                    <div key={dateKey} className="h-[14px]">
                      <TrackerCell
                        dateKey={dateKey}
                        strokes={entry?.customStrokes?.[trackerId]}
                        fallbackColor={fallbackColor}
                        optionColorMap={optionColorMap}
                        liveStroke={
                          liveStroke?.dateKey === dateKey
                            ? liveStroke.stroke
                            : undefined
                        }
                        isToday={dateKey === todayKey}
                        compact
                        onClick={() => {
                          if (brushId) return;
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
      )}
    </div>
  );
}

const ENERGY_OPTIONS: TrackerOptionItem[] = [
  { id: "1", label: "1 Low", color: "#D97757" },
  { id: "2", label: "2 Dim", color: "#E49A5A" },
  { id: "3", label: "3 Mid", color: "#E3BA58" },
  { id: "4", label: "4 Good", color: "#8AB17D" },
  { id: "5", label: "5 Full", color: "#5E9B76" },
];

const FOCUS_OPTIONS: TrackerOptionItem[] = [
  { id: "done", label: "Done", color: "#5B8E7D" },
  { id: "partly", label: "Partly", color: "#E49A5A" },
  { id: "rest", label: "Not today", color: "#B8A99A" },
];

export function EnergyPage() {
  return (
    <PaintableTrackerPage
      trackerId="energy"
      title="Energy"
      subtitle="Color your daily battery level (1–5)."
      options={ENERGY_OPTIONS}
      getOptionId={(entry) => (entry?.energy ? String(entry.energy) : undefined)}
    />
  );
}

export function FocusPage() {
  return (
    <PaintableTrackerPage
      trackerId="focus"
      title="Focus & Study"
      subtitle="Paint Done, Partly, or Not today."
      options={FOCUS_OPTIONS}
      getOptionId={(entry) => entry?.focus}
    />
  );
}

export function CustomTrackerPage({ tracker }: { tracker: CustomTrackerConfig }) {
  return (
    <PaintableTrackerPage
      trackerId={tracker.id}
      title={tracker.name}
      subtitle="Pick a color and paint by month or year."
      options={tracker.options}
      getOptionId={(entry) => entry?.custom?.[tracker.id]}
    />
  );
}
