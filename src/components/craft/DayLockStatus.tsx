"use client";

import React, { useEffect, useState } from "react";
import { Clock, Lock } from "lucide-react";
import {
  addDaysToDateKey,
  formatMidnightCountdown,
  getMsUntilLocalMidnight,
} from "@/lib/dateGrid";
import { useJournalStore } from "@/store/useJournalStore";
import type { DateKey } from "@/types/journal";

/**
 * Displays whether the selected date is editable (today or yesterday's grace window)
 * or locked (older past days and future days are read-only).
 */
export function DayLockStatus({ dateKey }: { dateKey: DateKey }) {
  const todayKey = useJournalStore((s) => s.todayKey);
  const refreshTodayKey = useJournalStore((s) => s.refreshTodayKey);
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  const isToday = dateKey === todayKey;
  const isYesterday = dateKey === yesterdayKey;
  const isEditable = isToday || isYesterday;

  const [msLeft, setMsLeft] = useState<number>(() => getMsUntilLocalMidnight());

  useEffect(() => {
    if (!isEditable) return;
    const tick = () => {
      const remaining = getMsUntilLocalMidnight();
      setMsLeft(remaining);
      refreshTodayKey();
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [isEditable, refreshTodayKey]);

  if (isToday) {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C8D8BE] bg-[#EFF6EA] px-2.5 py-0.5 text-[10px] font-bold text-[#2F5233]">
        <Clock className="w-3 h-3 shrink-0" />
        <span>Today &bull; open today &amp; tomorrow</span>
      </div>
    );
  }

  if (isYesterday) {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD2B4] bg-[#FAF1DE] px-2.5 py-0.5 text-[10px] font-bold text-[#7A5423]">
        <Clock className="w-3 h-3 shrink-0" />
        <span>Yesterday &bull; locks at midnight ({formatMidnightCountdown(msLeft)})</span>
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
          : "Grace period ended \u2022 read-only"}
      </span>
    </div>
  );
}
