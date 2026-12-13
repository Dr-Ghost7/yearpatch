"use client";

import React, { useMemo, useState } from "react";
import { Eraser, PenLine, X } from "lucide-react";
import { BatteryFillIcon } from "@/components/craft/CraftIcons";
import { DayLockStatus } from "@/components/craft/DayLockStatus";
import { InteractiveBattery } from "@/components/craft/InteractiveBattery";
import { PatternOverlay, PatternSwatch } from "@/components/craft/PatternOverlay";
import { ERASER_BRUSH_ID, useHandPainter } from "@/components/craft/useHandPainter";
import { isDarkColor } from "@/lib/colorWheel";
import {
  buildMonthCalendarWeeks,
  buildYearGridMatrix,
  isEditableDateKey,
  MONTH_ABBR_NAMES,
  MONTH_NAMES,
  MONTH_SHORT_NAMES,
  parseDateKey,
} from "@/lib/dateGrid";
import { useJournalStore } from "@/store/useJournalStore";
import type {
  CustomTrackerConfig,
  DateKey,
  DayEntry,
  EnergyLevel,
  HandStroke,
  PatternId,
} from "@/types/journal";

interface TrackerOptionItem {
  id: string;
  label: string;
  color: string;
  pattern?: PatternId;
}

const ENERGY_COLORS: Record<EnergyLevel, string> = {
  1: "#D97757",
  2: "#E49A5A",
  3: "#E3BA58",
  4: "#8AB17D",
  5: "#5E9B76",
};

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
  fallbackOptionId,
  optionColorMap,
  optionPatternMap,
  patternMode,
  liveStroke,
  isToday,
  compact,
  onClick,
}: {
  dateKey: string;
  dayNumber?: number;
  strokes?: HandStroke[];
  fallbackColor?: string;
  fallbackOptionId?: string;
  optionColorMap: Map<string, string>;
  optionPatternMap: Map<string, PatternId>;
  patternMode: boolean;
  liveStroke?: HandStroke;
  isToday: boolean;
  compact: boolean;
  onClick?: () => void;
}) {
  const allStrokes = liveStroke ? [...(strokes ?? []), liveStroke] : strokes ?? [];
  const hasStrokes = allStrokes.length > 0;
  const hasPaint = hasStrokes || Boolean(fallbackColor);
  const activeOptionId =
    liveStroke?.moodId ??
    (allStrokes.length > 0 ? allStrokes[allStrokes.length - 1]?.moodId : fallbackOptionId);
  const activePattern: PatternId =
    (activeOptionId ? optionPatternMap.get(activeOptionId) : undefined) ?? "solid";
  const activeColor =
    (activeOptionId ? optionColorMap.get(activeOptionId) : undefined) ?? fallbackColor;
  const darkPaint = isDarkColor(activeColor);
  const patternUid = `tpat-${dateKey}-${compact ? "c" : "m"}`;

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
          {patternMode && activePattern !== "solid" && (
            <PatternOverlay
              pattern={activePattern}
              uniqueId={patternUid}
              backgroundColor={activeColor}
            />
          )}
        </svg>
      )}
      {!compact && dayNumber !== undefined && (
        <span
          className={[
            "relative z-10 text-[10px] font-bold pointer-events-none",
            hasPaint
              ? darkPaint
                ? "text-[#FAF5EA]/95 drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]"
                : "text-[#241C14]/90 drop-shadow-[0_1px_0_rgba(255,255,255,0.75)]"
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
  const todayKey = useJournalStore((s) => s.todayKey);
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

  const optionColorMap = useMemo(
    () => new Map(options.map((o) => [o.id, o.color])),
    [options]
  );
  const optionPatternMap = useMemo(
    () => new Map(options.map((o) => [o.id, o.pattern ?? "solid"])),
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
          <h2 className="font-hand text-[28px] font-bold text-[#2F261E] leading-none truncate">
            {title}
          </h2>
          <p className="text-xs text-[#766859] truncate">{subtitle}</p>
        </div>

        <div className="inline-flex rounded-lg bg-[#EFE5D2] p-0.5 shrink-0">
          {(["month", "year"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={[
                "rounded-md px-3.5 py-1.5 text-xs font-bold capitalize transition",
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
        <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() =>
                setBrushId(brushId === ERASER_BRUSH_ID ? null : ERASER_BRUSH_ID)
              }
              className={[
                "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition",
                brushId === ERASER_BRUSH_ID
                  ? "bg-[#FCEAEA] text-[#9E4F4F]"
                  : "text-[#766859] hover:bg-[#EFE6D5]",
              ].join(" ")}
            >
              <Eraser className="w-3.5 h-3.5" />
              Erase
            </button>
            <button
              type="button"
              onClick={() => setBrushId(null)}
              className={[
                "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition",
                brushId === null
                  ? "bg-[#2F261E] text-[#FAF5EA]"
                  : "text-[#766859] hover:bg-[#EFE6D5]",
              ].join(" ")}
            >
              <PenLine className="w-3.5 h-3.5" />
              Edit
            </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {options.map((opt) => {
            const active = brushId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBrushId(opt.id)}
                className={[
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition",
                  active
                    ? "bg-[#EFE5D2] font-bold text-[#2F261E] ring-1 ring-[#2F261E]/70"
                    : "font-medium text-[#4D3F32] hover:bg-[#F3EBD9]",
                ].join(" ")}
              >
                <PatternSwatch
                  color={opt.color}
                  pattern={
                    settings.patternAccessibilityMode
                      ? opt.pattern ?? "solid"
                      : "solid"
                  }
                  className="w-3.5 h-3.5 rounded-[3px] shrink-0"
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
              className="w-9 h-9 rounded-full flex items-center justify-center text-base font-bold hover:bg-[#EFE6D5]"
            >
              ‹
            </button>
            <span className="font-hand text-3xl font-bold text-[#2F261E]">
              {MONTH_NAMES[activeMonth - 1]} {settings.activeYear}
            </span>
            <button
              type="button"
              onClick={() => setActiveMonth(activeMonth === 12 ? 1 : activeMonth + 1)}
              className="w-9 h-9 rounded-full flex items-center justify-center text-base font-bold hover:bg-[#EFE6D5]"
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
                        fallbackOptionId={valId}
                        optionColorMap={optionColorMap}
                        optionPatternMap={optionPatternMap}
                        patternMode={settings.patternAccessibilityMode}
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
          <div className="grid grid-cols-[20px_repeat(12,minmax(0,1fr))] gap-[2px] mb-1">
            <div />
            {MONTH_SHORT_NAMES.map((m, idx) => (
              <div
                key={idx}
                className="text-center font-hand text-sm font-bold text-[#6B5B4B] leading-none"
              >
                {m}
              </div>
            ))}
          </div>

          <div className="space-y-[2px]">
            {matrix.map((row, rowIdx) => (
              <div
                key={rowIdx}
                className="grid grid-cols-[20px_repeat(12,minmax(0,1fr))] gap-[2px] items-center"
              >
                <span className="text-[10px] font-mono-code text-right pr-1 text-[#9A8A78] leading-none">
                  {rowIdx + 1}
                </span>
                {row.map((dateKey, colIdx) => {
                  if (!dateKey) {
                    return (
                      <div
                        key={`t-empty-${rowIdx}-${colIdx}`}
                        className="h-[clamp(11px,1.58dvh,14px)] rounded-[2px] bg-[#EAE0CC]/35"
                      />
                    );
                  }
                  const entry = entries[dateKey];
                  const valId = getOptionId(entry);
                  const fallbackColor = valId ? optionColorMap.get(valId) : undefined;
                  return (
                    <div key={dateKey} className="h-[clamp(11px,1.58dvh,14px)]">
                      <TrackerCell
                        dateKey={dateKey}
                        strokes={entry?.customStrokes?.[trackerId]}
                        fallbackColor={fallbackColor}
                        fallbackOptionId={valId}
                        optionColorMap={optionColorMap}
                        optionPatternMap={optionPatternMap}
                        patternMode={settings.patternAccessibilityMode}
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

const FOCUS_OPTIONS: TrackerOptionItem[] = [
  { id: "done", label: "Done", color: "#5B8E7D", pattern: "dots" },
  { id: "partly", label: "Partly", color: "#E49A5A", pattern: "diagonal" },
  { id: "rest", label: "Not today", color: "#B8A99A", pattern: "waves" },
];

/**
 * Energy keeps the tactile Battery UI: tapping any day box opens an empty/saved
 * 5-part battery popup where clicking bars selects or deselects your energy.
 */
export function EnergyPage() {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const todayKey = useJournalStore((s) => s.todayKey);
  const activeMonth = useJournalStore((s) => s.activeMonth);
  const setActiveMonth = useJournalStore((s) => s.setActiveMonth);
  const upsertDayEntry = useJournalStore((s) => s.upsertDayEntry);

  const [viewMode, setViewMode] = useState<"month" | "year">("month");
  const [batteryPopupDate, setBatteryPopupDate] = useState<DateKey | null>(null);
  const [draftEnergy, setDraftEnergy] = useState<EnergyLevel | undefined>(undefined);

  const openBatteryPopup = (dateKey: DateKey) => {
    setDraftEnergy(entries[dateKey]?.energy);
    setBatteryPopupDate(dateKey);
  };

  const weeks = useMemo(
    () => buildMonthCalendarWeeks(settings.activeYear, activeMonth, true),
    [settings.activeYear, activeMonth]
  );
  const matrix = useMemo(
    () => buildYearGridMatrix(settings.activeYear),
    [settings.activeYear]
  );

  const parsedPopup = batteryPopupDate ? parseDateKey(batteryPopupDate) : null;
  const popupEnergy = batteryPopupDate ? entries[batteryPopupDate]?.energy : undefined;
  const canEditPopup = batteryPopupDate
    ? isEditableDateKey(batteryPopupDate, todayKey)
    : false;

  return (
    <div className="relative px-3 py-2.5 pb-4 space-y-2.5 min-h-full">
      {/* Header + Month/Year Toggle */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-hand text-[28px] font-bold text-[#2F261E] leading-none">
            Energy Battery
          </h2>
          <p className="text-xs text-[#766859] truncate">
            Tap any day box to charge or drain its battery.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-[#EFE5D2] p-0.5 shrink-0">
          {(["month", "year"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={[
                "rounded-md px-3.5 py-1.5 text-xs font-bold capitalize transition",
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

      {viewMode === "month" ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              onClick={() => setActiveMonth(activeMonth === 1 ? 12 : activeMonth - 1)}
              className="w-9 h-9 rounded-full flex items-center justify-center text-base font-bold hover:bg-[#EFE6D5]"
            >
              ‹
            </button>
            <span className="font-hand text-3xl font-bold text-[#2F261E]">
              {MONTH_NAMES[activeMonth - 1]} {settings.activeYear}
            </span>
            <button
              type="button"
              onClick={() => setActiveMonth(activeMonth === 12 ? 1 : activeMonth + 1)}
              className="w-9 h-9 rounded-full flex items-center justify-center text-base font-bold hover:bg-[#EFE6D5]"
            >
              ›
            </button>
          </div>

          <div className="space-y-1">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-cols-7 gap-1">
                {week.map((cell, cIdx) => {
                  if (!cell.dateKey || !cell.dayNumber) {
                    return (
                      <div
                        key={`e-pad-${wIdx}-${cIdx}`}
                        className="aspect-square rounded-[3px] bg-[#EFE7D6]/35"
                      />
                    );
                  }
                  const energy = entries[cell.dateKey]?.energy;
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() => openBatteryPopup(cell.dateKey!)}
                      aria-label={`${cell.dateKey}${energy ? `, energy ${energy} of 5` : ", empty battery"}`}
                      className={[
                        "aspect-square rounded-[4px] border flex flex-col items-center justify-center gap-0.5 transition active:scale-95",
                        energy
                          ? "border-[#8D7B68]/55 bg-[#FAF5EA]"
                          : "border-[#DDD0B8] bg-[#FFFDF8] hover:border-[#9E8B76]",
                        cell.dateKey === todayKey ? "ring-1 ring-[#C85A32]" : "",
                      ].join(" ")}
                    >
                      <span className="text-xs font-bold text-[#5A4C3E] leading-none">
                        {cell.dayNumber}
                      </span>
                      {energy ? (
                        <BatteryFillIcon level={energy} className="w-6 h-3 text-[#2F261E]" />
                      ) : (
                        <span className="text-[10px] text-[#C2B49E]">—</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div className="grid grid-cols-[20px_repeat(12,minmax(0,1fr))] gap-[2px] mb-1">
            <div />
            {MONTH_SHORT_NAMES.map((m, idx) => (
              <div
                key={idx}
                className="text-center font-hand text-sm font-bold text-[#6B5B4B] leading-none"
              >
                {m}
              </div>
            ))}
          </div>

          <div className="space-y-[2px]">
            {matrix.map((row, rowIdx) => (
              <div
                key={rowIdx}
                className="grid grid-cols-[20px_repeat(12,minmax(0,1fr))] gap-[2px] items-center"
              >
                <span className="text-[10px] font-mono-code text-right pr-1 text-[#9A8A78] leading-none">
                  {rowIdx + 1}
                </span>
                {row.map((dateKey, colIdx) => {
                  if (!dateKey) {
                    return (
                      <div
                        key={`ey-empty-${rowIdx}-${colIdx}`}
                        className="h-[clamp(11px,1.58dvh,14px)] rounded-[2px] bg-[#EAE0CC]/35"
                      />
                    );
                  }
                  const energy = entries[dateKey]?.energy;
                  return (
                    <button
                      key={dateKey}
                      type="button"
                      onClick={() => openBatteryPopup(dateKey)}
                      aria-label={`${dateKey}${energy ? `, energy ${energy} of 5` : ""}`}
                      style={{
                        backgroundColor: energy ? ENERGY_COLORS[energy] : undefined,
                      }}
                      className={[
                        "h-[clamp(11px,1.58dvh,14px)] w-full rounded-[2px] border transition active:scale-90",
                        energy
                          ? "border-[#5D4C3B]/45"
                          : "border-[#D4C7AF]/65 bg-[#FFFDF8]/80 hover:border-[#8D7B68]",
                        dateKey === todayKey ? "ring-1 ring-[#C85A32]" : "",
                      ].join(" ")}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive 5-Part Battery Popup when clicking any date box */}
      {batteryPopupDate && parsedPopup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1811]/45 backdrop-blur-[2px] p-4"
          onClick={() => setBatteryPopupDate(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[330px] rounded-2xl border border-[#CBBBA0] bg-[#FAF5EA] paper-surface p-4 shadow-2xl space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
                    {MONTH_ABBR_NAMES[parsedPopup.month - 1]} {parsedPopup.day},{" "}
                    {parsedPopup.year}
                  </h3>
                  <p className="text-[11px] text-[#766859] mt-0.5">
                    {canEditPopup
                      ? "Tap bars to fill or empty"
                      : "Locked \u2022 48h window ended"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBatteryPopupDate(null)}
                  aria-label="Close battery popup"
                  className="w-7 h-7 rounded-full bg-[#2F261E] text-[#FAF5EA] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {!canEditPopup && <DayLockStatus dateKey={batteryPopupDate} />}
            </div>

            <InteractiveBattery
              value={canEditPopup ? draftEnergy : popupEnergy}
              disabled={!canEditPopup}
              onChange={(next) => setDraftEnergy(next)}
              size="lg"
            />

            <div className="flex items-center justify-between gap-2 pt-1">
              {canEditPopup ? (
                <button
                  type="button"
                  onClick={() => setDraftEnergy(undefined)}
                  className="text-xs font-semibold text-[#9E4F4F]"
                >
                  Empty
                </button>
              ) : (
                <span className="text-[11px] text-[#8A7865]">Read-only</span>
              )}
              <button
                type="button"
                onClick={() => {
                  if (canEditPopup) {
                    upsertDayEntry(batteryPopupDate, { energy: draftEnergy });
                  }
                  setBatteryPopupDate(null);
                }}
                className="rounded-xl bg-[#2F261E] px-4 py-1.5 text-xs font-bold text-[#FAF5EA]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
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
