import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { useJournalStore } from "@/store/useJournalStore";

describe("useJournalStore hand-painting and erasing", () => {
  it("appends freehand strokes and erases them cleanly", () => {
    const store = useJournalStore.getState();
    store.resetBlankJournal();

    store.appendHandStroke("2026-07-04", "cozy", [
      [5, 8],
      [14, 18],
      [28, 24],
    ]);

    let entry = useJournalStore.getState().entries["2026-07-04"];
    expect(entry?.moodId).toBe("cozy");
    expect(entry?.strokes).toHaveLength(1);
    expect(entry?.strokes?.[0]?.points).toHaveLength(3);

    // Keep weather when erasing only mood/strokes
    store.upsertDayEntry("2026-07-04", { weather: "sunny" });
    store.eraseMoodOnDate("2026-07-04");

    entry = useJournalStore.getState().entries["2026-07-04"];
    expect(entry?.moodId).toBeUndefined();
    expect(entry?.strokes).toBeUndefined();
    expect(entry?.weather).toBe("sunny");

    // Erase removes entry completely if no other fields exist
    store.upsertDayEntry("2026-07-04", { weather: undefined });
    expect(useJournalStore.getState().entries["2026-07-04"]).toBeUndefined();
  });

  it("toggles cover lock and formats all diary memory", async () => {
    expect(useJournalStore.getState().isCoverClosed).toBe(true);
    useJournalStore.getState().openCover();
    expect(useJournalStore.getState().isCoverClosed).toBe(false);

    useJournalStore.getState().upsertDayEntry("2026-08-01", { moodId: "calm" });
    useJournalStore.getState().updateSettings({ title: "Custom Book" });

    await useJournalStore.getState().formatAllMemory();
    const state = useJournalStore.getState();
    expect(state.entries).toEqual({});
    expect(state.settings.title).toBe("YearPatch");

    state.closeCover();
    expect(useJournalStore.getState().isCoverClosed).toBe(true);
  });

  it("supports freehand strokes and erasing on add-on trackers", () => {
    const store = useJournalStore.getState();
    store.resetBlankJournal();

    store.appendTrackerStroke("2026-09-10", "energy", "5", [
      [4, 4],
      [20, 18],
    ]);
    let entry = useJournalStore.getState().entries["2026-09-10"];
    expect(entry?.energy).toBe(5);
    expect(entry?.customStrokes?.energy).toHaveLength(1);

    store.eraseTrackerOnDate("2026-09-10", "energy");
    entry = useJournalStore.getState().entries["2026-09-10"];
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

    store.upsertDayEntry("2026-10-12", { noteStickerId: "sticker-heart-stamp" });
    expect(useJournalStore.getState().entries["2026-10-12"]?.noteStickerId).toBe(
      "sticker-heart-stamp"
    );

    store.upsertDayEntry("2026-10-12", { noteStickerId: undefined });
    expect(useJournalStore.getState().entries["2026-10-12"]).toBeUndefined();
  });
});
