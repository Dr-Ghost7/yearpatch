"use client";

import React from "react";
import type { EnergyLevel } from "@/types/journal";

const SEGMENT_COLORS = ["#D97757", "#E49A5A", "#E3BA58", "#8AB17D", "#5E9B76"] as const;
const LEVEL_LABELS = ["Empty", "Very Low", "Low", "Okay", "Good", "Charged"] as const;

interface InteractiveBatteryProps {
  value?: EnergyLevel;
  onChange: (next: EnergyLevel | undefined) => void;
  size?: "md" | "lg";
  disabled?: boolean;
}

/**
 * Single tactile 5-part battery where clicking a bar fills 1..bar,
 * and clicking the current top bar deselects it (down to empty).
 */
export function InteractiveBattery({
  value,
  onChange,
  size = "lg",
  disabled = false,
}: InteractiveBatteryProps) {
  const level = value ?? 0;

  const handleBarClick = (bar: EnergyLevel) => {
    if (disabled) return;
    if (level === bar) {
      const lowered = bar - 1;
      onChange(lowered >= 1 ? (lowered as EnergyLevel) : undefined);
    } else {
      onChange(bar);
    }
  };

  const isLarge = size === "lg";

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center">
        {/* Battery Body */}
        <div
          className={[
            "flex items-center gap-1.5 rounded-2xl border-2 border-[#2F261E] bg-[#FFFDF7] p-1.5 shadow-inner",
            isLarge ? "h-16 w-56" : "h-11 w-44",
          ].join(" ")}
        >
          {([1, 2, 3, 4, 5] as EnergyLevel[]).map((bar) => {
            const filled = level >= bar;
            const barColor = SEGMENT_COLORS[bar - 1];
            return (
              <button
                key={bar}
                type="button"
                disabled={disabled}
                onClick={() => handleBarClick(bar)}
                aria-label={`Energy level ${bar} of 5${filled ? ", filled" : ", empty"}`}
                style={{
                  backgroundColor: filled ? barColor : "transparent",
                }}
                className={[
                  "flex-1 h-full rounded-lg border transition-all",
                  disabled ? "cursor-default opacity-85" : "active:scale-95",
                  filled
                    ? "border-[#2F261E]/25 shadow-xs"
                    : "border-dashed border-[#CBBBA0] hover:border-[#8D7B68] bg-[#FAF5EA]/60",
                ].join(" ")}
              />
            );
          })}
        </div>
        {/* Positive Battery Terminal Nub */}
        <div
          className={[
            "rounded-r-md bg-[#2F261E]",
            isLarge ? "w-2.5 h-7" : "w-2 h-5",
          ].join(" ")}
        />
      </div>

      <div className="flex items-center gap-2 text-xs font-semibold text-[#5A4C3E]">
        <span className="font-mono-code">{level}/5</span>
        <span>•</span>
        <span>{LEVEL_LABELS[level]}</span>
      </div>
    </div>
  );
}
