"use client";

import React from "react";
import { Heart } from "lucide-react";
import { MediaTypeIcon } from "@/components/craft/CraftIcons";
import { MEDIA_OPTIONS } from "@/lib/defaults";
import type { MediaEntry, MediaType } from "@/types/journal";

interface MediaEditorFieldsProps {
  media?: MediaEntry;
  onChange: (next: MediaEntry | undefined) => void;
  titleLabel?: string;
}

export function MediaEditorFields({
  media,
  onChange,
  titleLabel = "Media / Outing",
}: MediaEditorFieldsProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A4C3E]">
          {titleLabel}
        </span>
        {media && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="text-[11px] font-semibold text-[#9E4F4F]"
          >
            Clear
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1">
        {MEDIA_OPTIONS.map((opt) => {
          const selected = media?.type === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() =>
                onChange({
                  type: opt.id as MediaType,
                  title: media?.title ?? "",
                  rating: media?.rating,
                })
              }
              className={[
                "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition",
                selected
                  ? "border-[#2F261E] bg-[#FFF4E0] ring-1 ring-[#2F261E]"
                  : "border-[#E4D9C3] bg-[#FAF5EA] text-[#5A4C3E]",
              ].join(" ")}
            >
              <span style={{ color: opt.accent }}>
                <MediaTypeIcon type={opt.id} className="w-3 h-3" />
              </span>
              {opt.shortLabel}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={media?.title ?? ""}
          onChange={(e) =>
            onChange({
              type: media?.type ?? "book",
              title: e.target.value,
              rating: media?.rating,
            })
          }
          placeholder="Title (e.g. Spirited Away, Stardew)..."
          className="flex-1 min-w-0 rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-2.5 py-1.5 text-xs text-[#2F261E] focus:outline-none focus:border-[#8D7B68]"
        />

        <div className="flex items-center gap-0.5 shrink-0">
          {([1, 2, 3, 4, 5] as const).map((star) => {
            const active = (media?.rating ?? 0) >= star;
            return (
              <button
                key={star}
                type="button"
                onClick={() =>
                  onChange({
                    type: media?.type ?? "book",
                    title: media?.title ?? "",
                    rating: media?.rating === star ? undefined : star,
                  })
                }
                aria-label={`Rate ${star} hearts`}
                className="p-0.5"
              >
                <Heart
                  className={[
                    "w-3.5 h-3.5 transition",
                    active ? "fill-[#E07A8B] text-[#E07A8B]" : "text-[#D4C5AC]",
                  ].join(" ")}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
