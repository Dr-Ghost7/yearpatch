"use client";

import React, { useRef, useState } from "react";
import { BookOpen, Pen, RotateCcw, Sticker } from "lucide-react";
import { DecorationDrawer, DecorationLayer } from "@/components/craft/DecorationLayer";
import { useJournalStore } from "@/store/useJournalStore";
import type { CoverThemeId } from "@/types/journal";

const LIGHT_COVER_THEMES: Record<
  CoverThemeId,
  { label: string; bg: string; spine: string; band: string; swatch: string }
> = {
  kraft: {
    label: "Kraft",
    bg: "#E6D7BE",
    spine: "#C8B493",
    band: "#3C3127",
    swatch: "#D7C09B",
  },
  sage: {
    label: "Sage",
    bg: "#CFDEC9",
    spine: "#AEC4A5",
    band: "#324531",
    swatch: "#8AB17D",
  },
  rose: {
    label: "Rose",
    bg: "#EBD2D4",
    spine: "#D1ACB0",
    band: "#5B3238",
    swatch: "#E07A8B",
  },
  navy: {
    label: "Slate",
    bg: "#CDD8E4",
    spine: "#AABBC9",
    band: "#273445",
    swatch: "#6C8EAD",
  },
};

const DARK_COVER_THEMES: Record<
  CoverThemeId,
  { label: string; bg: string; spine: string; band: string; swatch: string }
> = {
  kraft: {
    label: "Kraft",
    bg: "#342C24",
    spine: "#241E18",
    band: "#181410",
    swatch: "#9E8462",
  },
  sage: {
    label: "Sage",
    bg: "#263226",
    spine: "#1B241B",
    band: "#141B14",
    swatch: "#6D9461",
  },
  rose: {
    label: "Rose",
    bg: "#38272A",
    spine: "#281B1E",
    band: "#1A1214",
    swatch: "#B36270",
  },
  navy: {
    label: "Slate",
    bg: "#252F3A",
    spine: "#1A222B",
    band: "#12171D",
    swatch: "#597996",
  },
};

function pointsToSvgPath(points: [number, number][]): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    const [x, y] = points[0];
    return `M ${x} ${y} L ${(x + 0.2).toFixed(1)} ${(y + 0.2).toFixed(1)}`;
  }
  return points.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
}

/**
 * Interactive private hardcover shown on initial load.
 * Uses floating bottom Stickers tray so the bookplate never nudges upward
 * and the bottom area remains reachable when the tray is hidden.
 */
export function NotebookCoverOverlay() {
  const isCoverClosed = useJournalStore((s) => s.isCoverClosed);
  const openCover = useJournalStore((s) => s.openCover);
  const settings = useJournalStore((s) => s.settings);
  const updateSettings = useJournalStore((s) => s.updateSettings);

  const [opening, setOpening] = useState(false);
  const [decorateMode, setDecorateMode] = useState(false);
  const [doodleMode, setDoodleMode] = useState(false);
  const [liveStroke, setLiveStroke] = useState<[number, number][] | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const strokeRef = useRef<[number, number][]>([]);
  const drawingRef = useRef(false);

  if (!isCoverClosed && !opening) return null;

  const isDark = settings.themeMode === "dark";
  const activeThemeId: CoverThemeId = settings.coverTheme ?? "kraft";
  const theme = isDark ? DARK_COVER_THEMES[activeThemeId] : LIGHT_COVER_THEMES[activeThemeId];
  const savedStrokes = settings.coverDoodle ?? [];
  const doodleStrokeColor = isDark ? "#EDE3D2" : "#2F261E";

  const handleOpen = () => {
    if (opening) return;
    setDecorateMode(false);
    setDoodleMode(false);
    setOpening(true);
    setTimeout(() => {
      openCover();
      setOpening(false);
    }, 420);
  };

  const getSvgPoint = (clientX: number, clientY: number): [number, number] | null => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = Math.min(198, Math.max(2, ((clientX - rect.left) / rect.width) * 200));
    const y = Math.min(78, Math.max(2, ((clientY - rect.top) / rect.height) * 80));
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  };

  const finishDoodle = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const pts = strokeRef.current;
    strokeRef.current = [];
    setLiveStroke(null);
    if (pts.length > 0) {
      updateSettings({ coverDoodle: [...savedStrokes.slice(-19), pts] });
    }
  };

  return (
    <div
      style={{ backgroundColor: theme.bg }}
      className={[
        "absolute inset-0 z-40 w-full h-full flex flex-col justify-between p-4 pl-7 select-none overflow-hidden",
        "bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.16),transparent_60%)]",
        opening ? "animate-cover-open pointer-events-none" : "",
      ].join(" ")}
    >
      {/* Left cloth spine shadow */}
      <div
        style={{
          background: `linear-gradient(to right, ${theme.spine}, transparent)`,
        }}
        className="absolute left-0 top-0 bottom-0 w-5 border-r border-[#2F261E]/15 pointer-events-none"
      />

      {/* Vertical elastic notebook band on right */}
      <div
        style={{ backgroundColor: theme.band }}
        className="absolute right-5 top-0 bottom-0 w-3 shadow-inner opacity-90 pointer-events-none"
      />

      {/* Working Washi & Sticker layer on the Cover */}
      <DecorationLayer pageKey="cover" decorateMode={decorateMode} />

      {/* Top Interactive Controls */}
      <div className="relative z-30 flex items-center justify-between gap-2 pr-5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setDoodleMode((v) => !v);
              setDecorateMode(false);
            }}
            className={[
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition shadow-xs",
              doodleMode
                ? "bg-[#2F261E] text-[#FAF5EA]"
                : "bg-[#FAF5EA]/90 text-[#4D3F32] hover:bg-[#FAF5EA]",
            ].join(" ")}
          >
            <Pen className="w-3 h-3" />
            {doodleMode ? "Done Drawing" : "Doodle"}
          </button>

          <button
            type="button"
            onClick={() => {
              setDecorateMode((v) => !v);
              setDoodleMode(false);
            }}
            className={[
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition shadow-xs",
              decorateMode
                ? "bg-[#C85A32] text-[#FAF5EA]"
                : "bg-[#FAF5EA]/90 text-[#4D3F32] hover:bg-[#FAF5EA]",
            ].join(" ")}
          >
            <Sticker className="w-3 h-3" />
            {decorateMode ? "Done" : "Stickers"}
          </button>
        </div>

        {savedStrokes.length > 0 && (
          <button
            type="button"
            onClick={() => updateSettings({ coverDoodle: [] })}
            aria-label="Clear cover doodle"
            className="inline-flex items-center gap-1 rounded-full bg-[#FAF5EA]/90 px-2 py-1 text-[10px] font-semibold text-[#6B5B4B] hover:bg-[#FAF5EA]"
          >
            <RotateCcw className="w-3 h-3" />
            Clear ink
          </button>
        )}
      </div>

      {/* Centered Bookplate (stays fixed in place — never nudged when sticker tray opens) */}
      <div className="relative z-10 my-auto mx-auto w-full max-w-[270px] rounded-xl border-2 border-[#CBBBA0] bg-[#FAF5EA] px-5 py-5 shadow-[0_10px_28px_rgba(47,38,30,0.16)] text-center space-y-2">
        <div className="absolute inset-2 rounded-lg border border-dashed border-[#DFD2BA] pointer-events-none" />

        <p className="relative text-[10px] uppercase tracking-[0.22em] font-bold text-[#8A7865]">
          Year in Pixels
        </p>
        <h1 className="relative font-hand text-5xl font-bold text-[#2F261E] leading-none">
          {settings.title}
        </h1>
        <p className="relative font-hand text-xl text-[#766859]">
          {settings.ownerName} • {settings.activeYear}
        </p>

        {/* Interactive Freehand Doodle Box on the Cover */}
        <div className="relative pt-1">
          <svg
            ref={svgRef}
            viewBox="0 0 200 80"
            onPointerDown={(e) => {
              if (!doodleMode) return;
              const pt = getSvgPoint(e.clientX, e.clientY);
              if (!pt) return;
              drawingRef.current = true;
              strokeRef.current = [pt];
              setLiveStroke([pt]);
            }}
            onPointerMove={(e) => {
              if (!doodleMode || !drawingRef.current) return;
              const pt = getSvgPoint(e.clientX, e.clientY);
              if (!pt) return;
              const prev = strokeRef.current[strokeRef.current.length - 1];
              if (prev) {
                const dx = pt[0] - prev[0];
                const dy = pt[1] - prev[1];
                if (dx * dx + dy * dy < 3) return;
              }
              const next = [...strokeRef.current, pt];
              strokeRef.current = next;
              setLiveStroke(next);
            }}
            onPointerUp={finishDoodle}
            onPointerCancel={finishDoodle}
            onPointerLeave={finishDoodle}
            className={[
              "w-full h-16 rounded-lg border border-dashed transition",
              doodleMode
                ? "border-[#C85A32] bg-[#FFFDF8] touch-none cursor-crosshair"
                : "border-[#E4D9C3] bg-[#FFFDF8]/60",
            ].join(" ")}
          >
            {savedStrokes.length === 0 && !liveStroke && (
              <text
                x="100"
                y="44"
                textAnchor="middle"
                style={{ fill: isDark ? "#A69A8A" : "#9A8A78" }}
                className="text-[10px] font-medium"
              >
                {doodleMode ? "Draw a doodle here..." : "Tap Doodle above to sketch"}
              </text>
            )}
            {savedStrokes.map((pts, idx) => (
              <path
                key={idx}
                d={pointsToSvgPath(pts)}
                fill="none"
                stroke={doodleStrokeColor}
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {liveStroke && (
              <path
                d={pointsToSvgPath(liveStroke)}
                fill="none"
                stroke="#C85A32"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>
        </div>

        <div className="relative pt-1">
          <button
            type="button"
            onClick={handleOpen}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#2F261E] px-5 py-2 text-xs font-bold text-[#FAF5EA] shadow-sm hover:bg-[#43372C] active:scale-95 transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Open Diary
          </button>
        </div>
      </div>

      {/* Bottom Cover Theme Color Swatches + Private Badge (always clear of elastic band) */}
      <div className="relative z-10 flex items-center justify-between gap-2 pr-6">
        <div className="flex items-center gap-1.5 rounded-full bg-[#FAF5EA]/90 px-2.5 py-1">
          <span className="text-[10px] font-semibold text-[#6B5B4B]">Cover:</span>
          {(Object.keys(LIGHT_COVER_THEMES) as CoverThemeId[]).map((id) => {
            const swatchColor = isDark
              ? DARK_COVER_THEMES[id].swatch
              : LIGHT_COVER_THEMES[id].swatch;
            return (
              <button
                key={id}
                type="button"
                onClick={() => updateSettings({ coverTheme: id })}
                aria-label={`${LIGHT_COVER_THEMES[id].label} cover`}
                style={{ backgroundColor: swatchColor }}
                className={[
                  "w-4 h-4 rounded-full border transition",
                  activeThemeId === id
                    ? "border-[#2F261E] ring-1 ring-[#2F261E] scale-110"
                    : "border-[#2F261E]/25",
                ].join(" ")}
              />
            );
          })}
        </div>

        <span className="rounded-full bg-[#FAF5EA]/90 px-2.5 py-1 text-[10px] font-semibold text-[#4D3F32]">
          Private on device
        </span>
      </div>

      {/* Floating bottom tray (does not push bookplate upward and can be hidden to reach bottom area) */}
      {decorateMode && (
        <div className="absolute inset-x-3 bottom-3 z-30">
          <DecorationDrawer pageKey="cover" />
        </div>
      )}
    </div>
  );
}
