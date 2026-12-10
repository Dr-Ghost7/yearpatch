"use client";

import { create } from "zustand";
import {
  createDefaultSettings,
  CUSTOM_COLOR_SWATCHES,
  PATTERN_OPTIONS,
} from "@/lib/defaults";
import {
  getLocalTodayKey,
  isEditableDateKey,
  sanitizeOneWord,
  seedFromDateKey,
} from "@/lib/dateGrid";
import {
  formatJournalIndexedDB,
  loadJournalFromIndexedDB,
  parseAndValidateJournalImport,
  requestPersistentStorage,
  saveJournalToIndexedDB,
  serializeJournalExport,
} from "@/lib/storage";
import type {
  CustomTrackerConfig,
  DateKey,
  DayEntry,
  JournalSettings,
  LockShape,
  MoodOption,
  OptionalPagesEnabled,
  PageId,
  PlacedDecoration,
} from "@/types/journal";

interface JournalStoreState {
  hydrated: boolean;
  todayKey: DateKey;
  isCoverClosed: boolean;
  currentPage: PageId;
  activeMonth: number; // 1..12
  selectedDate: DateKey | null;
  selectedMediaDate: DateKey | null;
  selectedNoteDate: DateKey | null;
  activeBrushMoodId: string | null; // null = inspect/tap mode, string = scribble brush active
  justScribbledDates: Record<DateKey, number>; // timestamp to trigger SVG draw animation
  settings: JournalSettings;
  entries: Record<DateKey, DayEntry>;
  decorations: PlacedDecoration[];

  hydrate: () => Promise<void>;
  refreshTodayKey: () => void;
  openCover: () => void;
  closeCover: () => void;
  setPage: (page: PageId) => void;
  setActiveMonth: (month: number) => void;
  setActiveYear: (year: number) => void;
  openDaySheet: (dateKey: DateKey | null) => void;
  openMediaSheet: (dateKey: DateKey | null) => void;
  openNoteSheet: (dateKey: DateKey | null) => void;
  setActiveBrushMoodId: (moodId: string | null) => void;

  paintMoodOnDate: (dateKey: DateKey, moodId: string) => void;
  appendHandStroke: (dateKey: DateKey, moodId: string, points: [number, number][]) => void;
  eraseMoodOnDate: (dateKey: DateKey) => void;
  appendTrackerStroke: (
    dateKey: DateKey,
    trackerId: string,
    optionId: string,
    points: [number, number][]
  ) => void;
  setTrackerValue: (dateKey: DateKey, trackerId: string, optionId: string) => void;
  eraseTrackerOnDate: (dateKey: DateKey, trackerId: string) => void;
  upsertDayEntry: (dateKey: DateKey, patch: Partial<Omit<DayEntry, "date" | "scribbleSeed">>) => void;
  clearDayEntry: (dateKey: DateKey) => void;

  updateSettings: (patch: Partial<JournalSettings>) => void;
  setCoverLockPattern: (pattern?: LockShape[]) => void;
  updateMood: (moodId: string, patch: Partial<MoodOption>) => void;
  addMood: (mood: MoodOption) => void;
  removeMood: (moodId: string) => void;
  toggleOptionalPage: (key: keyof OptionalPagesEnabled) => void;
  addCustomTracker: () => void;
  removeCustomTracker: (trackerId: string) => void;
  updateCustomTracker: (trackerId: string, patch: Partial<CustomTrackerConfig>) => void;

  addDecoration: (decoration: Omit<PlacedDecoration, "id">) => void;
  moveDecoration: (id: string, x: number, y: number) => void;
  rotateDecoration: (id: string, rotation?: number) => void;
  scaleDecoration: (id: string, nextScale?: number) => void;
  removeDecoration: (id: string) => void;

  exportBackupJson: () => string;
  importBackupJson: (raw: string, mode: "replace" | "merge") => { ok: boolean; message: string };
  resetBlankJournal: () => void;
  formatAllMemory: () => Promise<void>;
}

let persistTimer: ReturnType<typeof setTimeout> | null = null;

function schedulePersist(state: JournalStoreState) {
  if (!state.hydrated) return;
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = null;
    void saveJournalToIndexedDB({
      settings: state.settings,
      entries: state.entries,
      decorations: state.decorations,
      initialized: true,
    });
  }, 150);
}

/**
 * Immediately writes any pending debounced edit to IndexedDB before tab close/backgrounding.
 */
export function flushPendingPersist() {
  if (!persistTimer) return;
  clearTimeout(persistTimer);
  persistTimer = null;
  const state = useJournalStore.getState();
  if (!state.hydrated) return;
  void saveJournalToIndexedDB({
    settings: state.settings,
    entries: state.entries,
    decorations: state.decorations,
    initialized: true,
  });
}

function isEmptyEntry(entry: DayEntry): boolean {
  const hasCustom = Boolean(entry.custom && Object.keys(entry.custom).length > 0);
  const hasCustomStrokes = Boolean(
    entry.customStrokes &&
      Object.values(entry.customStrokes).some((arr) => arr && arr.length > 0)
  );
  return (
    !entry.moodId &&
    (!entry.strokes || entry.strokes.length === 0) &&
    !entry.weather &&
    !entry.energy &&
    !entry.focus &&
    !entry.media &&
    !entry.highlightWord &&
    !entry.highlightNote &&
    !entry.noteStickerId &&
    !hasCustom &&
    !hasCustomStrokes
  );
}

const initialToday = getLocalTodayKey();
const initialMonth = Number(initialToday.slice(5, 7)) || 1;

export const useJournalStore = create<JournalStoreState>((set, get) => ({
  hydrated: false,
  todayKey: getLocalTodayKey(),
  isCoverClosed: true,
  currentPage: "year",
  activeMonth: initialMonth,
  selectedDate: null,
  selectedMediaDate: null,
  selectedNoteDate: null,
  activeBrushMoodId: "radiant",
  justScribbledDates: {},
  settings: createDefaultSettings(),
  entries: {},
  decorations: [],

  hydrate: async () => {
    if (get().hydrated) return;
    const latestToday = getLocalTodayKey();
    const latestYear = Number(latestToday.slice(0, 4));
    const latestMonth = Number(latestToday.slice(5, 7)) || 1;
    void requestPersistentStorage();
    try {
      const loaded = await loadJournalFromIndexedDB();
      const yearChanged =
        Number.isFinite(latestYear) && loaded.settings.activeYear !== latestYear;
      const syncedSettings = yearChanged
        ? { ...loaded.settings, activeYear: latestYear }
        : loaded.settings;
      set({
        hydrated: true,
        todayKey: latestToday,
        activeMonth: yearChanged ? latestMonth : get().activeMonth,
        settings: syncedSettings,
        entries: loaded.entries,
        decorations: loaded.decorations,
      });
      if (yearChanged) {
        schedulePersist(get());
      }
    } catch {
      set({ hydrated: true, todayKey: latestToday });
    }
  },

  refreshTodayKey: () => {
    const nextToday = getLocalTodayKey();
    const state = get();
    const nextYear = Number(nextToday.slice(0, 4));
    const nextMonth = Number(nextToday.slice(5, 7)) || 1;
    const yearChanged =
      Number.isFinite(nextYear) && nextYear !== state.settings.activeYear;
    if (nextToday === state.todayKey && !yearChanged) return;
    set({
      todayKey: nextToday,
      activeMonth: yearChanged ? nextMonth : state.activeMonth,
      settings: yearChanged
        ? { ...state.settings, activeYear: nextYear }
        : state.settings,
    });
    if (yearChanged) {
      schedulePersist(get());
    }
  },

  openCover: () => set({ isCoverClosed: false }),
  closeCover: () =>
    set({
      isCoverClosed: true,
      selectedDate: null,
      selectedMediaDate: null,
      selectedNoteDate: null,
    }),
  setPage: (page) => set({ currentPage: page }),
  setActiveMonth: (month) => set({ activeMonth: Math.min(12, Math.max(1, month)) }),
  setActiveYear: (year) => {
    set((s) => ({
      settings: { ...s.settings, activeYear: year },
    }));
    schedulePersist(get());
  },

  openDaySheet: (dateKey) =>
    set({ selectedDate: dateKey, selectedMediaDate: null, selectedNoteDate: null }),
  openMediaSheet: (dateKey) =>
    set({ selectedMediaDate: dateKey, selectedDate: null, selectedNoteDate: null }),
  openNoteSheet: (dateKey) =>
    set({ selectedNoteDate: dateKey, selectedDate: null, selectedMediaDate: null }),
  setActiveBrushMoodId: (moodId) => set({ activeBrushMoodId: moodId }),

  paintMoodOnDate: (dateKey, moodId) => {
    if (!isEditableDateKey(dateKey, getLocalTodayKey())) return;
    set((s) => {
      const existing = s.entries[dateKey];
      const nextEntry: DayEntry = {
        ...(existing ?? {
          date: dateKey,
          scribbleSeed: seedFromDateKey(dateKey),
          updatedAt: new Date().toISOString(),
        }),
        moodId,
        strokes: undefined,
        updatedAt: new Date().toISOString(),
      };
      return {
        entries: { ...s.entries, [dateKey]: nextEntry },
        justScribbledDates: { ...s.justScribbledDates, [dateKey]: Date.now() },
      };
    });
    schedulePersist(get());
  },

  appendHandStroke: (dateKey, moodId, points) => {
    if (points.length === 0 || !isEditableDateKey(dateKey, getLocalTodayKey())) return;
    set((s) => {
      const existing = s.entries[dateKey];
      const prevStrokes = existing?.strokes ?? [];
      // Keep stroke count bounded per square so storage stays crisp and fast
      const nextStrokes = [...prevStrokes.slice(-29), { moodId, points }];
      const nextEntry: DayEntry = {
        ...(existing ?? {
          date: dateKey,
          scribbleSeed: seedFromDateKey(dateKey),
          updatedAt: new Date().toISOString(),
        }),
        moodId,
        strokes: nextStrokes,
        updatedAt: new Date().toISOString(),
      };
      return {
        entries: { ...s.entries, [dateKey]: nextEntry },
      };
    });
    schedulePersist(get());
  },

  eraseMoodOnDate: (dateKey) => {
    if (!isEditableDateKey(dateKey, getLocalTodayKey())) return;
    set((s) => {
      const existing = s.entries[dateKey];
      if (!existing) return s;
      const cleared: DayEntry = {
        ...existing,
        moodId: undefined,
        strokes: undefined,
        updatedAt: new Date().toISOString(),
      };
      const nextEntries = { ...s.entries };
      if (isEmptyEntry(cleared)) {
        delete nextEntries[dateKey];
      } else {
        nextEntries[dateKey] = cleared;
      }
      return { entries: nextEntries };
    });
    schedulePersist(get());
  },

  appendTrackerStroke: (dateKey, trackerId, optionId, points) => {
    if (points.length === 0 || !isEditableDateKey(dateKey, getLocalTodayKey())) return;
    set((s) => {
      const existing = s.entries[dateKey];
      const prevMap = existing?.customStrokes ?? {};
      const prevStrokes = prevMap[trackerId] ?? [];
      const nextStrokes = [...prevStrokes.slice(-29), { moodId: optionId, points }];

      const patch: Partial<DayEntry> = {
        customStrokes: { ...prevMap, [trackerId]: nextStrokes },
      };
      if (trackerId === "energy") {
        patch.energy = Number(optionId) as DayEntry["energy"];
      } else if (trackerId === "focus") {
        patch.focus = optionId as DayEntry["focus"];
      } else {
        patch.custom = { ...(existing?.custom ?? {}), [trackerId]: optionId };
      }

      const nextEntry: DayEntry = {
        ...(existing ?? {
          date: dateKey,
          scribbleSeed: seedFromDateKey(dateKey),
          updatedAt: new Date().toISOString(),
        }),
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return { entries: { ...s.entries, [dateKey]: nextEntry } };
    });
    schedulePersist(get());
  },

  setTrackerValue: (dateKey, trackerId, optionId) => {
    if (!isEditableDateKey(dateKey, getLocalTodayKey())) return;
    set((s) => {
      const existing = s.entries[dateKey];
      const nextMap = { ...(existing?.customStrokes ?? {}) };
      delete nextMap[trackerId];
      const patch: Partial<DayEntry> = {
        customStrokes: Object.keys(nextMap).length > 0 ? nextMap : undefined,
      };
      if (trackerId === "energy") {
        patch.energy = Number(optionId) as DayEntry["energy"];
      } else if (trackerId === "focus") {
        patch.focus = optionId as DayEntry["focus"];
      } else {
        patch.custom = { ...(existing?.custom ?? {}), [trackerId]: optionId };
      }
      const nextEntry: DayEntry = {
        ...(existing ?? {
          date: dateKey,
          scribbleSeed: seedFromDateKey(dateKey),
          updatedAt: new Date().toISOString(),
        }),
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return { entries: { ...s.entries, [dateKey]: nextEntry } };
    });
    schedulePersist(get());
  },

  eraseTrackerOnDate: (dateKey, trackerId) => {
    if (!isEditableDateKey(dateKey, getLocalTodayKey())) return;
    set((s) => {
      const existing = s.entries[dateKey];
      if (!existing) return s;
      const nextMap = { ...(existing.customStrokes ?? {}) };
      delete nextMap[trackerId];
      const nextCustom = { ...(existing.custom ?? {}) };
      if (trackerId !== "energy" && trackerId !== "focus") {
        delete nextCustom[trackerId];
      }
      const updated: DayEntry = {
        ...existing,
        energy: trackerId === "energy" ? undefined : existing.energy,
        focus: trackerId === "focus" ? undefined : existing.focus,
        custom: Object.keys(nextCustom).length > 0 ? nextCustom : undefined,
        customStrokes: Object.keys(nextMap).length > 0 ? nextMap : undefined,
        updatedAt: new Date().toISOString(),
      };
      const nextEntries = { ...s.entries };
      if (isEmptyEntry(updated)) {
        delete nextEntries[dateKey];
      } else {
        nextEntries[dateKey] = updated;
      }
      return { entries: nextEntries };
    });
    schedulePersist(get());
  },

  upsertDayEntry: (dateKey, patch) => {
    if (!isEditableDateKey(dateKey, getLocalTodayKey())) return;
    set((s) => {
      const existing = s.entries[dateKey];
      const normalizedPatch =
        "highlightWord" in patch
          ? {
              ...patch,
              highlightWord:
                patch.highlightWord !== undefined
                  ? sanitizeOneWord(patch.highlightWord)
                  : undefined,
            }
          : patch;
      const hasMoodChange =
        "moodId" in normalizedPatch && normalizedPatch.moodId !== existing?.moodId;
      const merged: DayEntry = {
        ...(existing ?? {
          date: dateKey,
          scribbleSeed: seedFromDateKey(dateKey),
          updatedAt: new Date().toISOString(),
        }),
        ...normalizedPatch,
        strokes:
          hasMoodChange && !("strokes" in normalizedPatch)
            ? undefined
            : (normalizedPatch.strokes ?? existing?.strokes),
        date: dateKey,
        updatedAt: new Date().toISOString(),
      };
      const nextEntries = { ...s.entries };
      if (isEmptyEntry(merged)) {
        delete nextEntries[dateKey];
      } else {
        nextEntries[dateKey] = merged;
      }
      const nextJustScribbled =
        patch.moodId && patch.moodId !== existing?.moodId
          ? { ...s.justScribbledDates, [dateKey]: Date.now() }
          : s.justScribbledDates;

      return {
        entries: nextEntries,
        justScribbledDates: nextJustScribbled,
      };
    });
    schedulePersist(get());
  },

  clearDayEntry: (dateKey) => {
    if (!isEditableDateKey(dateKey, getLocalTodayKey())) return;
    set((s) => {
      const next = { ...s.entries };
      delete next[dateKey];
      return { entries: next };
    });
    schedulePersist(get());
  },

  updateSettings: (patch) => {
    set((s) => {
      const nextSettings: JournalSettings = { ...s.settings, ...patch };
      if (patch.coverDoodle && patch.coverDoodle.length > 0) {
        nextSettings.hasDoodledCover = true;
      }
      return { settings: nextSettings };
    });
    schedulePersist(get());
  },

  setCoverLockPattern: (pattern) => {
    const clean =
      pattern &&
      pattern.length === 3 &&
      pattern.every((sh) => sh === "star" || sh === "heart" || sh === "triangle")
        ? ([...pattern] as LockShape[])
        : undefined;
    set((s) => ({
      settings: { ...s.settings, coverLockPattern: clean },
    }));
    schedulePersist(get());
  },

  updateMood: (moodId, patch) => {
    set((s) => ({
      settings: {
        ...s.settings,
        moods: s.settings.moods.map((m) => (m.id === moodId ? { ...m, ...patch } : m)),
      },
    }));
    schedulePersist(get());
  },

  addMood: (mood) => {
    set((s) => {
      if (s.settings.moods.length >= 8) return s;
      return {
        settings: {
          ...s.settings,
          moods: [...s.settings.moods, mood],
        },
      };
    });
    schedulePersist(get());
  },

  removeMood: (moodId) => {
    set((s) => {
      if (s.settings.moods.length <= 2) return s;
      return {
        settings: {
          ...s.settings,
          moods: s.settings.moods.filter((m) => m.id !== moodId),
        },
        activeBrushMoodId: s.activeBrushMoodId === moodId ? null : s.activeBrushMoodId,
      };
    });
    schedulePersist(get());
  },

  toggleOptionalPage: (key) => {
    set((s) => ({
      settings: {
        ...s.settings,
        optionalPages: {
          ...s.settings.optionalPages,
          [key]: !s.settings.optionalPages[key],
        },
      },
    }));
    schedulePersist(get());
  },

  addCustomTracker: () => {
    set((s) => {
      if (s.settings.customTrackers.length >= 3) return s;
      const usedIds = new Set(s.settings.customTrackers.map((t) => t.id));
      const slotId =
        (["custom-1", "custom-2", "custom-3"] as const).find((id) => !usedIds.has(id)) ??
        `custom-${Date.now().toString(36)}`;
      const index = s.settings.customTrackers.length;
      const cA = CUSTOM_COLOR_SWATCHES[(index * 2) % CUSTOM_COLOR_SWATCHES.length];
      const cB = CUSTOM_COLOR_SWATCHES[(index * 2 + 1) % CUSTOM_COLOR_SWATCHES.length];
      const newTracker: CustomTrackerConfig = {
        id: slotId,
        name: `Category ${index + 1}`,
        enabled: true,
        options: [
          {
            id: `${slotId}-opt-1`,
            label: "Option 1",
            color: cA,
            pattern: PATTERN_OPTIONS[0].id,
          },
          {
            id: `${slotId}-opt-2`,
            label: "Option 2",
            color: cB,
            pattern: PATTERN_OPTIONS[1].id,
          },
        ],
      };
      return {
        settings: {
          ...s.settings,
          customTrackers: [...s.settings.customTrackers, newTracker],
        },
      };
    });
    schedulePersist(get());
  },

  removeCustomTracker: (trackerId) => {
    set((s) => ({
      currentPage: s.currentPage === trackerId ? "year" : s.currentPage,
      settings: {
        ...s.settings,
        customTrackers: s.settings.customTrackers.filter((t) => t.id !== trackerId),
      },
    }));
    schedulePersist(get());
  },

  updateCustomTracker: (trackerId, patch) => {
    set((s) => ({
      settings: {
        ...s.settings,
        customTrackers: s.settings.customTrackers.map((t) =>
          t.id === trackerId
            ? {
                ...t,
                ...patch,
                options: patch.options ? patch.options.slice(0, 6) : t.options.slice(0, 6),
              }
            : t
        ),
      },
    }));
    schedulePersist(get());
  },

  addDecoration: (decoration) => {
    const id = `dec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({
      decorations: [...s.decorations, { ...decoration, id }],
    }));
    schedulePersist(get());
  },

  moveDecoration: (id, x, y) => {
    set((s) => ({
      decorations: s.decorations.map((d) =>
        d.id === id
          ? {
              ...d,
              x: Math.min(92, Math.max(8, x)),
              y: Math.min(92, Math.max(8, y)),
            }
          : d
      ),
    }));
    schedulePersist(get());
  },

  rotateDecoration: (id, rotation) => {
    set((s) => ({
      decorations: s.decorations.map((d) =>
        d.id === id
          ? {
              ...d,
              rotation:
                rotation !== undefined
                  ? ((Math.round(rotation) % 360) + 360) % 360
                  : (d.rotation + 15) % 360,
            }
          : d
      ),
    }));
    schedulePersist(get());
  },

  scaleDecoration: (id, scale) => {
    const cycle = [1, 1.3, 0.8];
    set((s) => ({
      decorations: s.decorations.map((d) => {
        if (d.id !== id) return d;
        if (scale !== undefined) {
          const clamped = Math.round(Math.min(2.0, Math.max(0.55, scale)) * 100) / 100;
          return { ...d, scale: clamped };
        }
        const curr = d.scale ?? 1;
        const idx = cycle.findIndex((v) => Math.abs(v - curr) < 0.05);
        const nextScale = cycle[(idx + 1) % cycle.length];
        return { ...d, scale: nextScale };
      }),
    }));
    schedulePersist(get());
  },

  removeDecoration: (id) => {
    set((s) => ({
      decorations: s.decorations.filter((d) => d.id !== id),
    }));
    schedulePersist(get());
  },

  exportBackupJson: () => {
    const { settings, entries, decorations } = get();
    return serializeJournalExport({ settings, entries, decorations });
  },

  importBackupJson: (raw, mode) => {
    const result = parseAndValidateJournalImport(raw);
    if (!result.ok) {
      return { ok: false, message: result.error };
    }
    set((s) => {
      if (mode === "replace") {
        return {
          settings: result.payload.settings,
          entries: result.payload.entries,
          decorations: result.payload.decorations,
        };
      }
      return {
        settings: result.payload.settings,
        entries: { ...s.entries, ...result.payload.entries },
        decorations: [
          ...s.decorations,
          ...result.payload.decorations.filter(
            (incoming) => !s.decorations.some((d) => d.id === incoming.id)
          ),
        ],
      };
    });
    schedulePersist(get());
    const count = Object.keys(result.payload.entries).length;
    const warnSuffix =
      result.warnings.length > 0 ? ` (${result.warnings.length} skipped)` : "";
    return {
      ok: true,
      message: `Imported ${count} journal days${warnSuffix}.`,
    };
  },

  resetBlankJournal: () => {
    set((s) => ({
      entries: {},
      decorations: [],
      selectedDate: null,
      selectedMediaDate: null,
      activeBrushMoodId: "radiant",
      settings: {
        ...createDefaultSettings(s.settings.activeYear),
      },
    }));
    schedulePersist(get());
  },

  formatAllMemory: async () => {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    await formatJournalIndexedDB();
    set({
      todayKey: getLocalTodayKey(),
      entries: {},
      decorations: [],
      selectedDate: null,
      selectedMediaDate: null,
      selectedNoteDate: null,
      activeBrushMoodId: "radiant",
      currentPage: "year",
      justScribbledDates: {},
      settings: createDefaultSettings(),
    });
  },
}));
