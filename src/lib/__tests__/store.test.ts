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
  });
});
