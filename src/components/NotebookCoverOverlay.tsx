"use client";

import React, { useRef, useState } from "react";
import { BookOpen, Lock, LockKeyhole, Pen, RotateCcw, Sticker } from "lucide-react";
import { DecorationDrawer, DecorationLayer } from "@/components/craft/DecorationLayer";
import { ShapeLockModal } from "@/components/craft/ShapeLockModal";
import { useJournalStore } from "@/store/useJournalStore";
import type { CoverDoodleStroke, CoverThemeId } from "@/types/journal";

const LIGHT_COVER_THEMES: Record<
  CoverThemeId,
  { label: string; bg: string; spine: string; band: string; swatch: string; edge: string }
> = {
  kraft: {
    label: "Kraft",
    bg: "#D5BC96",
    spine: "#B39368",
    band: "#3B2F25",
    swatch: "#C7A678",
    edge: "#A9895E",
  },
  sage: {
    label: "Sage",
    bg: "#ADC4A4",
    spine: "#84A17A",
    band: "#2B3C29",
    swatch: "#7FA174",
    edge: "#7A9770",
  },
  rose: {
    label: "Rose",
    bg: "#DFB2B7",
    spine: "#B9838A",
    band: "#542B31",
    swatch: "#D1868F",
    edge: "#B07A81",
  },
  navy: {
    label: "Slate",
    bg: "#A7BED3",
    spine: "#7D98B2",
    band: "#223041",
    swatch: "#6C8EAD",
    edge: "#728DA7",
  },
  plum: {
    label: "Plum",
    bg: "#C4B1CD",
    spine: "#9A82A6",
    band: "#3D2B47",
    swatch: "#8E719C",
    edge: "#887294",
  },
  espresso: {
    label: "Mocha",
    bg: "#B59C87",
    spine: "#8C725D",
    band: "#2D221A",
    swatch: "#8A6D56",
    edge: "#7F644F",
  },
};

const DARK_COVER_THEMES: Record<
  CoverThemeId,
  { label: string; bg: string; spine: string; band: string; swatch: string; edge: string }
> = {
  kraft: {
    label: "Kraft",
    bg: "#342C24",
    spine: "#241E18",
    band: "#181410",
    swatch: "#9E8462",
    edge: "#221C16",
  },
  sage: {
    label: "Sage",
    bg: "#263226",
    spine: "#1B241B",
    band: "#141B14",
    swatch: "#6D9461",
    edge: "#182118",
  },
  rose: {
    label: "Rose",
    bg: "#38272A",
    spine: "#281B1E",
    band: "#1A1214",
    swatch: "#B36270",
    edge: "#24181B",
  },
  navy: {
    label: "Slate",
    bg: "#252F3A",
    spine: "#1A222B",
    band: "#12171D",
    swatch: "#597996",
    edge: "#182028",
  },
  plum: {
    label: "Plum",
    bg: "#312638",
    spine: "#231A29",
    band: "#18121C",
    swatch: "#8C6CA0",
    edge: "#201726",
  },
  espresso: {
    label: "Mocha",
    bg: "#26201C",
    spine: "#1A1613",
    band: "#100D0B",
    swatch: "#7A6252",
    edge: "#171310",
  },
};

const DOODLE_INKS = [
  { id: "ink", label: "Ink", light: "#2F261E", dark: "#EDE3D2" },
  { id: "terracotta", label: "Coral", light: "#C85A32", dark: "#F4A261" },
  { id: "sage", label: "Sage", light: "#5B8E7D", dark: "#8AB17D" },
  { id: "rose", label: "Rose", light: "#C95D84", dark: "#E07A8B" },
  { id: "blue", label: "Blue", light: "#3E7CB1", dark: "#79B4E6" },
] as const;

function pointsToSvgPath(points: [number, number][]): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    const [x, y] = points[0];
    return `M ${x} ${y} L ${(x + 0.2).toFixed(1)} ${(y + 0.2).toFixed(1)}`;
  }
  return points.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
}

function normalizeStroke(
  item: [number, number][] | CoverDoodleStroke,
  defaultColor: string
): CoverDoodleStroke {
  if (Array.isArray(item)) {
    return { color: defaultColor, points: item };
  }
  return item;
}

/**
 * Interactive private hardcover shown on initial load.
 */
export function NotebookCoverOverlay({ closing = false }: { closing?: boolean }) {
  const isCoverClosed = useJournalStore((s) => s.isCoverClosed);
  const openCover = useJournalStore((s) => s.openCover);
  const settings = useJournalStore((s) => s.settings);
  const updateSettings = useJournalStore((s) => s.updateSettings);
  const setCoverLockPattern = useJournalStore((s) => s.setCoverLockPattern);

  const [opening, setOpening] = useState(false);
  const [decorateMode, setDecorateMode] = useState(false);
  const [doodleMode, setDoodleMode] = useState(false);
  const [selectedInkId, setSelectedInkId] = useState<string>("ink");
  const [liveStroke, setLiveStroke] = useState<[number, number][] | null>(null);
  const [lockModalMode, setLockModalMode] = useState<"setup" | "unlock" | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const strokeRef = useRef<[number, number][]>([]);
  const drawingRef = useRef(false);

  if (!isCoverClosed && !opening) return null;

  const isDark = settings.themeMode === "dark";
  const hasLock = Boolean(settings.coverLockPattern && settings.coverLockPattern.length === 3);
  const activeThemeId: CoverThemeId = settings.coverTheme ?? "kraft";
  const theme = isDark ? DARK_COVER_THEMES[activeThemeId] : LIGHT_COVER_THEMES[activeThemeId];
  const savedStrokes = settings.coverDoodle ?? [];
  const defaultInk = isDark ? "#EDE3D2" : "#2F261E";
  const activeInkDef = DOODLE_INKS.find((i) => i.id === selectedInkId) ?? DOODLE_INKS[0];
  const activeInkColor = isDark ? activeInkDef.dark : activeInkDef.light;

  const handleOpen = () => {
    if (opening) return;
    setDecorateMode(false);
    setDoodleMode(false);
    setOpening(true);
    setTimeout(() => {
      openCover();
      setOpening(false);
    }, 460);
  };

  const handleRequestOpen = () => {
    if (opening || closing) return;
    if (hasLock) {
      setDecorateMode(false);
      setDoodleMode(false);
      setLockModalMode("unlock");
      return;
    }
    handleOpen();
  };

  const getSvgPoint = (clientX: number, clientY: number): [number, number] | null => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = Math.min(198, Math.max(2, ((clientX - rect.left) / rect.width) * 200));
    const y = Math.min(108, Math.max(2, ((clientY - rect.top) / rect.height) * 110));
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  };

  const finishDoodle = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const pts = strokeRef.current;
    strokeRef.current = [];
    setLiveStroke(null);
    if (pts.length > 0) {
      updateSettings({
        hasDoodledCover: true,
        coverDoodle: [
          ...savedStrokes.slice(-24),
          { color: activeInkColor, points: pts },
        ],
      });
    }
  };

  return (
    <div
      style={{
        backgroundColor: theme.bg,
        backgroundImage: isDark
          ? "radial-gradient(circle at 30% 20%, rgba(255,255,255,0.08), transparent 60%)"
          : "radial-gradient(circle at 28% 22%, rgba(255,255,255,0.28), rgba(47,38,30,0.08) 80%), repeating-linear-gradient(90deg, rgba(47,38,30,0.025) 0px, rgba(47,38,30,0.025) 1px, transparent 1px, transparent 3px)",
      }}
      className={[
        "absolute inset-0 z-40 w-full h-full flex flex-col justify-between p-4 pl-7 select-none overflow-hidden",
        opening
          ? "animate-cover-open pointer-events-none"
          : closing
            ? "animate-cover-close pointer-events-none"
            : "",
      ].join(" ")}
    >
      {/* Left cloth spine shadow & crease */}
      <div
        style={{
          background: `linear-gradient(to right, ${theme.spine}, transparent)`,
          borderColor: theme.edge,
        }}
        className="absolute left-0 top-0 bottom-0 w-6 border-r pointer-events-none"
      />
      <div
        style={{ borderColor: theme.edge }}
        className="absolute left-7 top-0 bottom-0 border-l opacity-35 pointer-events-none"
      />

      {/* Right hardcover edge shadow */}
      <div
        style={{
          background: `linear-gradient(to left, ${theme.edge}44, transparent)`,
        }}
        className="absolute right-0 top-0 bottom-0 w-2.5 pointer-events-none"
      />

      {/* Vertical elastic notebook band on right */}
      <div
        style={{ backgroundColor: theme.band }}
        className="absolute right-5 top-0 bottom-0 w-3 shadow-[inset_1px_0_2px_rgba(255,255,255,0.18),0_0_6px_rgba(20,16,12,0.28)] pointer-events-none"
      />

      {/* Working Washi & Sticker layer on the Cover */}
      <DecorationLayer pageKey="cover" decorateMode={decorateMode} />

      {/* Top Interactive Controls */}
      <div className="relative z-30 flex items-center justify-between gap-1.5 pr-5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setDoodleMode((v) => !v);
              setDecorateMode(false);
            }}
            className={[
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition shadow-xs",
              doodleMode
                ? "bg-[#2F261E] text-[#FAF5EA]"
                : "bg-[#FAF5EA]/90 text-[#4D3F32] hover:bg-[#FAF5EA]",
            ].join(" ")}
          >
            <Pen className="w-3.5 h-3.5" />
            {doodleMode ? "Done Drawing" : "Doodle"}
          </button>

          <button
            type="button"
            onClick={() => {
              setDecorateMode((v) => !v);
              setDoodleMode(false);
            }}
            className={[
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition shadow-xs",
              decorateMode
                ? "bg-[#C85A32] text-[#FAF5EA]"
                : "bg-[#FAF5EA]/90 text-[#4D3F32] hover:bg-[#FAF5EA]",
            ].join(" ")}
          >
            <Sticker className="w-3.5 h-3.5" />
            {decorateMode ? "Done" : "Stickers"}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {savedStrokes.length > 0 && (
            <button
              type="button"
              onClick={() => updateSettings({ coverDoodle: [] })}
              aria-label="Clear cover doodle"
              title="Clear ink"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center bg-[#FAF5EA]/90 text-[#6B5B4B] hover:bg-[#FAF5EA] shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setLockModalMode(hasLock ? "unlock" : "setup")}
            aria-label={hasLock ? "Diary locked — tap to unlock" : "Set shape password"}
            className={[
              "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition shadow-xs",
              hasLock
                ? "bg-[#2F261E] text-[#FAF5EA]"
                : "bg-[#FAF5EA]/90 text-[#4D3F32] hover:bg-[#FAF5EA]",
            ].join(" ")}
          >
            {hasLock ? (
              <LockKeyhole className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            {hasLock ? "Locked" : "Set Lock"}
          </button>
        </div>
      </div>

      {/* Centered Bookplate (nudged left of the elastic band) */}
      <div className="relative z-10 my-auto pr-6">
        <div className="relative mx-auto w-full max-w-[296px] rounded-xl border-2 border-[#CBBBA0] bg-[#FAF5EA] px-4 py-4 shadow-[0_10px_28px_rgba(47,38,30,0.16)] text-center space-y-2">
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

        {/* Doodle Ink Swatches when Doodle mode is active */}
        {doodleMode && (
          <div className="relative flex items-center justify-center gap-2 pt-0.5">
            {DOODLE_INKS.map((ink) => {
              const color = isDark ? ink.dark : ink.light;
              return (
                <button
                  key={ink.id}
                  type="button"
                  onClick={() => setSelectedInkId(ink.id)}
                  aria-label={`${ink.label} doodle ink`}
                  style={{ backgroundColor: color }}
                  className={[
                    "w-4 h-4 rounded-full border transition",
                    selectedInkId === ink.id
                      ? "ring-2 ring-offset-1 ring-[#2F261E] scale-110"
                      : "border-[#2F261E]/25",
                  ].join(" ")}
                />
              );
            })}
          </div>
        )}

        {/* Interactive Freehand Doodle Box on the Cover */}
        <div className="relative pt-1">
          <svg
            ref={svgRef}
            viewBox="0 0 200 110"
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
              "w-full h-40 sm:h-44 rounded-xl border border-dashed transition",
              doodleMode
                ? "border-[#C85A32] bg-[#FFFDF8] touch-none cursor-crosshair"
                : "border-[#E4D9C3] bg-[#FFFDF8]/60",
            ].join(" ")}
          >
            {savedStrokes.length === 0 && !liveStroke && (
              <text
                x="100"
                y="58"
                textAnchor="middle"
                style={{ fill: isDark ? "#A69A8A" : "#9A8A78" }}
                className="text-[10px] font-medium"
              >
                {doodleMode ? "Draw a doodle here..." : "Tap Doodle above to sketch"}
              </text>
            )}
            {savedStrokes.map((raw, idx) => {
              const st = normalizeStroke(raw, defaultInk);
              const strokeColor =
                isDark && st.color === "#2F261E" ? "#EDE3D2" : st.color;
              return (
                <path
                  key={idx}
                  d={pointsToSvgPath(st.points)}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}
            {liveStroke && (
              <path
                d={pointsToSvgPath(liveStroke)}
                fill="none"
                stroke={activeInkColor}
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
            onClick={handleRequestOpen}
            className="inline-flex items-center gap-2 rounded-full bg-[#2F261E] px-6 py-2.5 text-sm font-bold text-[#FAF5EA] shadow-sm hover:bg-[#43372C] active:scale-95 transition"
          >
            {hasLock ? (
              <Lock className="w-4 h-4" />
            ) : (
              <BookOpen className="w-4 h-4" />
            )}
            {hasLock ? "Unlock Diary" : "Open Diary"}
          </button>
        </div>
        </div>
      </div>

      {/* Bottom Cover Theme Color Swatches (6 colors) + Private Badge */}
      <div className="relative z-10 flex items-center justify-between gap-2 pr-6">
        <div className="flex items-center gap-2 rounded-full bg-[#FAF5EA]/90 px-3 py-1.5">
          <span className="text-[11px] font-semibold text-[#6B5B4B]">Cover:</span>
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
                  "w-5 h-5 rounded-full border transition",
                  activeThemeId === id
                    ? "border-[#2F261E] ring-1 ring-[#2F261E] scale-110"
                    : "border-[#2F261E]/25",
                ].join(" ")}
              />
            );
          })}
        </div>

        <span className="rounded-full bg-[#FAF5EA]/90 px-3 py-1.5 text-[11px] font-semibold text-[#4D3F32]">
          Private on device
        </span>
      </div>

      {/* Floating bottom tray */}
      {decorateMode && (
        <div className="absolute inset-x-3 bottom-3 z-30">
          <DecorationDrawer pageKey="cover" />
        </div>
      )}

      <ShapeLockModal
        open={lockModalMode !== null}
        mode={lockModalMode ?? "unlock"}
        isDark={isDark}
        hasExistingLock={hasLock}
        expectedPattern={settings.coverLockPattern}
        onClose={() => setLockModalMode(null)}
        onSavePattern={(pattern) => {
          setCoverLockPattern(pattern);
          setLockModalMode(null);
        }}
        onUnlockSuccess={() => {
          setLockModalMode(null);
          handleOpen();
        }}
      />
    </div>
  );
}
