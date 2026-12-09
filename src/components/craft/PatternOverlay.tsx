"use client";

import React, { useId } from "react";
import type { PatternId } from "@/types/journal";

/**
 * SVG pattern defs + rect fill overlay used inside painted day squares
 * so color-blind readers can distinguish moods and custom tracker options.
 */
export function PatternOverlay({
  pattern,
  uniqueId,
  x = 2,
  y = 2,
  width = 32,
  height = 32,
  rx = 4,
}: {
  pattern: PatternId;
  uniqueId: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rx?: number;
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
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="7"
              stroke="rgba(47,38,30,0.34)"
              strokeWidth="1.8"
            />
          </pattern>
        )}
        {pattern === "crosshatch" && (
          <pattern id={uniqueId} width="8" height="8" patternUnits="userSpaceOnUse">
            <path
              d="M0 0 L8 8 M8 0 L0 8"
              stroke="rgba(47,38,30,0.3)"
              strokeWidth="1.2"
            />
          </pattern>
        )}
        {pattern === "waves" && (
          <pattern id={uniqueId} width="12" height="8" patternUnits="userSpaceOnUse">
            <path
              d="M0 4 Q 3 1, 6 4 T 12 4"
              fill="none"
              stroke="rgba(47,38,30,0.36)"
              strokeWidth="1.4"
            />
          </pattern>
        )}
        {pattern === "grid" && (
          <pattern id={uniqueId} width="8" height="8" patternUnits="userSpaceOnUse">
            <path
              d="M 8 0 L 0 0 0 8"
              fill="none"
              stroke="rgba(47,38,30,0.32)"
              strokeWidth="1.15"
            />
          </pattern>
        )}
      </defs>
      <rect x={x} y={y} width={width} height={height} rx={rx} fill={`url(#${uniqueId})`} />
    </>
  );
}

/**
 * Compact color + pattern texture chip used in legend/brush pills.
 */
export function PatternSwatch({
  color,
  pattern = "solid",
  className = "w-3 h-3 rounded-[3px] shrink-0",
}: {
  color: string;
  pattern?: PatternId;
  className?: string;
}) {
  const reactId = useId();
  const safeId = `sw-${reactId.replace(/:/g, "")}`;

  return (
    <span
      style={{ backgroundColor: color }}
      className={`relative overflow-hidden inline-block ${className}`}
    >
      {pattern !== "solid" && (
        <svg
          viewBox="0 0 16 16"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <PatternOverlay
            pattern={pattern}
            uniqueId={safeId}
            x={0}
            y={0}
            width={16}
            height={16}
            rx={0}
          />
        </svg>
      )}
    </span>
  );
}
