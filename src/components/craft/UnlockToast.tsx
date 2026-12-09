"use client";

import React, { useEffect, useRef, useState } from "react";
import { Sparkles, Sticker } from "lucide-react";
import { STICKER_CATALOG, WASHI_TAPES } from "@/lib/stickers";
import { useJournalStore } from "@/store/useJournalStore";

interface ToastNotice {
  id: string;
  kind: "sticker" | "washi";
  title: string;
  accent: string;
}

const TOAST_DURATION_MS = 3800;

/**
 * Floating celebratory toast shown briefly whenever a new sticker or washi tape unlocks.
 */
export function UnlockToast() {
  const hydrated = useJournalStore((s) => s.hydrated);
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);

  const [notices, setNotices] = useState<ToastNotice[]>([]);

  const prevRef = useRef<{
    ready: boolean;
    stickers: Set<string>;
    washis: Set<string>;
  }>({
    ready: false,
    stickers: new Set(),
    washis: new Set(),
  });
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const t of timers) clearTimeout(t);
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    const ctx = {
      year: settings.activeYear,
      entries,
      moods: settings.moods,
      settings,
    };

    const currentStickers = STICKER_CATALOG.filter((s) => s.isUnlocked(ctx));
    const currentWashis = WASHI_TAPES.filter((w) => w.isUnlocked(ctx));

    if (!prevRef.current.ready) {
      prevRef.current = {
        ready: true,
        stickers: new Set(currentStickers.map((s) => s.id)),
        washis: new Set(currentWashis.map((w) => w.id)),
      };
      return;
    }

    const newStickers = currentStickers.filter(
      (s) => !prevRef.current.stickers.has(s.id)
    );
    const newWashis = currentWashis.filter((w) => !prevRef.current.washis.has(w.id));

    prevRef.current = {
      ready: true,
      stickers: new Set(currentStickers.map((s) => s.id)),
      washis: new Set(currentWashis.map((w) => w.id)),
    };

    if (newStickers.length === 0 && newWashis.length === 0) return;

    const incoming: ToastNotice[] = [];
    if (newStickers.length === 1) {
      incoming.push({
        id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        kind: "sticker",
        title: `Unlocked a sticker: ${newStickers[0]!.name}`,
        accent: newStickers[0]!.color,
      });
    } else if (newStickers.length > 1) {
      const label =
        newStickers.length <= 2
          ? newStickers.map((s) => s.name).join(", ")
          : `${newStickers.length} stickers`;
      incoming.push({
        id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        kind: "sticker",
        title:
          newStickers.length <= 2
            ? `Unlocked stickers: ${label}`
            : `Unlocked ${newStickers.length} stickers`,
        accent: newStickers[0]!.color,
      });
    }

    if (newWashis.length === 1) {
      incoming.push({
        id: `wsh-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        kind: "washi",
        title: `Unlocked a tape: ${newWashis[0]!.name}`,
        accent: newWashis[0]!.primary,
      });
    } else if (newWashis.length > 1) {
      incoming.push({
        id: `wsh-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        kind: "washi",
        title: `Unlocked ${newWashis.length} tapes`,
        accent: newWashis[0]!.primary,
      });
    }

    setNotices((prev) => [...prev.slice(-2), ...incoming]);

    for (const item of incoming) {
      const timer = setTimeout(() => {
        timersRef.current.delete(timer);
        setNotices((prev) => prev.filter((n) => n.id !== item.id));
      }, TOAST_DURATION_MS);
      timersRef.current.add(timer);
    }
  }, [hydrated, settings, entries]);

  if (notices.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-1.5 w-[90%] max-w-[340px]"
    >
      {notices.map((notice) => (
        <div
          key={notice.id}
          role="status"
          className="animate-toast-in flex items-center gap-2 rounded-full border border-[#CBBBA0] bg-[#2F261E]/95 px-3.5 py-1.5 text-[11px] font-bold text-[#FAF5EA] shadow-lg backdrop-blur-xs"
        >
          <span
            style={{ backgroundColor: notice.accent }}
            className="w-5 h-5 rounded-full flex items-center justify-center text-[#FAF5EA] shrink-0"
          >
            {notice.kind === "sticker" ? (
              <Sticker className="w-3 h-3" />
            ) : (
              <Sparkles className="w-3 h-3" />
            )}
          </span>
          <span className="truncate">{notice.title}</span>
        </div>
      ))}
    </div>
  );
}
