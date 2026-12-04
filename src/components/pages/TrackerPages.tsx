"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, CircleDashed, MinusCircle } from "lucide-react";
import { BatteryFillIcon } from "@/components/craft/CraftIcons";
import {
  buildMonthCalendarWeeks,
  getLocalTodayKey,
  MONTH_NAMES,
} from "@/lib/dateGrid";
import { useJournalStore } from "@/store/useJournalStore";
import type { CustomTrackerConfig, EnergyLevel, FocusStatus } from "@/types/journal";

function MonthStripNav() {
  const activeMonth = useJournalStore((s) => s.activeMonth);
  const setActiveMonth = useJournalStore((s) => s.setActiveMonth);
  const activeYear = useJournalStore((s) => s.settings.activeYear);

  return (
    <div className="flex items-center justify-between rounded-xl border border-[#DDD0B8] bg-[#FFFDF7]/90 px-3 py-1.5">
      <button
        type="button"
        onClick={() => setActiveMonth(activeMonth === 1 ? 12 : activeMonth - 1)}
        className="text-sm font-bold px-2 hover:text-[#C85A32]"
      >
        ‹
      </button>
      <span className="font-hand text-2xl font-bold text-[#2F261E]">
        {MONTH_NAMES[activeMonth - 1]} {activeYear}
      </span>
      <button
        type="button"
        onClick={() => setActiveMonth(activeMonth === 12 ? 1 : activeMonth + 1)}
        className="text-sm font-bold px-2 hover:text-[#C85A32]"
      >
        ›
      </button>
    </div>
  );
}

export function EnergyPage() {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const activeMonth = useJournalStore((s) => s.activeMonth);
  const upsertDayEntry = useJournalStore((s) => s.upsertDayEntry);

  const [brushLevel, setBrushLevel] = useState<EnergyLevel>(4);
  const todayKey = getLocalTodayKey();
  const weeks = useMemo(
    () => buildMonthCalendarWeeks(settings.activeYear, activeMonth, true),
    [settings.activeYear, activeMonth]
  );

  return (
    <div className="p-3.5 pb-6 space-y-3">
      <div>
        <h2 className="font-hand text-3xl font-bold text-[#2F261E] leading-none">
          Energy Battery
        </h2>
        <p className="text-[11px] text-[#766859] mt-0.5">
          Pick a battery level (1–5) and tap any day in the month to fill it.
        </p>
      </div>

      <div className="flex items-center justify-between gap-1.5 rounded-xl border border-[#DDD0B8] bg-[#FFFDF7] p-2">
        {([1, 2, 3, 4, 5] as EnergyLevel[]).map((lvl) => {
          const active = brushLevel === lvl;
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => setBrushLevel(lvl)}
              className={[
                "flex-1 flex flex-col items-center gap-1 rounded-lg border py-1.5 transition",
                active
                  ? "border-[#2F261E] bg-[#FFF4E0] ring-1 ring-[#2F261E]"
                  : "border-[#E4D9C3] bg-[#FAF5EA]",
              ].join(" ")}
            >
              <BatteryFillIcon level={lvl} className="w-6 h-3.5 text-[#2F261E]" />
              <span className="text-[10px] font-bold text-[#5A4C3E]">{lvl}/5</span>
            </button>
          );
        })}
      </div>

      <MonthStripNav />

      <div className="rounded-xl border border-[#D8CBB4] bg-[#FFFDF8]/90 p-2.5 space-y-1.5">
        {weeks.map((week, wIdx) => (
          <div key={wIdx} className="grid grid-cols-7 gap-1.5">
            {week.map((cell, cIdx) => {
              if (!cell.dateKey || !cell.dayNumber) {
                return (
                  <div
                    key={`e-pad-${wIdx}-${cIdx}`}
                    className="aspect-square rounded-md bg-[#EFE7D6]/40"
                  />
                );
              }
              const energy = entries[cell.dateKey]?.energy;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => upsertDayEntry(cell.dateKey!, { energy: brushLevel })}
                  className={[
                    "aspect-square rounded-md border flex flex-col items-center justify-center gap-0.5 transition active:scale-95",
                    energy
                      ? "border-[#8D7B68]/50 bg-[#FAF5EA]"
                      : "border-[#DDD0B8] bg-[#FFFDF8] hover:border-[#9E8B76]",
                    cell.dateKey === todayKey ? "ring-1 ring-[#C85A32]" : "",
                  ].join(" ")}
                >
                  <span className="text-[10px] font-bold text-[#5A4C3E] leading-none">
                    {cell.dayNumber}
                  </span>
                  {energy ? (
                    <BatteryFillIcon level={energy} className="w-5 h-2.5 text-[#2F261E]" />
                  ) : (
                    <span className="text-[9px] text-[#C2B49E]">—</span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function FocusPage() {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const activeMonth = useJournalStore((s) => s.activeMonth);
  const upsertDayEntry = useJournalStore((s) => s.upsertDayEntry);

  const [brushStatus, setBrushStatus] = useState<FocusStatus>("done");
  const todayKey = getLocalTodayKey();
  const weeks = useMemo(
    () => buildMonthCalendarWeeks(settings.activeYear, activeMonth, true),
    [settings.activeYear, activeMonth]
  );

  const options: { id: FocusStatus; label: string; color: string; bg: string }[] = [
    { id: "done", label: "Done", color: "#2F5D50", bg: "#DCECE5" },
    { id: "partly", label: "Partly", color: "#C87D2B", bg: "#FAECD5" },
    { id: "rest", label: "Not today", color: "#766859", bg: "#EFE8DB" },
  ];

  return (
    <div className="p-3.5 pb-6 space-y-3">
      <div>
        <h2 className="font-hand text-3xl font-bold text-[#2F261E] leading-none">
          Focus &amp; Study
        </h2>
        <p className="text-[11px] text-[#766859] mt-0.5">
          Gentle check-in: Done, Partly, or Not today — zero guilt.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#DDD0B8] bg-[#FFFDF7] p-2">
        {options.map((opt) => {
          const active = brushStatus === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setBrushStatus(opt.id)}
              style={{ backgroundColor: active ? opt.bg : undefined }}
              className={[
                "flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-bold transition",
                active
                  ? "border-[#2F261E] ring-1 ring-[#2F261E] text-[#2F261E]"
                  : "border-[#E4D9C3] bg-[#FAF5EA] text-[#5A4C3E]",
              ].join(" ")}
            >
              {opt.id === "done" && <CheckCircle2 className="w-3.5 h-3.5 text-[#2F5D50]" />}
              {opt.id === "partly" && <CircleDashed className="w-3.5 h-3.5 text-[#C87D2B]" />}
              {opt.id === "rest" && <MinusCircle className="w-3.5 h-3.5 text-[#766859]" />}
              {opt.label}
            </button>
          );
        })}
      </div>

      <MonthStripNav />

      <div className="rounded-xl border border-[#D8CBB4] bg-[#FFFDF8]/90 p-2.5 space-y-1.5">
        {weeks.map((week, wIdx) => (
          <div key={wIdx} className="grid grid-cols-7 gap-1.5">
            {week.map((cell, cIdx) => {
              if (!cell.dateKey || !cell.dayNumber) {
                return (
                  <div
                    key={`f-pad-${wIdx}-${cIdx}`}
                    className="aspect-square rounded-md bg-[#EFE7D6]/40"
                  />
                );
              }
              const status = entries[cell.dateKey]?.focus;
              const opt = options.find((o) => o.id === status);
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => upsertDayEntry(cell.dateKey!, { focus: brushStatus })}
                  style={{ backgroundColor: opt?.bg }}
                  className={[
                    "aspect-square rounded-md border flex flex-col items-center justify-center gap-0.5 transition active:scale-95",
                    opt
                      ? "border-[#7A6B5D]/40"
                      : "border-[#DDD0B8] bg-[#FFFDF8] hover:border-[#9E8B76]",
                    cell.dateKey === todayKey ? "ring-1 ring-[#C85A32]" : "",
                  ].join(" ")}
                >
                  <span className="text-[10px] font-bold text-[#5A4C3E] leading-none">
                    {cell.dayNumber}
                  </span>
                  {status === "done" && <CheckCircle2 className="w-3.5 h-3.5 text-[#2F5D50]" />}
                  {status === "partly" && <CircleDashed className="w-3.5 h-3.5 text-[#C87D2B]" />}
                  {status === "rest" && <MinusCircle className="w-3.5 h-3.5 text-[#766859]" />}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CustomTrackerPage({ tracker }: { tracker: CustomTrackerConfig }) {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const activeMonth = useJournalStore((s) => s.activeMonth);
  const upsertDayEntry = useJournalStore((s) => s.upsertDayEntry);

  const [selectedOptionId, setSelectedOptionId] = useState<string>(
    tracker.options[0]?.id ?? ""
  );
  const todayKey = getLocalTodayKey();
  const weeks = useMemo(
    () => buildMonthCalendarWeeks(settings.activeYear, activeMonth, true),
    [settings.activeYear, activeMonth]
  );

  return (
    <div className="p-3.5 pb-6 space-y-3">
      <div>
        <h2 className="font-hand text-3xl font-bold text-[#2F261E] leading-none">
          {tracker.name}
        </h2>
        <p className="text-[11px] text-[#766859] mt-0.5">
          Your custom page — pick an option and tap any day.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#DDD0B8] bg-[#FFFDF7] p-2">
        {tracker.options.map((opt) => {
          const active = selectedOptionId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedOptionId(opt.id)}
              className={[
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition",
                active
                  ? "border-[#2F261E] bg-[#FFF4E0] ring-1 ring-[#2F261E]"
                  : "border-[#E4D9C3] bg-[#FAF5EA]",
              ].join(" ")}
            >
              <span
                style={{ backgroundColor: opt.color }}
                className="w-3 h-3 rounded-full border border-[#2F261E]/25"
              />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      <MonthStripNav />

      <div className="rounded-xl border border-[#D8CBB4] bg-[#FFFDF8]/90 p-2.5 space-y-1.5">
        {weeks.map((week, wIdx) => (
          <div key={wIdx} className="grid grid-cols-7 gap-1.5">
            {week.map((cell, cIdx) => {
              if (!cell.dateKey || !cell.dayNumber) {
                return (
                  <div
                    key={`c-pad-${wIdx}-${cIdx}`}
                    className="aspect-square rounded-md bg-[#EFE7D6]/40"
                  />
                );
              }
              const existingCustom = entries[cell.dateKey]?.custom ?? {};
              const pickedId = existingCustom[tracker.id];
              const opt = tracker.options.find((o) => o.id === pickedId);
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() =>
                    upsertDayEntry(cell.dateKey!, {
                      custom: {
                        ...existingCustom,
                        [tracker.id]: selectedOptionId,
                      },
                    })
                  }
                  style={{
                    backgroundColor: opt ? `${opt.color}55` : undefined,
                  }}
                  className={[
                    "aspect-square rounded-md border flex flex-col items-center justify-center transition active:scale-95",
                    opt
                      ? "border-[#5D4C3B]/45"
                      : "border-[#DDD0B8] bg-[#FFFDF8] hover:border-[#9E8B76]",
                    cell.dateKey === todayKey ? "ring-1 ring-[#C85A32]" : "",
                  ].join(" ")}
                >
                  <span className="text-[10px] font-bold text-[#2F261E]">
                    {cell.dayNumber}
                  </span>
                  {opt && (
                    <span className="text-[8px] font-semibold text-[#2F261E] truncate max-w-[90%]">
                      {opt.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
