"use client";

import React, { useMemo, useState } from "react";
import { Heart, Plus, Search } from "lucide-react";
import { MediaTypeIcon } from "@/components/craft/CraftIcons";
import { getLocalTodayKey } from "@/lib/dateGrid";
import { MEDIA_OPTIONS } from "@/lib/defaults";
import { useJournalStore } from "@/store/useJournalStore";
import type { MediaType } from "@/types/journal";

export function MediaPage() {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const openDaySheet = useJournalStore((s) => s.openDaySheet);

  const [filterType, setFilterType] = useState<MediaType | "all">("all");
  const [query, setQuery] = useState("");

  const todayKey = getLocalTodayKey();

  const mediaItems = useMemo(() => {
    const yearPrefix = `${settings.activeYear}-`;
    return Object.values(entries)
      .filter((e) => e.date.startsWith(yearPrefix) && e.media?.title)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, settings.activeYear]);

  const filteredItems = useMemo(() => {
    return mediaItems.filter((item) => {
      if (filterType !== "all" && item.media?.type !== filterType) return false;
      if (query.trim()) {
        return item.media?.title.toLowerCase().includes(query.trim().toLowerCase());
      }
      return true;
    });
  }, [mediaItems, filterType, query]);

  const countsByType = useMemo(() => {
    const counts = new Map<MediaType, number>();
    for (const item of mediaItems) {
      if (item.media) {
        counts.set(item.media.type, (counts.get(item.media.type) ?? 0) + 1);
      }
    }
    return counts;
  }, [mediaItems]);

  return (
    <div className="p-3.5 pb-6 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-hand text-3xl font-bold text-[#2F261E] leading-none">
            Media &amp; Outings
          </h2>
          <p className="text-[11px] text-[#766859] mt-0.5">
            One shelf for films, anime, books, games, concerts, and trips.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openDaySheet(todayKey)}
          className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#2F261E] px-3 py-1.5 text-xs font-bold text-[#FAF5EA] shadow-xs hover:bg-[#43372C]"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Today
        </button>
      </div>

      {/* Type Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => setFilterType("all")}
          className={[
            "shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold transition",
            filterType === "all"
              ? "border-[#2F261E] bg-[#2F261E] text-[#FAF5EA]"
              : "border-[#D8CBB4] bg-[#FFFDF7] text-[#5A4C3E]",
          ].join(" ")}
        >
          All ({mediaItems.length})
        </button>
        {MEDIA_OPTIONS.map((opt) => {
          const count = countsByType.get(opt.id) ?? 0;
          const active = filterType === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilterType(active ? "all" : opt.id)}
              className={[
                "shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition",
                active
                  ? "border-[#2F261E] bg-[#FFF4E0] text-[#2F261E] ring-1 ring-[#2F261E]"
                  : "border-[#D8CBB4] bg-[#FFFDF7] text-[#5A4C3E]",
              ].join(" ")}
            >
              <span style={{ color: opt.accent }}>
                <MediaTypeIcon type={opt.id} className="w-3 h-3" />
              </span>
              <span>{opt.shortLabel}</span>
              {count > 0 && (
                <span className="text-[10px] text-[#8A7865] font-mono-code">{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-[#8A7865] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search titles (e.g. Frieren, Stardew)..."
          className="w-full rounded-xl border border-[#D8CBB4] bg-[#FFFDF7] pl-8 pr-3 py-2 text-xs text-[#2F261E] placeholder:text-[#9A8A78] focus:outline-none focus:border-[#8D7B68]"
        />
      </div>

      {/* Media Cards */}
      <div className="space-y-2">
        {filteredItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D4C5AC] bg-[#FFFDF7]/60 p-6 text-center">
            <p className="font-hand text-2xl text-[#5A4C3E]">Nothing on this shelf yet</p>
            <p className="text-xs text-[#8A7865] mt-1">
              Tap any day on the Grid or &ldquo;Log Today&rdquo; to add a book, show, anime, or outing.
            </p>
          </div>
        ) : (
          filteredItems.map((entry) => {
            const media = entry.media!;
            const opt = MEDIA_OPTIONS.find((m) => m.id === media.type);
            return (
              <button
                key={entry.date}
                type="button"
                onClick={() => openDaySheet(entry.date)}
                className="w-full text-left rounded-xl border border-[#DDD0B8] bg-[#FFFDF7]/95 p-3 shadow-xs hover:border-[#A8967E] transition flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    style={{
                      backgroundColor: `${opt?.accent ?? "#7E7870"}1f`,
                      color: opt?.accent ?? "#7E7870",
                    }}
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border border-[#2F261E]/10"
                  >
                    <MediaTypeIcon type={media.type} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#2F261E] truncate">{media.title}</p>
                    <p className="text-[11px] text-[#766859] flex items-center gap-1.5">
                      <span className="font-semibold">{opt?.label}</span>
                      <span>•</span>
                      <span className="font-mono-code">{entry.date}</span>
                    </p>
                  </div>
                </div>

                {media.rating && (
                  <div className="flex items-center gap-0.5 shrink-0">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Heart
                        key={i}
                        className={[
                          "w-3 h-3",
                          i < media.rating!
                            ? "fill-[#E07A8B] text-[#E07A8B]"
                            : "text-[#D8CBB4]",
                        ].join(" ")}
                      />
                    ))}
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
