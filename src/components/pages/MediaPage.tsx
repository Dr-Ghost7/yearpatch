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
  const openMediaSheet = useJournalStore((s) => s.openMediaSheet);

  const [filterType, setFilterType] = useState<MediaType | "all">("all");
  const [query, setQuery] = useState("");
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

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
    <div className="p-3 pb-5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-hand text-2xl font-bold text-[#2F261E] leading-none">
            Media &amp; Outings
          </h2>
          <p className="text-[11px] text-[#766859] mt-0.5">
            Movies, shows, anime, books, games &amp; trips.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openMediaSheet(todayKey)}
          className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#2F261E] px-3 py-1.5 text-xs font-bold text-[#FAF5EA] hover:bg-[#43372C]"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Today
        </button>
      </div>

      {/* Wrapped Type Filter Chips (all visible, nothing clipped) */}
      <div className="flex flex-wrap gap-1">
        <button
          type="button"
          onClick={() => setFilterType("all")}
          className={[
            "rounded-full border px-2 py-0.5 text-[11px] font-bold transition",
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
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition",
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

      {/* Bigger Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#8A7865] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your movies, anime, books, games, episodes..."
          className="w-full rounded-xl border border-[#D8CBB4] bg-[#FFFDF7] pl-9 pr-3 py-2.5 text-sm text-[#2F261E] placeholder:text-[#9A8A78] focus:outline-none focus:border-[#2F261E]"
        />
      </div>

      {/* Media List */}
      <div className="space-y-1.5">
        {filteredItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D4C5AC] bg-[#FFFDF7]/60 p-5 text-center">
            <p className="font-hand text-xl text-[#5A4C3E]">No media logged yet</p>
            <p className="text-xs text-[#8A7865] mt-0.5">
              Tap &ldquo;Add Today&rdquo; or any day block to log what you watched, read, or visited.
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
                onClick={() => openMediaSheet(entry.date)}
                className="w-full text-left rounded-xl border border-[#DDD0B8] bg-[#FFFDF7]/95 px-3 py-2 shadow-xs hover:border-[#A8967E] transition flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    style={{
                      backgroundColor: `${opt?.accent ?? "#7E7870"}26`,
                      borderColor: `${opt?.accent ?? "#7E7870"}4d`,
                      color: opt?.accent ?? "#7E7870",
                    }}
                    className="w-9 h-11 rounded-md flex items-center justify-center shrink-0 border overflow-hidden"
                  >
                    {media.imageUrl && !brokenImages[entry.date] ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={media.imageUrl}
                          alt={media.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [entry.date]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      </>
                    ) : (
                      <MediaTypeIcon type={media.type} className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#2F261E] truncate">{media.title}</p>
                    <p className="text-[10px] text-[#766859] flex items-center gap-1.5">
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
