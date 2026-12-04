"use client";

import React, { useRef, useState } from "react";
import { X } from "lucide-react";
import { StickerArtwork } from "@/components/craft/CraftIcons";
import { STICKER_CATALOG, WASHI_TAPES } from "@/lib/stickers";
import { useJournalStore } from "@/store/useJournalStore";
import type { PlacedDecoration } from "@/types/journal";

function WashiStripGraphic({ assetId }: { assetId: string }) {
  const tape = WASHI_TAPES.find((t) => t.id === assetId) ?? WASHI_TAPES[0];

  const bgStyle: React.CSSProperties = (() => {
    switch (tape.pattern) {
      case "gingham":
        return {
          backgroundColor: tape.secondary,
          backgroundImage: `linear-gradient(90deg, ${tape.primary}88 50%, transparent 50%), linear-gradient(${tape.primary}88 50%, transparent 50%)`,
          backgroundSize: "10px 10px",
        };
      case "stripes":
        return {
          backgroundColor: tape.secondary,
          backgroundImage: `repeating-linear-gradient(45deg, ${tape.primary}aa, ${tape.primary}aa 5px, transparent 5px, transparent 10px)`,
        };
      case "polka":
        return {
          backgroundColor: tape.primary,
          backgroundImage: `radial-gradient(${tape.secondary}cc 2px, transparent 2px)`,
          backgroundSize: "10px 10px",
        };
      case "floral":
        return {
          backgroundColor: tape.secondary,
          backgroundImage: `linear-gradient(${tape.primary}66 1px, transparent 1px), linear-gradient(90deg, ${tape.primary}66 1px, transparent 1px)`,
          backgroundSize: "8px 8px",
        };
      case "kraft":
      default:
        return {
          backgroundColor: tape.primary,
          backgroundImage: `repeating-linear-gradient(0deg, rgba(255,255,255,0.12) 0px, rgba(255,255,255,0.12) 2px, transparent 2px, transparent 4px)`,
        };
    }
  })();

  return (
    <div
      style={bgStyle}
      className="washi-tape w-24 h-6 opacity-90 border-y border-[#8A755E]/20"
    />
  );
}

export function DecorationLayer({
  pageKey,
  decorateMode,
}: {
  pageKey: string;
  decorateMode: boolean;
}) {
  const decorations = useJournalStore((s) => s.decorations);
  const moveDecoration = useJournalStore((s) => s.moveDecoration);
  const removeDecoration = useJournalStore((s) => s.removeDecoration);
  const containerRef = useRef<HTMLDivElement>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const pageDecorations = decorations.filter((d) => d.pageKey === pageKey);

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingId || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    moveDecoration(draggingId, x, y);
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerUp={() => setDraggingId(null)}
      onPointerCancel={() => setDraggingId(null)}
      className={[
        "absolute inset-0 z-20 overflow-hidden",
        decorateMode ? "pointer-events-auto" : "pointer-events-none",
      ].join(" ")}
    >
      {pageDecorations.map((dec: PlacedDecoration) => {
        const stickerDef = STICKER_CATALOG.find((s) => s.id === dec.assetId);
        return (
          <div
            key={dec.id}
            style={{
              left: `${dec.x}%`,
              top: `${dec.y}%`,
              transform: `translate(-50%, -50%) rotate(${dec.rotation}deg)`,
            }}
            onPointerDown={(e) => {
              if (!decorateMode) return;
              e.stopPropagation();
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              setDraggingId(dec.id);
            }}
            className={[
              "absolute select-none touch-none",
              decorateMode
                ? "pointer-events-auto cursor-grab active:cursor-grabbing ring-1 ring-dashed ring-[#C85A32]/70 rounded-lg p-0.5"
                : "pointer-events-none",
            ].join(" ")}
          >
            {dec.kind === "washi" ? (
              <WashiStripGraphic assetId={dec.assetId} />
            ) : (
              <StickerArtwork
                stickerId={dec.assetId}
                color={stickerDef?.color ?? "#F4A261"}
              />
            )}
            {decorateMode && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeDecoration(dec.id);
                }}
                aria-label="Remove decoration"
                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#2F261E] text-[#FAF5EA] flex items-center justify-center shadow"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function DecorationDrawer({ pageKey }: { pageKey: string }) {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const addDecoration = useJournalStore((s) => s.addDecoration);

  const unlockedStickers = STICKER_CATALOG.map((sticker) => ({
    ...sticker,
    unlocked: sticker.isUnlocked({
      year: settings.activeYear,
      entries,
      moods: settings.moods,
    }),
  }));

  return (
    <div className="mt-3 rounded-xl border border-[#D8CBB4] bg-[#FFFDF7]/95 p-3 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <p className="font-hand text-lg font-bold text-[#2F261E]">
          Washi &amp; Stickers — tap to place, drag to move
        </p>
      </div>

      <div className="space-y-2.5">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-[#766859] mb-1.5">
            Washi Tapes
          </p>
          <div className="flex flex-wrap gap-2">
            {WASHI_TAPES.map((tape) => (
              <button
                key={tape.id}
                type="button"
                onClick={() =>
                  addDecoration({
                    pageKey,
                    kind: "washi",
                    assetId: tape.id,
                    x: 24 + Math.random() * 52,
                    y: 16 + Math.random() * 64,
                    rotation: Math.round((Math.random() - 0.5) * 18),
                  })
                }
                className="flex flex-col items-center gap-1 rounded-lg border border-[#E4D9C3] bg-[#FAF5EA] px-2 py-1.5 hover:border-[#B69F83] active:scale-95"
              >
                <WashiStripGraphic assetId={tape.id} />
                <span className="text-[10px] font-medium text-[#5A4C3E]">{tape.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-[#766859] mb-1.5">
            Stickers (unlock as you log)
          </p>
          <div className="grid grid-cols-3 gap-2">
            {unlockedStickers.map((st) => (
              <button
                key={st.id}
                type="button"
                disabled={!st.unlocked}
                onClick={() =>
                  addDecoration({
                    pageKey,
                    kind: "sticker",
                    assetId: st.id,
                    x: 28 + Math.random() * 44,
                    y: 25 + Math.random() * 50,
                    rotation: Math.round((Math.random() - 0.5) * 20),
                  })
                }
                title={st.description}
                className={[
                  "flex flex-col items-center text-center rounded-lg border p-1.5 transition",
                  st.unlocked
                    ? "border-[#E4D9C3] bg-[#FAF5EA] hover:border-[#B69F83] active:scale-95"
                    : "border-dashed border-[#D8CBB4] bg-[#F4EDE0]/60 opacity-55 cursor-not-allowed",
                ].join(" ")}
              >
                <StickerArtwork stickerId={st.id} color={st.color} />
                <span className="text-[11px] font-semibold text-[#2F261E] leading-tight">
                  {st.name}
                </span>
                <span className="text-[9px] text-[#766859] leading-tight mt-0.5">
                  {st.unlocked ? "Tap to stick" : st.description}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
