"use client";

import React, { useEffect, useRef, useState } from "react";
import { Heart, Loader2, Search, X } from "lucide-react";
import { MediaTypeIcon } from "@/components/craft/CraftIcons";
import { MEDIA_OPTIONS } from "@/lib/defaults";
import type { MediaEntry, MediaType } from "@/types/journal";

interface MediaEditorFieldsProps {
  media?: MediaEntry;
  onChange: (next: MediaEntry | undefined) => void;
  titleLabel?: string;
  disabled?: boolean;
}

export function MediaEditorFields({
  media,
  onChange,
  titleLabel = "Media / Outing",
  disabled = false,
}: MediaEditorFieldsProps) {
  const [fetching, setFetching] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);
  const [candidates, setCandidates] = useState<string[]>([]);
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
      const data = (await res.json()) as {
        imageUrl?: string | null;
        images?: string[];
      };
      const foundList = data.images ?? (data.imageUrl ? [data.imageUrl] : []);
      setCandidates(foundList);
      if (data.imageUrl && mediaRef.current?.title.trim() === trimmed) {
        onChangeRef.current({
          ...(mediaRef.current ?? { type: targetType, title: trimmed }),
          imageUrl: data.imageUrl,
        });
      }
    } catch {
      setCandidates([]);
    } finally {
      setFetching(false);
    }
  };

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
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A4C3E]">
          {titleLabel}
        </span>
        {media && !disabled && (
          <button
            type="button"
            onClick={() => {
              lastLookedUpRef.current = "";
              setCandidates([]);
              onChange(undefined);
            }}
            className="text-[11px] font-semibold text-[#9E4F4F]"
          >
            Clear
          </button>
        )}
      </div>

      {/* Category Chips */}
      <div className="flex flex-wrap gap-1">
        {MEDIA_OPTIONS.map((opt) => {
          const selected = media?.type === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() =>
                onChange({
                  type: opt.id as MediaType,
                  title: media?.title ?? "",
                  rating: media?.rating,
                  imageUrl: media?.imageUrl,
                })
              }
              className={[
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-70",
                selected
                  ? "border-[#2F261E] bg-[#FFF4E0] ring-1 ring-[#2F261E]"
                  : "border-[#E4D9C3] bg-[#FAF5EA] text-[#5A4C3E]",
              ].join(" ")}
            >
              <span style={{ color: opt.accent }}>
                <MediaTypeIcon type={opt.id} className="w-3.5 h-3.5" />
              </span>
              {opt.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Bigger, Full-Width Title / Specific Search Box */}
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          readOnly={disabled}
          disabled={disabled}
          value={media?.title ?? ""}
          onChange={(e) => {
            setImgBroken(false);
            setCandidates([]);
            onChange({
              type: media?.type ?? "book",
              title: e.target.value,
              rating: media?.rating,
              imageUrl: undefined,
            });
          }}
          placeholder={disabled ? "No title logged" : "Search exact title, season, author, or year..."}
          className="flex-1 min-w-0 rounded-xl border border-[#D8CBB4] bg-[#FAF5EA] px-3 py-2.5 text-[15px] font-medium text-[#2F261E] placeholder:text-[#9A8A78] focus:outline-none focus:border-[#2F261E] disabled:opacity-75"
        />

        {!disabled && (
          <button
            type="button"
            disabled={!media?.title?.trim() || fetching}
          onClick={() =>
            media?.title && void fetchCover(media.title, media.type ?? "book")
          }
          title="Fetch cover image"
          aria-label="Fetch cover image"
          className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#2F261E] px-3 py-2.5 text-xs font-bold text-[#FAF5EA] hover:bg-[#43372C] disabled:opacity-45"
        >
          {fetching ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Search className="w-4 h-4" />
          )}
          <span>Find</span>
        </button>
        )}
      </div>

      {/* Cover Preview (or Colored Emoji-Style Category Placeholder) + Rating */}
      <div className="flex items-center gap-3">
        <div
          style={
            !media?.imageUrl || imgBroken
              ? {
                  backgroundColor: `${activeOpt?.accent ?? "#7E7870"}24`,
                  borderColor: `${activeOpt?.accent ?? "#7E7870"}55`,
                  color: activeOpt?.accent ?? "#7E7870",
                }
              : undefined
          }
          className="relative w-12 h-14 rounded-lg border flex flex-col items-center justify-center shrink-0 overflow-hidden"
        >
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
              {!disabled && (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...media,
                      imageUrl: undefined,
                    })
                  }
                  aria-label="Remove cover image"
                  className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#2F261E]/85 text-[#FAF5EA] flex items-center justify-center"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </>
          ) : (
            <MediaTypeIcon type={media?.type ?? "book"} className="w-6 h-6" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-1.5">
          {candidates.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {candidates.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => {
                    setImgBroken(false);
                    if (media) onChange({ ...media, imageUrl: url });
                  }}
                  className={[
                    "w-8 h-10 rounded border overflow-hidden shrink-0 transition",
                    media?.imageUrl === url
                      ? "border-[#2F261E] ring-1 ring-[#2F261E]"
                      : "border-[#D8CBB4] opacity-75 hover:opacity-100",
                  ].join(" ")}
                  aria-label={`Cover option ${idx + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`Option ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#766859] truncate">
              {fetching
                ? "Searching..."
                : media?.imageUrl && !imgBroken
                  ? candidates.length > 1
                    ? "Tap a cover option above"
                    : "Cover saved"
                  : `${activeOpt?.label ?? "Media"} placeholder`}
            </span>

            <div className="flex items-center gap-0.5 shrink-0">
              {([1, 2, 3, 4, 5] as const).map((star) => {
                const active = (media?.rating ?? 0) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        type: media?.type ?? "book",
                        title: media?.title ?? "",
                        rating: media?.rating === star ? undefined : star,
                        imageUrl: media?.imageUrl,
                      })
                    }
                    aria-label={`Rate ${star} hearts`}
                    className="p-0.5 disabled:opacity-80"
                  >
                    <Heart
                      className={[
                        "w-4 h-4 transition",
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
