"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Horizontal scrollable shelf that supports touch swipe on phones AND
 * mouse-wheel + left/right click arrows on desktop browsers.
 */
export function HorizontalShelf({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const syncScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    syncScrollState();
    const el = scrollerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(syncScrollState);
    ro.observe(el);
    return () => ro.disconnect();
  }, [syncScrollState, children]);

  const scrollByAmount = (delta: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <div className="relative group">
      {canLeft && (
        <button
          type="button"
          onClick={() => scrollByAmount(-180)}
          aria-label="Scroll left"
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-6 h-10 rounded-r-lg bg-[#FFFDF7]/95 border border-[#CBBBA0] text-[#2F261E] flex items-center justify-center shadow-sm hover:bg-[#EFE5D2]"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}

      <div
        ref={scrollerRef}
        onScroll={syncScrollState}
        onWheel={(e) => {
          const el = scrollerRef.current;
          if (!el) return;
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            el.scrollLeft += e.deltaY;
          }
        }}
        className={[
          "flex items-stretch gap-1.5 overflow-x-auto pb-1 scroll-smooth",
          className,
        ].join(" ")}
      >
        {children}
      </div>

      {canRight && (
        <button
          type="button"
          onClick={() => scrollByAmount(180)}
          aria-label="Scroll right"
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-6 h-10 rounded-l-lg bg-[#FFFDF7]/95 border border-[#CBBBA0] text-[#2F261E] flex items-center justify-center shadow-sm hover:bg-[#EFE5D2]"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
