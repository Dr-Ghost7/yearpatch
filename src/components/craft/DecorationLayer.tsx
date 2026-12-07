"use client";

import React, { useRef, useState } from "react";
import { ChevronDown, ChevronUp, Lock, RotateCw, X } from "lucide-react";
import { StickerArtwork } from "@/components/craft/CraftIcons";
import { STICKER_CATALOG, WASHI_TAPES } from "@/lib/stickers";
import { useJournalStore } from "@/store/useJournalStore";
import type { PlacedDecoration } from "@/types/journal";

function WashiStripGraphic({ assetId }: { assetId: string }) {
  const tape = WASHI_TAPES.find((t) => t.id === assetId) ?? WASHI_TAPES[0];

  if (tape.imageSrc) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={tape.imageSrc}
        alt={tape.name}
        className="w-24 h-6 object-contain drop-shadow-xs pointer-events-none"
      />
    );
  }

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
      className="washi-tape w-24 h-6 opacity-90 border-y border-[#8A755E]/20 pointer-events-none"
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
                ? "pointer-events-auto cursor-grab active:cursor-grabbing ring-1 ring-dashed ring-[#C85A32]/85 rounded-lg p-1 bg-[#FAF5EA]/35"
                : "pointer-events-none",
            ].join(" ")}
          >
            {dec.kind === "washi" ? (
              <WashiStripGraphic assetId={dec.assetId} />
            ) : (
              <StickerArtwork
                stickerId={dec.assetId}
                color={stickerDef?.color ?? "#F4A261"}
                imageSrc={stickerDef?.imageSrc}
                name={stickerDef?.name}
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

/**
 * Collapsible floating tray so users can add stickers/washi, then collapse
 * the tray to reach and edit stickers anywhere on the page (including the bottom).
 */
export function DecorationDrawer({ pageKey }: { pageKey: string }) {
  const settings = useJournalStore((s) => s.settings);
  const entries = useJournalStore((s) => s.entries);
  const addDecoration = useJournalStore((s) => s.addDecoration);

  const [tab, setTab] = useState<"stickers" | "washi">("stickers");
  const [collapsed, setCollapsed] = useState(false);

  const ctx = {
    year: settings.activeYear,
    entries,
    moods: settings.moods,
    settings,
  };

  const stickersWithStatus = STICKER_CATALOG.map((sticker) => ({
    ...sticker,
    unlocked: sticker.isUnlocked(ctx),
    progress: sticker.getProgress ? sticker.getProgress(ctx) : undefined,
  }));

  const unlockedCount = stickersWithStatus.filter((s) => s.unlocked).length;

  if (collapsed) {
    return (
      <div className="flex justify-center pointer-events-none">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#CBBBA0] bg-[#FFFDF7]/95 px-3.5 py-1.5 text-[11px] font-bold text-[#2F261E] shadow-lg"
        >
          <ChevronUp className="w-3.5 h-3.5" />
          Show Stickers &amp; Washi ({unlockedCount}/{STICKER_CATALOG.length})
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#CBBBA0] bg-[#FFFDF7]/98 p-2.5 shadow-xl space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-lg bg-[#EFE5D2] p-0.5">
          <button
            type="button"
            onClick={() => setTab("stickers")}
            className={[
              "rounded-md px-2.5 py-1 text-[11px] font-bold transition",
              tab === "stickers"
                ? "bg-[#2F261E] text-[#FAF5EA]"
                : "text-[#6B5B4B]",
            ].join(" ")}
          >
            Stickers ({unlockedCount}/{STICKER_CATALOG.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("washi")}
            className={[
              "rounded-md px-2.5 py-1 text-[11px] font-bold transition",
              tab === "washi" ? "bg-[#2F261E] text-[#FAF5EA]" : "text-[#6B5B4B]",
            ].join(" ")}
          >
            Washi ({WASHI_TAPES.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-label="Hide tray to edit bottom area"
          className="inline-flex items-center gap-1 rounded-full bg-[#EFE5D2] px-2 py-1 text-[10px] font-bold text-[#4D3F32]"
        >
          <span>Hide tray</span>
          <ChevronDown className="w-3 h-3" />
        </button>
      </div>

      {tab === "washi" ? (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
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
                  y: 22 + Math.random() * 24,
                  rotation: Math.round((Math.random() - 0.5) * 14),
                })
              }
              className="shrink-0 flex flex-col items-center gap-1 rounded-xl border border-[#E4D9C3] bg-[#FAF5EA] px-2 py-1.5 hover:border-[#B69F83] active:scale-95"
            >
              <WashiStripGraphic assetId={tape.id} />
              <span className="text-[10px] font-semibold text-[#5A4C3E]">{tape.name}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex items-stretch gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {stickersWithStatus.map((st) => (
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
                  y: 22 + Math.random() * 26,
                  rotation: Math.round((Math.random() - 0.5) * 18),
                })
              }
              title={st.description}
              className={[
                "shrink-0 w-[86px] flex flex-col items-center justify-between text-center rounded-xl border p-1.5 transition relative",
                st.unlocked
                  ? "border-[#E4D9C3] bg-[#FAF5EA] hover:border-[#B69F83] active:scale-95"
                  : "border-dashed border-[#D8CBB4] bg-[#F4EDE0]/70 opacity-65 cursor-not-allowed",
              ].join(" ")}
            >
              {!st.unlocked && (
                <span className="absolute top-1 right-1 text-[#8A7865]">
                  <Lock className="w-2.5 h-2.5" />
                </span>
              )}
              <StickerArtwork
                stickerId={st.id}
                color={st.color}
                imageSrc={st.imageSrc}
                name={st.name}
              />
              <span className="text-[10px] font-bold text-[#2F261E] leading-tight mt-0.5">
                {st.name}
              </span>
              <span className="text-[9px] text-[#766859] leading-tight mt-0.5">
                {st.unlocked
                  ? "Tap to stick"
                  : st.progress
                    ? `${st.description} (${st.progress})`
                    : st.description}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
