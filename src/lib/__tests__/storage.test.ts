import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { createDefaultSettings } from "@/lib/defaults";
import {
  loadJournalFromIndexedDB,
  parseAndValidateJournalImport,
  saveJournalToIndexedDB,
  serializeJournalExport,
} from "@/lib/storage";

describe("journal JSON import/export and IndexedDB persistence", () => {
  it("roundtrips exported JSON cleanly", () => {
    const settings = createDefaultSettings(2026);
    settings.themeMode = "dark";
    settings.coverTheme = "sage";
    const json = serializeJournalExport({
      settings,
      entries: {
        "2026-05-12": {
          date: "2026-05-12",
          moodId: "calm",
          strokes: [
            { moodId: "calm", points: [[4, 6], [18, 12], [30, 26]] },
          ],
          weather: "rain",
          energy: 4,
          focus: "done",
          media: {
            type: "anime",
            title: "Mushishi",
            rating: 5,
            imageUrl: "https://cdn.myanimelist.net/images/anime/2/73862.jpg",
          },
          highlightWord: "Tea",
          highlightNote: "Quiet rain while reading.",
          noteStickerId: "sticker-first-day",
          scribbleSeed: 42,
          updatedAt: "2026-05-12T20:00:00.000Z",
        },
      },
      decorations: [
        {
          id: "d1",
          pageKey: "cover",
          kind: "washi",
          assetId: "washi-gingham",
          x: 20,
          y: 12,
          rotation: -4,
        },
      ],
    });

    const parsed = parseAndValidateJournalImport(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.warnings).toHaveLength(0);
      expect(parsed.payload.settings.themeMode).toBe("dark");
      expect(parsed.payload.settings.coverTheme).toBe("sage");
      expect(parsed.payload.entries["2026-05-12"]?.media?.title).toBe("Mushishi");
      expect(parsed.payload.entries["2026-05-12"]?.media?.imageUrl).toBe(
        "https://cdn.myanimelist.net/images/anime/2/73862.jpg"
      );
      expect(parsed.payload.entries["2026-05-12"]?.strokes?.[0]?.points).toHaveLength(3);
      expect(parsed.payload.entries["2026-05-12"]?.noteStickerId).toBe(
        "sticker-first-day"
      );
      expect(parsed.payload.decorations).toHaveLength(1);
    }
  });

  it("skips invalid calendar dates and rejects bad schema versions", () => {
    const invalidJson = JSON.stringify({
      schemaVersion: 1,
      exportedAt: "2026-01-01T00:00:00Z",
      settings: createDefaultSettings(2025),
      entries: {
        "2025-02-29": { date: "2025-02-29", moodId: "calm", scribbleSeed: 1, updatedAt: "" },
        "2025-03-01": { date: "2025-03-01", moodId: "calm", scribbleSeed: 2, updatedAt: "" },
      },
      decorations: [],
    });

    const res = parseAndValidateJournalImport(invalidJson);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.warnings).toHaveLength(1);
      expect(res.payload.entries["2025-02-29"]).toBeUndefined();
      expect(res.payload.entries["2025-03-01"]).toBeDefined();
    }

    const wrongVersion = parseAndValidateJournalImport(
      JSON.stringify({ schemaVersion: 99, settings: {}, entries: {} })
    );
    expect(wrongVersion.ok).toBe(false);
  });

  it("persists and loads journal state from IndexedDB", async () => {
    const settings = createDefaultSettings(2026);
    settings.title = "Test Sketchbook";
    await saveJournalToIndexedDB({
      settings,
      entries: {
        "2026-06-01": {
          date: "2026-06-01",
          moodId: "radiant",
          weather: "sunny",
          scribbleSeed: 77,
          updatedAt: "2026-06-01T10:00:00.000Z",
        },
      },
      decorations: [],
      initialized: true,
    });

    const loaded = await loadJournalFromIndexedDB();
    expect(loaded.settings.title).toBe("Test Sketchbook");
    expect(loaded.entries["2026-06-01"]?.moodId).toBe("radiant");
    expect(loaded.settings.customTrackers).toEqual([]);
  });

  it("clamps imported custom categories to max 3 and options to max 6", () => {
    const baseSettings = createDefaultSettings(2026);
    const payloadJson = JSON.stringify({
      schemaVersion: 1,
      exportedAt: "2026-01-01T00:00:00Z",
      settings: {
        ...baseSettings,
        customTrackers: Array.from({ length: 5 }, (_, tIdx) => ({
          id: `custom-${tIdx + 1}`,
          name: `Cat ${tIdx + 1}`,
          enabled: true,
          options: Array.from({ length: 9 }, (_, oIdx) => ({
            id: `o-${tIdx}-${oIdx}`,
            label: `Opt ${oIdx + 1}`,
            color: "#009E73",
          })),
        })),
      },
      entries: {},
      decorations: [],
    });

    const res = parseAndValidateJournalImport(payloadJson);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.payload.settings.customTrackers).toHaveLength(3);
      expect(res.payload.settings.customTrackers[0]?.options).toHaveLength(6);
      expect(res.payload.settings.customTrackers[0]?.options[0]?.pattern).toBeDefined();
    }
  });
});
