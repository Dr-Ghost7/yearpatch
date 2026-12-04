"use client";

import React, { useMemo } from "react";
import { MediaTypeIcon, WeatherIcon } from "@/components/craft/CraftIcons";
import type { DayEntry, HandStroke, MoodOption, PatternId } from "@/types/journal";

function buildScribblePath(seed: number): string {
  const j = (offset: number) =>
    (((seed * (offset + 7) * 9301 + 49297) % 233280) / 233280 - 0.5) * 3.2;
  const points = [
    [4 + j(1), 7 + j(2)],
    [31 + j(3), 5 + j(4)],
    [5 + j(5), 14 + j(6)],
    [32 + j(7), 13 + j(8)],
    [4 + j(9), 22 + j(10)],
    [31 + j(11), 21 + j(12)],
    [5 + j(13), 30 + j(14)],
    [31 + j(15), 29 + j(16)],
  ];

  return points
    .map(([x, y], index) => `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ");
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

function PatternOverlay({
  pattern,
  uniqueId,
}: {
  pattern: PatternId;
  uniqueId: string;
}) {
  if (pattern === "solid") return null;

  return (
    <>
      <defs>
        {pattern === "dots" && (
          <pattern id={uniqueId} width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="3" cy="3" r="1.4" fill="rgba(47,38,30,0.34)" />
          </pattern>
        )}
        {pattern === "diagonal" && (
          <pattern
            id={uniqueId}
            width="7"
            height="7"
            patternTransform="rotate(35)"
            patternUnits="userSpaceOnUse"
          >
            <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(47,38,30,0.32)" strokeWidth="1.8" />
          </pattern>
        )}
        {pattern === "crosshatch" && (
          <pattern id={uniqueId} width="8" height="8" patternUnits="userSpaceOnUse">
            <path
              d="M0 0 L8 8 M8 0 L0 8"
              stroke="rgba(47,38,30,0.28)"
              strokeWidth="1.15"
            />
          </pattern>
        )}
        {pattern === "waves" && (
          <pattern id={uniqueId} width="12" height="8" patternUnits="userSpaceOnUse">
            <path
              d="M0 4 Q 3 1, 6 4 T 12 4"
              fill="none"
              stroke="rgba(47,38,30,0.34)"
              strokeWidth="1.35"
            />
          </pattern>
        )}
        {pattern === "grid" && (
          <pattern id={uniqueId} width="8" height="8" patternUnits="userSpaceOnUse">
            <path
              d="M 8 0 L 0 0 0 8"
              fill="none"
              stroke="rgba(47,38,30,0.3)"
              strokeWidth="1.1"
            />
          </pattern>
        )}
      </defs>
      <rect x="2" y="2" width="32" height="32" rx="4" fill={`url(#${uniqueId})`} />
    </>
  );
}

interface ScribbleBlockProps {
  dateKey: string;
  entry?: DayEntry;
  mood?: MoodOption;
  moodMap?: Map<string, MoodOption>;
  liveStroke?: HandStroke;
  patternMode: boolean;
  isToday?: boolean;
  justScribbledTimestamp?: number;
  size?: "compact" | "month";
  dayNumberLabel?: number;
  showWeatherLayer?: boolean;
  showMediaLayer?: boolean;
  showEnergyDot?: boolean;
  onClick?: () => void;
}

export function ScribbleBlock({
  dateKey,
  entry,
  mood,
  moodMap,
  liveStroke,
  patternMode,
  isToday = false,
  justScribbledTimestamp,
  size = "compact",
  dayNumberLabel,
  showWeatherLayer = true,
  showMediaLayer = true,
  showEnergyDot = true,
  onClick,
}: ScribbleBlockProps) {
  const seed =
    entry?.scribbleSeed ?? dateKey.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const scribblePath = useMemo(() => buildScribblePath(seed), [seed]);
  const patternUid = `pat-${dateKey}-${size}`;

  const savedStrokes = entry?.strokes ?? [];
  const allStrokes = liveStroke ? [...savedStrokes, liveStroke] : savedStrokes;
  const hasHandStrokes = allStrokes.length > 0;
  const effectiveMood =
    mood ??
    (liveStroke && moodMap ? moodMap.get(liveStroke.moodId) : undefined);

  const hasPaint = hasHandStrokes || Boolean(effectiveMood);
  const weather = showWeatherLayer ? entry?.weather : undefined;
  const media = showMediaLayer ? entry?.media : undefined;
  const hasDot = Boolean(
    (showEnergyDot && (entry?.energy || (entry?.focus && entry.focus !== "rest"))) ||
      entry?.highlightWord
  );

  return (
    <button
      type="button"
      data-date-key={dateKey}
      onClick={onClick}
      aria-label={`${dateKey}${effectiveMood ? `, ${effectiveMood.label}` : ""}${weather ? `, ${weather}` : ""}`}
      className={[
        "group relative w-full h-full rounded-[3px] border transition-transform select-none overflow-hidden",
        hasPaint
          ? "border-[#5D4C3B]/45"
          : "border-[#CBBFA8]/75 bg-[#FFFDF8]/80 hover:border-[#8D7B68]",
        isToday ? "ring-[1.5px] ring-[#C85A32] ring-offset-1 ring-offset-[#FAF5EA]" : "",
      ].join(" ")}
    >
      {/* Hand-Painted Freehand Strokes OR Scribble Fill */}
      {hasPaint && (
        <svg
          viewBox="0 0 36 36"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {hasHandStrokes ? (
            allStrokes.map((st, idx) => {
              const strokeColor =
                moodMap?.get(st.moodId)?.color ?? effectiveMood?.color ?? "#F4A261";
              return (
                <path
                  key={idx}
                  d={pointsToSvgPath(st.points)}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="8.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeOpacity="0.88"
                />
              );
            })
          ) : (
            effectiveMood && (
              <>
                <rect
                  x="1.5"
                  y="1.5"
                  width="33"
                  height="33"
                  rx="4"
                  fill={effectiveMood.color}
                  fillOpacity="0.32"
                />
                <path
                  key={justScribbledTimestamp ?? "static"}
                  d={scribblePath}
                  fill="none"
                  stroke={effectiveMood.color}
                  strokeWidth="8.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeOpacity="0.92"
                  className={justScribbledTimestamp ? "animate-scribble" : ""}
                />
              </>
            )
          )}
          {patternMode && effectiveMood && (
            <PatternOverlay pattern={effectiveMood.pattern} uniqueId={patternUid} />
          )}
        </svg>
      )}

      {/* Compact Year Grid cell */}
      {size === "compact" ? (
        <>
          {weather && (
            <span className="absolute top-[1px] right-[1px] pointer-events-none z-10 text-[#231B14]/80">
              <WeatherIcon weather={weather} className="w-2 h-2" strokeWidth={2.4} />
            </span>
          )}
          {media && (
            <span className="absolute bottom-[1px] left-[1px] w-1.5 h-1.5 rounded-full bg-[#2F261E]/75 pointer-events-none z-10" />
          )}
        </>
      ) : (
        /* Month spread cell */
        <>
          {dayNumberLabel !== undefined && (
            <span
              className={[
                "absolute top-0.5 left-1 text-[10px] leading-none font-bold pointer-events-none z-10",
                hasPaint
                  ? "text-[#241C14]/90 drop-shadow-[0_1px_0_rgba(255,255,255,0.7)]"
                  : "text-[#7A6B5D]",
              ].join(" ")}
            >
              {dayNumberLabel}
            </span>
          )}
          {weather && (
            <span className="absolute top-0.5 right-0.5 pointer-events-none z-10 text-[#231B14]/85 drop-shadow-[0_1px_0_rgba(255,255,255,0.65)]">
              <WeatherIcon weather={weather} className="w-3 h-3" strokeWidth={2.2} />
            </span>
          )}
          {media && (
            <span className="absolute bottom-0.5 left-0.5 pointer-events-none z-10 text-[#231B14]/85 drop-shadow-[0_1px_0_rgba(255,255,255,0.65)]">
              <MediaTypeIcon type={media.type} className="w-3 h-3" strokeWidth={2.2} />
            </span>
          )}
          {hasDot && (
            <span
              className={[
                "absolute bottom-1 right-1 pointer-events-none z-10 w-1.5 h-1.5 rounded-full border border-[#FAF5EA]/80",
                entry?.focus === "done"
                  ? "bg-[#2F5D50]"
                  : entry?.energy && entry.energy >= 4
                    ? "bg-[#D97724]"
                    : "bg-[#4A3B2F]/75",
              ].join(" ")}
            />
          )}
        </>
      )}
    </button>
  );
}
