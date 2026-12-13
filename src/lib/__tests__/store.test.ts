import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addDaysToDateKey, getLocalTodayKey } from "@/lib/dateGrid";
import { useJournalStore } from "@/store/useJournalStore";

describe("useJournalStore hand-painting and erasing", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("appends freehand strokes and erases them cleanly for today", () => {
    const store = useJournalStore.getState();
    store.resetBlankJournal();
    const today = getLocalTodayKey();

    store.appendHandStroke(today, "cozy", [
      [5, 8],
      [14, 18],
      [28, 24],
    ]);

    let entry = useJournalStore.getState().entries[today];
    expect(entry?.moodId).toBe("cozy");
    expect(entry?.strokes).toHaveLength(1);
    expect(entry?.strokes?.[0]?.points).toHaveLength(3);

    // Keep weather when erasing only mood/strokes
    store.upsertDayEntry(today, { weather: "sunny" });
    store.eraseMoodOnDate(today);

    entry = useJournalStore.getState().entries[today];
    expect(entry?.moodId).toBeUndefined();
    expect(entry?.strokes).toBeUndefined();
    expect(entry?.weather).toBe("sunny");

    // Erase removes entry completely if no other fields exist
    store.upsertDayEntry(today, { weather: undefined });
    expect(useJournalStore.getState().entries[today]).toBeUndefined();
  });

  it("toggles cover lock and formats all diary memory", async () => {
    const today = getLocalTodayKey();
    expect(useJournalStore.getState().isCoverClosed).toBe(true);
    useJournalStore.getState().openCover();
    expect(useJournalStore.getState().isCoverClosed).toBe(false);

    useJournalStore.getState().upsertDayEntry(today, { moodId: "calm" });
    useJournalStore.getState().updateSettings({ title: "Custom Book" });

    await useJournalStore.getState().formatAllMemory();
    const state = useJournalStore.getState();
    expect(state.entries).toEqual({});
    expect(state.settings.title).toBe("YearPatch");

    state.closeCover();
    expect(useJournalStore.getState().isCoverClosed).toBe(true);
  });

  it("supports freehand strokes and erasing on add-on trackers for today", () => {
    const store = useJournalStore.getState();
    store.resetBlankJournal();
    const today = getLocalTodayKey();

    store.appendTrackerStroke(today, "energy", "5", [
      [4, 4],
      [20, 18],
    ]);
    let entry = useJournalStore.getState().entries[today];
    expect(entry?.energy).toBe(5);
    expect(entry?.customStrokes?.energy).toHaveLength(1);

    store.eraseTrackerOnDate(today, "energy");
    entry = useJournalStore.getState().entries[today];
    expect(entry).toBeUndefined();
  });

  it("supports drag-to-rotate exact angles and step rotation on decorations", () => {
    const store = useJournalStore.getState();
    store.resetBlankJournal();

    store.addDecoration({
      pageKey: "cover",
      kind: "washi",
      assetId: "washi-gingham",
      x: 50,
      y: 30,
      rotation: 0,
    });
    const dec = useJournalStore.getState().decorations[0];
    expect(dec).toBeDefined();

    store.rotateDecoration(dec.id, -42);
    expect(useJournalStore.getState().decorations[0]?.rotation).toBe(318);

    store.rotateDecoration(dec.id);
    expect(useJournalStore.getState().decorations[0]?.rotation).toBe(333);

    store.scaleDecoration(dec.id);
    expect(useJournalStore.getState().decorations[0]?.scale).toBe(1.3);
    store.scaleDecoration(dec.id);
    expect(useJournalStore.getState().decorations[0]?.scale).toBe(0.8);
    store.scaleDecoration(dec.id);
    expect(useJournalStore.getState().decorations[0]?.scale).toBe(1);

    store.scaleDecoration(dec.id, 1.65);
    expect(useJournalStore.getState().decorations[0]?.scale).toBe(1.65);
    store.scaleDecoration(dec.id, 4);
    expect(useJournalStore.getState().decorations[0]?.scale).toBe(2);
  });

  it("allows adding up to 8 moods and removing down to 2 moods", () => {
    const store = useJournalStore.getState();
    store.resetBlankJournal();

    const startCount = useJournalStore.getState().settings.moods.length;
    expect(startCount).toBe(6);

    store.addMood({ id: "excited", label: "Excited", color: "#F6C86E", pattern: "dots" });
    store.addMood({ id: "chill", label: "Chill", color: "#7CC6C4", pattern: "diagonal" });
    store.addMood({ id: "extra", label: "Extra", color: "#000000", pattern: "solid" });
    expect(useJournalStore.getState().settings.moods).toHaveLength(8);

    while (useJournalStore.getState().settings.moods.length > 2) {
      const firstId = useJournalStore.getState().settings.moods[0]!.id;
      useJournalStore.getState().removeMood(firstId);
    }
    expect(useJournalStore.getState().settings.moods).toHaveLength(2);
    useJournalStore.getState().removeMood(useJournalStore.getState().settings.moods[0]!.id);
    expect(useJournalStore.getState().settings.moods).toHaveLength(2);
  });

  it("creates up to 3 custom categories with up to 6 color/pattern options each", () => {
    const store = useJournalStore.getState();
    store.resetBlankJournal();
    expect(useJournalStore.getState().settings.customTrackers).toHaveLength(0);

    store.addCustomTracker();
    store.addCustomTracker();
    store.addCustomTracker();
    store.addCustomTracker();
    expect(useJournalStore.getState().settings.customTrackers).toHaveLength(3);

    const first = useJournalStore.getState().settings.customTrackers[0]!;
    expect(first.enabled).toBe(true);
    expect(first.options).toHaveLength(2);

    store.updateCustomTracker(first.id, {
      options: Array.from({ length: 8 }, (_, idx) => ({
        id: `opt-${idx}`,
        label: `Choice ${idx + 1}`,
        color: "#0072B2",
        pattern: "dots" as const,
      })),
    });
    expect(useJournalStore.getState().settings.customTrackers[0]?.options).toHaveLength(6);

    store.setPage(first.id as "custom-1");
    store.removeCustomTracker(first.id);
    expect(useJournalStore.getState().settings.customTrackers).toHaveLength(2);
    expect(useJournalStore.getState().currentPage).toBe("year");
  });

  it("keeps noteStickerId when selected on an empty day before typing a note", () => {
    const store = useJournalStore.getState();
    store.resetBlankJournal();
    const today = getLocalTodayKey();

    store.upsertDayEntry(today, { noteStickerId: "sticker-heart-stamp" });
    expect(useJournalStore.getState().entries[today]?.noteStickerId).toBe(
      "sticker-heart-stamp"
    );

    store.upsertDayEntry(today, { noteStickerId: undefined });
    expect(useJournalStore.getState().entries[today]).toBeUndefined();
  });

  it("allows editing today and yesterday (48h grace window) and locks older/future days", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 9, 23, 59, 50));

    const store = useJournalStore.getState();
    store.resetBlankJournal();
    store.refreshTodayKey();

    const dec9 = "2026-12-09";
    const dec8 = addDaysToDateKey(dec9, -1);
    const dec7 = addDaysToDateKey(dec9, -2);
    const dec10 = addDaysToDateKey(dec9, 1);

    // Reject 2+ days ago and future mutations
    store.paintMoodOnDate(dec7, "radiant");
    store.appendHandStroke(dec7, "cozy", [[4, 4], [20, 20]]);
    store.upsertDayEntry(dec7, { weather: "sunny", energy: 5 });
    store.setTrackerValue(dec7, "focus", "done");
    store.paintMoodOnDate(dec10, "calm");
    store.upsertDayEntry(dec10, { highlightNote: "Future note" });

    expect(useJournalStore.getState().entries[dec7]).toBeUndefined();
    expect(useJournalStore.getState().entries[dec10]).toBeUndefined();

    // Allow yesterday (Dec 8) during grace period and today (Dec 9)
    store.paintMoodOnDate(dec8, "calm");
    store.paintMoodOnDate(dec9, "radiant");
    expect(useJournalStore.getState().entries[dec8]?.moodId).toBe("calm");
    expect(useJournalStore.getState().entries[dec9]?.moodId).toBe("radiant");

    // Advance past midnight -> Dec 10 is today, Dec 9 stays editable as yesterday, Dec 8 locks
    vi.setSystemTime(new Date(2026, 11, 10, 0, 0, 5));
    useJournalStore.getState().refreshTodayKey();
    expect(useJournalStore.getState().todayKey).toBe(dec10);

    // Dec 8 is now locked
    useJournalStore.getState().eraseMoodOnDate(dec8);
    useJournalStore.getState().clearDayEntry(dec8);
    useJournalStore.getState().upsertDayEntry(dec8, { moodId: "tired" });
    expect(useJournalStore.getState().entries[dec8]?.moodId).toBe("calm");

    // Dec 9 stays editable throughout Dec 10
    useJournalStore.getState().upsertDayEntry(dec9, { weather: "sunny" });
    expect(useJournalStore.getState().entries[dec9]?.weather).toBe("sunny");

    // Dec 10 is now editable
    useJournalStore.getState().paintMoodOnDate(dec10, "calm");
    expect(useJournalStore.getState().entries[dec10]?.moodId).toBe("calm");
  });

  it("rolls activeYear forward on hydrate when opening in 2027 while keeping 2026 data", async () => {
    const { saveJournalToIndexedDB } = await import("@/lib/storage");
    const { createDefaultSettings } = await import("@/lib/defaults");

    await saveJournalToIndexedDB({
      settings: createDefaultSettings(2026),
      entries: {
        "2026-12-31": {
          date: "2026-12-31",
          moodId: "radiant",
          scribbleSeed: 9,
          updatedAt: "2026-12-31T20:00:00.000Z",
        },
      },
      decorations: [],
      initialized: true,
    });

    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2027, 0, 2, 10, 0, 0)); // Jan 2, 2027
    useJournalStore.setState({ hydrated: false });
    await useJournalStore.getState().hydrate();

    const state = useJournalStore.getState();
    expect(state.todayKey).toBe("2027-01-02");
    expect(state.settings.activeYear).toBe(2027);
    expect(state.activeMonth).toBe(1);
    expect(state.entries["2026-12-31"]?.moodId).toBe("radiant");
  });

  it("saves, validates, and clears 3-press shape lock patterns", () => {
    const store = useJournalStore.getState();
    store.resetBlankJournal();

    expect(useJournalStore.getState().settings.coverLockPattern).toBeUndefined();

    store.setCoverLockPattern(["triangle", "triangle", "heart"]);
    expect(useJournalStore.getState().settings.coverLockPattern).toEqual([
      "triangle",
      "triangle",
      "heart",
    ]);

    store.setCoverLockPattern(["star", "star"]);
    expect(useJournalStore.getState().settings.coverLockPattern).toBeUndefined();

    store.setCoverLockPattern(["star", "star", "star"]);
    expect(useJournalStore.getState().settings.coverLockPattern).toEqual([
      "star",
      "star",
      "star",
    ]);

    store.openCover();
    expect(useJournalStore.getState().isCoverClosed).toBe(false);
    store.closeCover();
    expect(useJournalStore.getState().isCoverClosed).toBe(true);
    expect(useJournalStore.getState().settings.coverLockPattern).toEqual([
      "star",
      "star",
      "star",
    ]);
  });

  it("remembers cover doodle unlock even after clearing ink strokes", () => {
    const store = useJournalStore.getState();
    store.resetBlankJournal();

    expect(useJournalStore.getState().settings.hasDoodledCover).toBeFalsy();
    store.updateSettings({
      coverDoodle: [{ color: "#2F261E", points: [[10, 10], [30, 30]] }],
    });
    expect(useJournalStore.getState().settings.hasDoodledCover).toBe(true);

    store.updateSettings({ coverDoodle: [] });
    expect(useJournalStore.getState().settings.coverDoodle).toEqual([]);
    expect(useJournalStore.getState().settings.hasDoodledCover).toBe(true);
  });
});
