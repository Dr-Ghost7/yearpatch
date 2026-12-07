"use client";

import React, { useState } from "react";
import { BookOpen } from "lucide-react";
import { useJournalStore } from "@/store/useJournalStore";

/**
 * Private hardcover notebook front shown on load so entries stay hidden
 * until the user taps to open the diary.
 */
export function NotebookCoverOverlay() {
  const isCoverClosed = useJournalStore((s) => s.isCoverClosed);
  const openCover = useJournalStore((s) => s.openCover);
  const settings = useJournalStore((s) => s.settings);

  const [opening, setOpening] = useState(false);

  if (!isCoverClosed && !opening) return null;

  const handleOpen = () => {
    if (opening) return;
    setOpening(true);
    setTimeout(() => {
      openCover();
      setOpening(false);
    }, 420);
  };

  return (
    <button
      type="button"
      onClick={handleOpen}
      aria-label="Open diary cover"
      className={[
        "absolute inset-0 z-40 w-full h-full flex flex-col items-center justify-center p-6 text-center select-none cursor-pointer",
        "bg-[#E6D7BE] bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.28),transparent_60%)]",
        opening ? "animate-cover-open pointer-events-none" : "",
      ].join(" ")}
    >
      {/* Left cloth spine shadow */}
      <div className="absolute left-0 top-0 bottom-0 w-5 bg-gradient-to-r from-[#C8B493] to-transparent border-r border-[#CBB898]/60 pointer-events-none" />

      {/* Vertical elastic notebook band on right */}
      <div className="absolute right-6 top-0 bottom-0 w-3 bg-[#3C3127] shadow-inner opacity-90 pointer-events-none" />

      {/* Centered paper bookplate */}
      <div className="relative z-10 w-full max-w-[260px] rounded-xl border-2 border-[#CBBBA0] bg-[#FAF5EA] px-6 py-8 shadow-[0_10px_28px_rgba(47,38,30,0.16)] space-y-3">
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

        <div className="relative pt-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2F261E] px-4 py-1.5 text-xs font-bold text-[#FAF5EA] shadow-xs">
            <BookOpen className="w-3.5 h-3.5" />
            Tap to open
          </span>
        </div>
      </div>

      <p className="relative z-10 mt-6 text-[11px] font-medium text-[#6B5B4B]">
        Private &amp; stored on this device
      </p>
    </button>
  );
}
