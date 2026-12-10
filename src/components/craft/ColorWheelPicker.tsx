"use client";

import React, { useRef, useState } from "react";
import { PatternSwatch } from "@/components/craft/PatternOverlay";
import {
  clamp,
  hexToHsv,
  hsvToHex,
  normalizeHex,
  pointToWheelHs,
  wheelHsToPercent,
  type HsvColor,
} from "@/lib/colorWheel";
import type { PatternId } from "@/types/journal";

interface ColorWheelPickerProps {
  color: string;
  pattern?: PatternId;
  presets?: string[];
  onChange: (hex: string) => void;
  optionLabel?: string;
}

const WHEEL_GRADIENT =
  "conic-gradient(from 90deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)";
const SATURATION_OVERLAY =
  "radial-gradient(circle closest-side, #ffffff 0%, rgba(255, 255, 255, 0) 100%)";

export function ColorWheelPicker({
  color,
  pattern = "solid",
  presets = [],
  onChange,
  optionLabel = "option",
}: ColorWheelPickerProps) {
  const [internalHsv, setInternalHsv] = useState<HsvColor>(() => hexToHsv(color));
  const [hexDraft, setHexDraft] = useState<string | null>(null);

  const wheelRef = useRef<HTMLDivElement>(null);
  const valueTrackRef = useRef<HTMLDivElement>(null);
  const draggingWheelRef = useRef(false);
  const draggingValueRef = useRef(false);

  const normalizedProp = normalizeHex(color) ?? "#E69F00";
  const internalHex = hsvToHex(internalHsv.h, internalHsv.s, internalHsv.v);
  const hsv = internalHex === normalizedProp ? internalHsv : hexToHsv(normalizedProp);

  const commitHsv = (next: HsvColor) => {
    setInternalHsv(next);
    setHexDraft(null);
    onChange(hsvToHex(next.h, next.s, next.v));
  };

  const updateFromWheelPointer = (clientX: number, clientY: number) => {
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const radius = rect.width / 2;
    const dx = clientX - (rect.left + radius);
    const dy = clientY - (rect.top + radius);
    const { h, s } = pointToWheelHs(dx, dy, radius);
    commitHsv({ h, s, v: hsv.v < 0.08 ? 0.85 : hsv.v });
  };

  const updateFromValuePointer = (clientX: number) => {
    const el = valueTrackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    commitHsv({ ...hsv, v: ratio });
  };

  const { xPct, yPct } = wheelHsToPercent(hsv.h, hsv.s);
  const fullBrightHex = hsvToHex(hsv.h, hsv.s, 1);
  const darknessAlpha = Number((1 - hsv.v).toFixed(3));

  return (
    <div
      data-testid="color-wheel-picker"
      className="rounded-xl border border-[#E4D9C3] bg-[#FAF5EA] p-2.5 space-y-2.5"
    >
      <div className="flex items-center gap-3">
        {/* Interactive Circular Hue/Saturation Wheel */}
        <div
          ref={wheelRef}
          role="slider"
          aria-label={`Color wheel for ${optionLabel}`}
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={Math.round(hsv.h)}
          aria-valuetext={normalizedProp}
          tabIndex={0}
          onPointerDown={(e) => {
            e.preventDefault();
            draggingWheelRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateFromWheelPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!draggingWheelRef.current) return;
            updateFromWheelPointer(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            draggingWheelRef.current = false;
          }}
          onPointerCancel={() => {
            draggingWheelRef.current = false;
          }}
          className="relative w-[132px] h-[132px] rounded-full shrink-0 touch-none select-none cursor-crosshair overflow-hidden ring-1 ring-[#CBBBA0] shadow-inner"
          style={{ backgroundImage: WHEEL_GRADIENT }}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ backgroundImage: SATURATION_OVERLAY }}
          />
          {darknessAlpha > 0 && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ backgroundColor: `rgba(0, 0, 0, ${darknessAlpha})` }}
            />
          )}
          {/* Selected color puck */}
          <div
            className="absolute w-5 h-5 rounded-full border-2 border-white shadow-[0_1px_4px_rgba(0,0,0,0.5)] pointer-events-none -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${xPct}%`,
              top: `${yPct}%`,
              backgroundColor: normalizedProp,
            }}
          />
        </div>

        {/* Shade Slider + Live Preview + Hex Code */}
        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex items-center gap-2">
            <PatternSwatch
              color={normalizedProp}
              pattern={pattern}
              className="w-8 h-8 rounded-lg border border-[#CBBBA0] shrink-0"
            />
            <div className="flex-1 min-w-0">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#766859]">
                Hex Color
              </label>
              <input
                type="text"
                value={hexDraft ?? normalizedProp}
                maxLength={7}
                spellCheck={false}
                onChange={(e) => {
                  const val = e.target.value;
                  setHexDraft(val);
                  const valid = normalizeHex(val);
                  if (valid && val.trim().replace(/^#/, "").length === 6) {
                    setInternalHsv(hexToHsv(valid));
                    onChange(valid);
                  }
                }}
                onBlur={() => {
                  if (hexDraft !== null) {
                    const valid = normalizeHex(hexDraft);
                    if (valid) {
                      commitHsv(hexToHsv(valid));
                    } else {
                      setHexDraft(null);
                    }
                  }
                }}
                aria-label={`Hex code for ${optionLabel}`}
                className="w-full rounded-lg border border-[#D8CBB4] bg-[#FFFDF7] px-2 py-1 text-xs font-semibold font-mono-code text-[#2F261E] uppercase"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-[#766859]">
              <span>Brightness</span>
              <span>{Math.round(hsv.v * 100)}%</span>
            </div>
            <div
              ref={valueTrackRef}
              role="slider"
              aria-label={`Brightness for ${optionLabel}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(hsv.v * 100)}
              tabIndex={0}
              onPointerDown={(e) => {
                e.preventDefault();
                draggingValueRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateFromValuePointer(e.clientX);
              }}
              onPointerMove={(e) => {
                if (!draggingValueRef.current) return;
                updateFromValuePointer(e.clientX);
              }}
              onPointerUp={() => {
                draggingValueRef.current = false;
              }}
              onPointerCancel={() => {
                draggingValueRef.current = false;
              }}
              className="relative h-5 rounded-full touch-none select-none cursor-pointer border border-[#CBBBA0]"
              style={{
                background: `linear-gradient(to right, #000000, ${fullBrightHex})`,
              }}
            >
              <div
                className="absolute top-1/2 w-4 h-4 rounded-full border-2 border-white shadow-[0_1px_4px_rgba(0,0,0,0.45)] pointer-events-none -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${hsv.v * 100}%`,
                  backgroundColor: normalizedProp,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {presets.length > 0 && (
        <div className="space-y-1 pt-0.5 border-t border-[#E4D9C3]/80">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#8A7865]">
            Quick Swatches
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {presets.map((hex) => {
              const selected = normalizedProp === normalizeHex(hex);
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => commitHsv(hexToHsv(hex))}
                  aria-label={`Select color ${hex}`}
                  style={{ backgroundColor: hex }}
                  className={[
                    "w-6 h-6 rounded-full border transition",
                    selected
                      ? "border-[#2F261E] ring-2 ring-[#2F261E]/35 scale-105"
                      : "border-[#8D7B68]/40",
                  ].join(" ")}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
