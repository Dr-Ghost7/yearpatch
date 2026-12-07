"use client";

import React, { useRef, useState } from "react";
import { RotateCw, X } from "lucide-react";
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
  const rotateDecoration = useJournalStore((s) => s.rotateDecoration);
  const removeDecoration = useJournalStore((s) => s.removeDecoration);
  const containerRef = useRef<HTMLDivElement>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const pageDecorations = decorations.filter((d) => d.pageKey === pageKey);

  const updateDragPosition = (clientX: number, clientY: number) => {
    if (!draggingId || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    moveDecoration(draggingId, x, y);
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={(e) => updateDragPosition(e.clientX, e.clientY)}
      onPointerUp={() => setDraggingId(null)}
      onPointerCancel={() => setDraggingId(null)}
      className={[
        "absolute inset-0 overflow-hidden",
        decorateMode ? "z-20 pointer-events-auto" : "z-20 pointer-events-none",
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
              setDraggingId(dec.id);
            }}
            className={[
              "absolute select-none touch-none",
              decorateMode
                ? "pointer-events-auto cursor-grab active:cursor-grabbing ring-1 ring-dashed ring-[#C85A32]/80 rounded-lg p-1 bg-[#FAF5EA]/25"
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
              <>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    rotateDecoration(dec.id);
                  }}
                  aria-label="Rotate decoration"
                  className="absolute -top-2.5 -left-2.5 w-5 h-5 rounded-full bg-[#FAF5EA] border border-[#2F261E] text-[#2F261E] flex items-center justify-center shadow"
                >
                  <RotateCw className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeDecoration(dec.id);
                  }}
                  aria-label="Remove decoration"
                  className="absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-[#2F261E] text-[#FAF5EA] flex items-center justify-center shadow"
                >
                  <X className="w-3 h-3" />
                </button>
              </>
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
    <div className="rounded-xl border border-[#CBBBA0] bg-[#FFFDF7]/98 p-2.5 shadow-lg max-h-[225px] overflow-y-auto space-y-2.5">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold text-[#2F261E]">
          Tap to place, then drag or tilt on the page
        </p>
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-wider font-semibold text-[#766859] mb-1">
          Washi Tape
        </p>
        <div className="flex flex-wrap gap-1.5">
          {WASHI_TAPES.map((tape) => (
            <button
              key={tape.id}
              type="button"
              onClick={() =>
                addDecoration({
                  pageKey,
                  kind: "washi",
                  assetId: tape.id,
                  x: 34 + Math.random() * 32,
                  y: 26 + Math.random() * 30,
                  rotation: Math.round((Math.random() - 0.5) * 14),
                })
              }
              className="flex flex-col items-center gap-0.5 rounded-lg border border-[#E4D9C3] bg-[#FAF5EA] px-1.5 py-1 hover:border-[#B69F83] active:scale-95"
            >
              <WashiStripGraphic assetId={tape.id} />
              <span className="text-[9px] font-semibold text-[#5A4C3E]">{tape.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-wider font-semibold text-[#766859] mb-1">
          Stickers
        </p>
        <div className="grid grid-cols-3 gap-1.5">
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
                  x: 32 + Math.random() * 36,
                  y: 26 + Math.random() * 32,
                  rotation: Math.round((Math.random() - 0.5) * 18),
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
              <span className="text-[10px] font-bold text-[#2F261E] leading-tight">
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
  );
}
