"use client";

import React, { useEffect, useRef, useState } from "react";
import { Delete, Lock, ShieldCheck, X } from "lucide-react";
import type { LockShape } from "@/types/journal";

interface ShapeMeta {
  id: LockShape;
  label: string;
  lightColor: string;
  darkColor: string;
  lightBg: string;
  darkBg: string;
}

const LOCK_SHAPES: ShapeMeta[] = [
  {
    id: "star",
    label: "Star",
    lightColor: "#D9821E",
    darkColor: "#F6C86E",
    lightBg: "rgba(217, 130, 30, 0.12)",
    darkBg: "rgba(246, 200, 110, 0.14)",
  },
  {
    id: "heart",
    label: "Heart",
    lightColor: "#C84B6B",
    darkColor: "#EA859B",
    lightBg: "rgba(200, 75, 107, 0.12)",
    darkBg: "rgba(234, 133, 155, 0.14)",
  },
  {
    id: "triangle",
    label: "Triangle",
    lightColor: "#3D7F6E",
    darkColor: "#7CC6B2",
    lightBg: "rgba(61, 127, 110, 0.12)",
    darkBg: "rgba(124, 198, 178, 0.14)",
  },
];

const SHAPE_BY_ID: Record<LockShape, ShapeMeta> = {
  star: LOCK_SHAPES[0],
  heart: LOCK_SHAPES[1],
  triangle: LOCK_SHAPES[2],
};

export function ShapeGlyph({
  shape,
  isDark = false,
  className = "w-7 h-7",
}: {
  shape: LockShape;
  isDark?: boolean;
  className?: string;
}) {
  const meta = SHAPE_BY_ID[shape];
  const color = isDark ? meta.darkColor : meta.lightColor;

  if (shape === "star") {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M12 2.6l2.78 5.64 6.22.9-4.5 4.39 1.06 6.2L12 16.8l-5.56 2.93 1.06-6.2-4.5-4.39 6.22-.9L12 2.6z"
          fill={color}
          stroke={color}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (shape === "heart") {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M12 20.4s-7.4-4.55-9.2-9.25C1.55 7.85 3.85 4.3 7.35 4.3c2.05 0 3.65 1.1 4.65 2.55 1-1.45 2.6-2.55 4.65-2.55 3.5 0 5.8 3.55 4.55 6.85C19.4 15.85 12 20.4 12 20.4z"
          fill={color}
          stroke={color}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 3.8L20.6 19.2H3.4L12 3.8z"
        fill={color}
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface ShapeLockModalProps {
  open: boolean;
  mode: "setup" | "unlock";
  isDark: boolean;
  hasExistingLock?: boolean;
  expectedPattern?: LockShape[];
  onClose: () => void;
  onSavePattern?: (pattern: LockShape[]) => void;
  onUnlockSuccess?: () => void;
}

export function ShapeLockModal({
  open,
  mode,
  isDark,
  hasExistingLock = false,
  expectedPattern,
  onClose,
  onSavePattern,
  onUnlockSuccess,
}: ShapeLockModalProps) {
  const [presses, setPresses] = useState<LockShape[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  if (!open) return null;

  const clearPendingTimer = () => {
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  };

  const handlePressShape = (shape: LockShape) => {
    clearPendingTimer();
    setErrorMsg(null);

    if (mode === "setup") {
      if (presses.length >= 3) return;
      setPresses((prev) => [...prev, shape]);
      return;
    }

    // Unlock mode: auto-check on the 3rd press
    const next = presses.length >= 3 ? [shape] : [...presses, shape];
    setPresses(next);

    if (next.length === 3) {
      const matches =
        Boolean(expectedPattern) &&
        expectedPattern!.length === 3 &&
        expectedPattern!.every((s, idx) => s === next[idx]);

      if (matches) {
        setPresses([]);
        setErrorMsg(null);
        onUnlockSuccess?.();
      } else {
        setErrorMsg("Wrong combination — try again");
        resetTimerRef.current = setTimeout(() => {
          setPresses([]);
          resetTimerRef.current = null;
        }, 480);
      }
    }
  };

  const handleUndo = () => {
    clearPendingTimer();
    setErrorMsg(null);
    setPresses((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    clearPendingTimer();
    setErrorMsg(null);
    setPresses([]);
  };

  const handleSave = () => {
    if (presses.length !== 3) return;
    onSavePattern?.(presses);
    setPresses([]);
    setErrorMsg(null);
  };

  const cardSurface = isDark
    ? "border-[#463D34] bg-[#25211D] text-[#E8DFD1]"
    : "border-[#CBBBA0] bg-[#FAF5EA] text-[#2F261E]";
  const mutedText = isDark ? "text-[#A69A8A]" : "text-[#766859]";
  const slotBase = isDark
    ? "border-[#463D34] bg-[#1C1916]"
    : "border-[#D8CBB4] bg-[#FFFDF8]";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === "setup" ? "Set diary shape lock" : "Unlock diary"}
      className={[
        "absolute inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-[3px]",
        isDark ? "bg-[#0D0B09]/75" : "bg-[#1F1811]/50",
      ].join(" ")}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={[
          "w-full max-w-[332px] rounded-2xl border-2 p-4 shadow-2xl space-y-3.5",
          cardSurface,
        ].join(" ")}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={[
                "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                isDark ? "bg-[#322C26] text-[#F6C86E]" : "bg-[#EFE5D2] text-[#2F261E]",
              ].join(" ")}
            >
              {mode === "setup" ? (
                <ShieldCheck className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
            </span>
            <div>
              <h3 className="font-hand text-2xl font-bold leading-none">
                {mode === "setup"
                  ? hasExistingLock
                    ? "Change Shape Lock"
                    : "Set Shape Lock"
                  : "Unlock Diary"}
              </h3>
              <p className={`text-[11px] leading-snug mt-0.5 ${mutedText}`}>
                {mode === "setup"
                  ? "Pick any 3 presses. Needed every time you open your diary."
                  : "Press your 3-shape combination to open."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lock dialog"
            className={[
              "w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition",
              isDark
                ? "bg-[#322C26] text-[#E8DFD1] hover:bg-[#463D34]"
                : "bg-[#EFE5D2] text-[#2F261E] hover:bg-[#E4D9C3]",
            ].join(" ")}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Combination Slots */}
        <div className="flex items-center justify-center gap-3 py-1">
          {[0, 1, 2].map((slotIdx) => {
            const shape = presses[slotIdx];
            const isError = Boolean(errorMsg);
            return (
              <div
                key={slotIdx}
                data-testid={`lock-slot-${slotIdx}`}
                className={[
                  "w-14 h-14 rounded-xl border-2 flex items-center justify-center transition-all",
                  isError
                    ? isDark
                      ? "border-[#E07A8B] bg-[#3A2227]"
                      : "border-[#C84B6B] bg-[#FCEAEA]"
                    : shape
                      ? isDark
                        ? "border-[#A69A8A] bg-[#322C26]"
                        : "border-[#2F261E] bg-[#FFFDF8]"
                      : `${slotBase} border-dashed`,
                ].join(" ")}
              >
                {shape ? (
                  <ShapeGlyph shape={shape} isDark={isDark} className="w-8 h-8" />
                ) : (
                  <span
                    className={[
                      "text-xs font-bold",
                      isDark ? "text-[#6D6256]" : "text-[#BBA993]",
                    ].join(" ")}
                  >
                    {slotIdx + 1}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {errorMsg && (
          <p
            role="alert"
            className={[
              "text-center text-xs font-bold",
              isDark ? "text-[#EA859B]" : "text-[#B83B5E]",
            ].join(" ")}
          >
            {errorMsg}
          </p>
        )}

        {mode === "setup" && presses.length === 3 && (
          <p
            className={[
              "rounded-xl px-2.5 py-1.5 text-center text-[11px] font-semibold",
              isDark
                ? "bg-[#322C26] text-[#F6C86E]"
                : "bg-[#EFE5D2] text-[#4D3F32]",
            ].join(" ")}
          >
            Remember these 3 presses — your browser will never save them.
          </p>
        )}

        {/* 3 Distinct Shape Buttons: Star, Heart, Triangle */}
        <div className="grid grid-cols-3 gap-2.5">
          {LOCK_SHAPES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handlePressShape(item.id)}
              aria-label={`Press ${item.label}`}
              style={{
                backgroundColor: isDark ? item.darkBg : item.lightBg,
                borderColor: isDark ? `${item.darkColor}66` : `${item.lightColor}55`,
              }}
              className="rounded-2xl border-2 py-3 px-2 flex flex-col items-center justify-center gap-1 active:scale-95 hover:brightness-105 transition select-none"
            >
              <ShapeGlyph shape={item.id} isDark={isDark} className="w-8 h-8" />
              <span
                className={[
                  "text-[11px] font-bold",
                  isDark ? "text-[#E8DFD1]" : "text-[#2F261E]",
                ].join(" ")}
              >
                {item.label}
              </span>
            </button>
          ))}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={presses.length > 0 ? handleUndo : onClose}
            className={[
              "inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition",
              isDark
                ? "border-[#463D34] bg-[#1C1916] text-[#E8DFD1] hover:bg-[#322C26]"
                : "border-[#D8CBB4] bg-[#FFFDF8] text-[#5A4C3E] hover:bg-[#EFE5D2]",
            ].join(" ")}
          >
            {presses.length > 0 ? (
              <>
                <Delete className="w-3.5 h-3.5" />
                Back
              </>
            ) : (
              "Cancel"
            )}
          </button>

          {mode === "setup" ? (
            <div className="flex items-center gap-1.5">
              {presses.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  className={[
                    "rounded-xl px-3 py-2 text-xs font-semibold transition",
                    isDark
                      ? "text-[#A69A8A] hover:bg-[#322C26]"
                      : "text-[#766859] hover:bg-[#EFE5D2]",
                  ].join(" ")}
                >
                  Redo
                </button>
              )}
              <button
                type="button"
                disabled={presses.length !== 3}
                onClick={handleSave}
                className={[
                  "rounded-xl px-4 py-2 text-xs font-bold transition",
                  presses.length === 3
                    ? isDark
                      ? "bg-[#F6C86E] text-[#1C1916] hover:brightness-105"
                      : "bg-[#2F261E] text-[#FAF5EA] hover:bg-[#43372C]"
                    : isDark
                      ? "bg-[#322C26] text-[#6D6256] cursor-not-allowed"
                      : "bg-[#E4D9C3] text-[#9A8A78] cursor-not-allowed",
                ].join(" ")}
              >
                Save Lock
              </button>
            </div>
          ) : (
            presses.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className={[
                  "rounded-xl px-3 py-2 text-xs font-semibold transition",
                  isDark
                    ? "text-[#A69A8A] hover:bg-[#322C26]"
                    : "text-[#766859] hover:bg-[#EFE5D2]",
                ].join(" ")}
              >
                Clear
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
