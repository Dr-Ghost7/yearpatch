"use client";

import { useCallback, useRef, useState } from "react";
import type React from "react";
import { isEditableDateKey } from "@/lib/dateGrid";
import { useJournalStore } from "@/store/useJournalStore";
import type { DateKey, HandStroke } from "@/types/journal";

export const ERASER_BRUSH_ID = "__eraser__";

export interface LiveStrokeState {
  dateKey: string;
  stroke: HandStroke;
}

interface HandPainterCallbacks {
  onStroke?: (dateKey: DateKey, brushId: string, points: [number, number][]) => void;
  onTap?: (dateKey: DateKey, brushId: string) => void;
  onErase?: (dateKey: DateKey) => void;
}

/**
 * Shared pointer-painting controller for hand-coloring inside any [data-date-key] square.
 * Coordinates are normalized into the 36x36 SVG viewBox so strokes look identical
 * across both the compact Year Grid and the larger Month Spread.
 */
export function useHandPainter(
  brushId: string | null,
  callbacks?: HandPainterCallbacks
) {
  const appendHandStroke = useJournalStore((s) => s.appendHandStroke);
  const paintMoodOnDate = useJournalStore((s) => s.paintMoodOnDate);
  const eraseMoodOnDate = useJournalStore((s) => s.eraseMoodOnDate);

  const onStroke = callbacks?.onStroke ?? appendHandStroke;
  const onTap = callbacks?.onTap ?? paintMoodOnDate;
  const onErase = callbacks?.onErase ?? eraseMoodOnDate;

  const [liveStroke, setLiveStroke] = useState<LiveStrokeState | null>(null);
  const activeRef = useRef<LiveStrokeState | null>(null);
  const isDrawingRef = useRef(false);

  const hitTestCell = (clientX: number, clientY: number) => {
    const el = document.elementFromPoint(clientX, clientY);
    const cell = el?.closest("[data-date-key]") as HTMLElement | null;
    const dateKey = cell?.dataset.dateKey;
    if (!cell || !dateKey) return null;
    if (!isEditableDateKey(dateKey, useJournalStore.getState().todayKey)) return null;

    const rect = cell.getBoundingClientRect();
    const x = Math.min(34, Math.max(2, ((clientX - rect.left) / rect.width) * 36));
    const y = Math.min(34, Math.max(2, ((clientY - rect.top) / rect.height) * 36));
    return {
      dateKey,
      point: [Number(x.toFixed(1)), Number(y.toFixed(1))] as [number, number],
    };
  };

  const commitActiveStroke = useCallback(() => {
    const current = activeRef.current;
    if (!current) return;
    activeRef.current = null;
    setLiveStroke(null);

    if (current.stroke.moodId === ERASER_BRUSH_ID) {
      onErase(current.dateKey);
      return;
    }

    if (current.stroke.points.length <= 1) {
      onTap(current.dateKey, current.stroke.moodId);
      return;
    }

    onStroke(current.dateKey, current.stroke.moodId, current.stroke.points);
  }, [onErase, onStroke, onTap]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (!brushId) return;
      const hit = hitTestCell(e.clientX, e.clientY);
      if (!hit) return;

      isDrawingRef.current = true;
      if (brushId === ERASER_BRUSH_ID) {
        onErase(hit.dateKey);
        activeRef.current = {
          dateKey: hit.dateKey,
          stroke: { moodId: ERASER_BRUSH_ID, points: [hit.point] },
        };
        return;
      }

      const next: LiveStrokeState = {
        dateKey: hit.dateKey,
        stroke: { moodId: brushId, points: [hit.point] },
      };
      activeRef.current = next;
      setLiveStroke(next);
    },
    [brushId, onErase]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (!brushId || !isDrawingRef.current) return;
      const hit = hitTestCell(e.clientX, e.clientY);
      if (!hit) return;

      if (brushId === ERASER_BRUSH_ID) {
        onErase(hit.dateKey);
        return;
      }

      const current = activeRef.current;
      if (!current || current.dateKey !== hit.dateKey) {
        if (current) commitActiveStroke();
        const fresh: LiveStrokeState = {
          dateKey: hit.dateKey,
          stroke: { moodId: brushId, points: [hit.point] },
        };
        activeRef.current = fresh;
        setLiveStroke(fresh);
        return;
      }

      const pts = current.stroke.points;
      const last = pts[pts.length - 1];
      const dx = hit.point[0] - last[0];
      const dy = hit.point[1] - last[1];
      if (dx * dx + dy * dy < 1.5) return;

      const updated: LiveStrokeState = {
        dateKey: current.dateKey,
        stroke: {
          moodId: current.stroke.moodId,
          points: [...pts, hit.point],
        },
      };
      activeRef.current = updated;
      setLiveStroke(updated);
    },
    [brushId, commitActiveStroke, onErase]
  );

  const onPointerEnd = useCallback(() => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    commitActiveStroke();
  }, [commitActiveStroke]);

  return {
    liveStroke,
    bindPointerHandlers: brushId
      ? {
          onPointerDown,
          onPointerMove,
          onPointerUp: onPointerEnd,
          onPointerCancel: onPointerEnd,
          onPointerLeave: onPointerEnd,
        }
      : {},
  };
}
