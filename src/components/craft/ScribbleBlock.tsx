"use client";

import React, { useMemo } from "react";
import { MediaTypeIcon, WeatherIcon } from "@/components/craft/CraftIcons";
import type { DayEntry, MoodOption, PatternId } from "@/types/journal";

/**
 * Generates an organic hand-drawn zig-zag marker path inside a 36x36 viewBox,
 * seeded deterministically from the day's scribbleSeed.
 */
function buildScribblePath(seed: number): string {
  const j = (offset: number) => (((seed * (offset + 7) * 9301 + 49297) % 233280) / 233280 - 0.5) * 3.4;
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
  const seed = entry?.scribbleSeed ?? dateKey.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const scribblePath = useMemo(() => buildScribblePath(seed), [seed]);
  const patternUid = `pat-${dateKey}-${size}`;

  const hasMood = Boolean(mood);
  const weather = showWeatherLayer ? entry?.weather : undefined;
  const media = showMediaLayer ? entry?.media : undefined;
  const energy = showEnergyDot ? entry?.energy : undefined;
  const focus = entry?.focus;

  return (
    <button
      type="button"
      data-date-key={dateKey}
      onClick={onClick}
      aria-label={`${dateKey}${mood ? `, mood ${mood.label}` : ""}${weather ? `, weather ${weather}` : ""}`}
      className={[
        "group relative w-full h-full rounded-[4px] border transition-transform active:scale-95 select-none overflow-hidden",
        hasMood
          ? "border-[#5D4C3B]/40"
          : "border-[#CBBFA8]/70 bg-[#FFFDF8]/70 hover:border-[#8D7B68]",
        isToday ? "ring-2 ring-[#C85A32] ring-offset-1 ring-offset-[#FAF5EA]" : "",
      ].join(" ")}
    >
      {/* Scribbled Marker Fill SVG */}
      {mood && (
        <svg
          viewBox="0 0 36 36"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {/* Soft paper bleed wash */}
          <rect
            x="1.5"
            y="1.5"
            width="33"
            height="33"
            rx="4"
            fill={mood.color}
            fillOpacity="0.32"
          />
          {/* Uneven marker scribble strokes */}
          <path
            key={justScribbledTimestamp ?? "static"}
            d={scribblePath}
            fill="none"
            stroke={mood.color}
            strokeWidth="8.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.92"
            className={justScribbledTimestamp ? "animate-scribble" : ""}
          />
          {patternMode && <PatternOverlay pattern={mood.pattern} uniqueId={patternUid} />}
        </svg>
      )}

      {/* Optional day number in month spread */}
      {dayNumberLabel !== undefined && (
        <span
          className={[
            "absolute top-0.5 left-1 text-[10px] leading-none font-bold pointer-events-none z-10",
            hasMood ? "text-[#241C14]/85 drop-shadow-[0_1px_0_rgba(255,255,255,0.65)]" : "text-[#7A6B5D]",
          ].join(" ")}
        >
          {dayNumberLabel}
        </span>
      )}

      {/* Top-right: Weather micro-icon */}
      {weather && (
        <span
          className={[
            "absolute pointer-events-none z-10 text-[#231B14]/85 drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]",
            size === "compact" ? "top-[1px] right-[1px]" : "top-1 right-1",
          ].join(" ")}
        >
          <WeatherIcon
            weather={weather}
            className={size === "compact" ? "w-2.5 h-2.5" : "w-3.5 h-3.5"}
            strokeWidth={2.3}
          />
        </span>
      )}

      {/* Bottom-left: Media micro-icon */}
      {media && (
        <span
          className={[
            "absolute pointer-events-none z-10 text-[#231B14]/85 drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]",
            size === "compact" ? "bottom-[1px] left-[1px]" : "bottom-1 left-1",
          ].join(" ")}
        >
          <MediaTypeIcon
            type={media.type}
            className={size === "compact" ? "w-2.5 h-2.5" : "w-3.5 h-3.5"}
            strokeWidth={2.3}
          />
        </span>
      )}

      {/* Bottom-right: Energy or Focus marker dot */}
      {(energy || (focus && focus !== "rest")) && (
        <span
          className={[
            "absolute pointer-events-none z-10 rounded-full border border-[#FAF5EA]/80",
            size === "compact" ? "bottom-[2px] right-[2px] w-1.5 h-1.5" : "bottom-1.5 right-1.5 w-2 h-2",
            focus === "done"
              ? "bg-[#2F5D50]"
              : energy && energy >= 4
                ? "bg-[#D97724]"
                : "bg-[#4A3B2F]/75",
          ].join(" ")}
        />
      )}

      {/* Month spread highlight word snippet */}
      {size === "month" && entry?.highlightWord && (
        <span className="absolute inset-x-1 top-1/2 -translate-y-1/2 text-center font-hand text-[12px] leading-tight font-bold text-[#241C14] truncate pointer-events-none z-10 drop-shadow-[0_1px_0_rgba(255,255,255,0.75)]">
          {entry.highlightWord}
        </span>
      )}
    </button>
  );
}
