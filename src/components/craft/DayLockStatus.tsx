"use client";

import React, { useEffect, useState } from "react";
import { Clock, Lock } from "lucide-react";
import { formatMidnightCountdown, getMsUntilLocalMidnight } from "@/lib/dateGrid";
import { useJournalStore } from "@/store/useJournalStore";
import type { DateKey } from "@/types/journal";

/**
 * Displays whether the selected date is unlocked (today with a live midnight countdown)
 * or strictly locked (past/future days are read-only).
 */
export function DayLockStatus({ dateKey }: { dateKey: DateKey }) {
  const todayKey = useJournalStore((s) => s.todayKey);
  const refreshTodayKey = useJournalStore((s) => s.refreshTodayKey);
  const isToday = dateKey === todayKey;

  const [msLeft, setMsLeft] = useState<number>(() => getMsUntilLocalMidnight());

  useEffect(() => {
    if (!isToday) return;
    const tick = () => {
      const remaining = getMsUntilLocalMidnight();
      setMsLeft(remaining);
      refreshTodayKey();
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [isToday, refreshTodayKey]);

  if (isToday) {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C8D8BE] bg-[#EFF6EA] px-2.5 py-0.5 text-[10px] font-bold text-[#2F5233]">
        <Clock className="w-3 h-3 shrink-0" />
        <span>Today &bull; locks at midnight ({formatMidnightCountdown(msLeft)})</span>
      </div>
    );
  }

  const isFuture = dateKey > todayKey;
  return (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DFC7B4] bg-[#F6ECE1] px-2.5 py-0.5 text-[10px] font-bold text-[#7A4B31]">
      <Lock className="w-3 h-3 shrink-0" />
      <span>
        {isFuture
          ? `Locked until ${dateKey}`
          : "Locked after midnight \u2022 read-only"}
      </span>
    </div>
  );
}
