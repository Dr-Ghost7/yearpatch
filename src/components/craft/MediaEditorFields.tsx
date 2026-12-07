"use client";

import React, { useEffect, useRef, useState } from "react";
import { Heart, ImageDown, Loader2, X } from "lucide-react";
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
  const [fetching, setFetching] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);
  const lastLookedUpRef = useRef<string>("");
  const mediaRef = useRef(media);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    mediaRef.current = media;
    onChangeRef.current = onChange;
  }, [media, onChange]);

  const fetchCover = async (targetTitle: string, targetType: MediaType) => {
    const trimmed = targetTitle.trim();
    if (trimmed.length < 2) return;
    setFetching(true);
    setImgBroken(false);
    try {
      const res = await fetch(
        `/api/media-cover?type=${encodeURIComponent(targetType)}&title=${encodeURIComponent(trimmed)}`
      );
      if (!res.ok) return;
      const data = (await res.json()) as { imageUrl?: string | null };
      if (data.imageUrl && mediaRef.current?.title.trim() === trimmed) {
        onChangeRef.current({
          ...(mediaRef.current ?? { type: targetType, title: trimmed }),
          imageUrl: data.imageUrl,
        });
      }
    } catch {
      // Silent offline/fallback
    } finally {
      setFetching(false);
    }
  };

  // Gentle debounced auto-fetch when typing a new title
  useEffect(() => {
    const title = media?.title?.trim() ?? "";
    const type = media?.type ?? "book";
    if (title.length < 3 || media?.imageUrl) return;
    const lookupKey = `${type}:${title.toLowerCase()}`;
    if (lastLookedUpRef.current === lookupKey) return;

    const timer = setTimeout(() => {
      lastLookedUpRef.current = lookupKey;
      void fetchCover(title, type);
    }, 750);

    return () => clearTimeout(timer);
  }, [media?.title, media?.type, media?.imageUrl]);

  const activeOpt = MEDIA_OPTIONS.find((o) => o.id === (media?.type ?? "book"));

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A4C3E]">
          {titleLabel}
        </span>
        {media && (
          <button
            type="button"
            onClick={() => {
              lastLookedUpRef.current = "";
              onChange(undefined);
            }}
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
                  imageUrl: media?.imageUrl,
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

      {/* Title + Cover Art Preview */}
      <div className="flex items-center gap-2.5">
        <div className="relative w-11 h-14 rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] flex items-center justify-center shrink-0 overflow-hidden">
          {media?.imageUrl && !imgBroken ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={media.imageUrl}
                alt={media.title || "Cover"}
                referrerPolicy="no-referrer"
                onError={() => setImgBroken(true)}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...media,
                    imageUrl: undefined,
                  })
                }
                aria-label="Remove cover image"
                className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#2F261E]/80 text-[#FAF5EA] flex items-center justify-center"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </>
          ) : (
            <span style={{ color: activeOpt?.accent ?? "#7E7870" }}>
              <MediaTypeIcon type={media?.type ?? "book"} className="w-5 h-5" />
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={media?.title ?? ""}
              onChange={(e) => {
                setImgBroken(false);
                onChange({
                  type: media?.type ?? "book",
                  title: e.target.value,
                  rating: media?.rating,
                  imageUrl: undefined,
                });
              }}
              placeholder="Title (e.g. Spirited Away, Undertale)..."
              className="flex-1 min-w-0 rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-2.5 py-1.5 text-xs text-[#2F261E] focus:outline-none focus:border-[#8D7B68]"
            />

            <button
              type="button"
              disabled={!media?.title?.trim() || fetching}
              onClick={() =>
                media?.title && void fetchCover(media.title, media.type ?? "book")
              }
              title="Fetch cover image"
              aria-label="Fetch cover image"
              className="shrink-0 w-8 h-8 rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] flex items-center justify-center text-[#5A4C3E] hover:border-[#8D7B68] disabled:opacity-45"
            >
              {fetching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ImageDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[10px] text-[#8A7865]">
              {fetching ? "Finding cover..." : "Tap image icon to fetch cover"}
            </span>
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
                        imageUrl: media?.imageUrl,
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
      </div>
    </div>
  );
}
