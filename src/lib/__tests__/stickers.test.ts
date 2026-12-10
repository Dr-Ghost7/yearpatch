import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_MOODS } from "@/lib/defaults";
import { STICKER_CATALOG, WASHI_TAPES } from "@/lib/stickers";
import type { DayEntry } from "@/types/journal";

function makeEntry(date: string, patch: Partial<DayEntry> = {}): DayEntry {
  return {
    date,
    scribbleSeed: 1,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  };
}

describe("stickers and washi unlock progression", () => {
  it("starts with 2 unlocked stickers and 1 unlocked washi tape", () => {
    const ctx = { year: 2026, entries: {}, moods: DEFAULT_MOODS };
    const unlockedStickers = STICKER_CATALOG.filter((s) => s.isUnlocked(ctx));
    const unlockedWashi = WASHI_TAPES.filter((w) => w.isUnlocked(ctx));

    expect(STICKER_CATALOG).toHaveLength(26);
    expect(unlockedStickers.map((s) => s.id)).toEqual([
      "sticker-first-day",
      "sticker-heart-stamp",
    ]);
    expect(unlockedWashi.map((w) => w.id)).toEqual(["washi-gingham"]);
  });

  it("has matching local PNG files in public/stickers for every sticker", () => {
    for (const sticker of STICKER_CATALOG) {
      expect(sticker.imageSrc).toMatch(/^\/stickers\/.+\.png$/);
      const filePath = path.join(process.cwd(), "public", sticker.imageSrc!);
      expect(fs.existsSync(filePath)).toBe(true);
    }
  });

  it("unlocks entry-count washi tapes and activity stickers accurately", () => {
    const entries: Record<string, DayEntry> = {
      "2026-03-01": makeEntry("2026-03-01", { moodId: "radiant", weather: "sunny", energy: 5, focus: "done" }),
      "2026-03-02": makeEntry("2026-03-02", { moodId: "calm", weather: "cloudy", focus: "done" }),
      "2026-03-03": makeEntry("2026-03-03", { moodId: "cozy", weather: "rain", focus: "done" }),
      "2026-03-04": makeEntry("2026-03-04", {
        moodId: "pensive",
        weather: "humid",
        media: { type: "trip", title: "Botanical Park", rating: 5 },
      }),
      "2026-03-09": makeEntry("2026-03-09", {
        moodId: "tired",
        highlightWord: "Tea",
        media: { type: "book", title: "Dune" },
      }),
    };

    const ctx5 = { year: 2026, entries, moods: DEFAULT_MOODS };
    const unlockedWashi5 = WASHI_TAPES.filter((w) => w.isUnlocked(ctx5)).map((w) => w.id);
    expect(unlockedWashi5).toEqual(["washi-gingham", "washi-kraft"]);

    const isUnlocked = (id: string) =>
      STICKER_CATALOG.find((s) => s.id === id)?.isUnlocked(ctx5);

    expect(isUnlocked("sticker-fresh-start")).toBe(true);
    expect(isUnlocked("sticker-comeback")).toBe(true); // Mar 4 -> Mar 9 = 4 missed days
    expect(isUnlocked("sticker-full-charge")).toBe(true);
    expect(isUnlocked("sticker-focus-streak")).toBe(true);
    expect(isUnlocked("sticker-five-star")).toBe(true);
    expect(isUnlocked("sticker-outing")).toBe(true);
    expect(isUnlocked("sticker-palette")).toBe(true);
    expect(isUnlocked("sticker-sky-watcher")).toBe(true);
    expect(isUnlocked("sticker-10-days")).toBe(false);
  });

  it("keeps 2026 streaks and full-week stickers unlocked when the year rolls into 2027", () => {
    const entries: Record<string, DayEntry> = {
      "2026-12-07": makeEntry("2026-12-07", { moodId: "radiant" }),
      "2026-12-08": makeEntry("2026-12-08", { moodId: "calm" }),
      "2026-12-09": makeEntry("2026-12-09", { moodId: "cozy" }),
      "2026-12-10": makeEntry("2026-12-10", { moodId: "radiant" }),
      "2026-12-11": makeEntry("2026-12-11", { moodId: "calm" }),
      "2026-12-12": makeEntry("2026-12-12", { moodId: "cozy" }),
      "2026-12-13": makeEntry("2026-12-13", { moodId: "radiant" }),
    };

    const ctx2027 = { year: 2027, entries, moods: DEFAULT_MOODS };
    expect(STICKER_CATALOG.find((s) => s.id === "sticker-three-streak")?.isUnlocked(ctx2027)).toBe(true);
    expect(STICKER_CATALOG.find((s) => s.id === "sticker-first-week")?.isUnlocked(ctx2027)).toBe(true);
  });

  it("keeps Cover Artist sticker unlocked even after clearing cover ink", () => {
    const coverArtist = STICKER_CATALOG.find((s) => s.id === "sticker-cover-artist")!;
    expect(
      coverArtist.isUnlocked({
        year: 2026,
        entries: {},
        moods: DEFAULT_MOODS,
        settings: {
          title: "YearPatch",
          ownerName: "My Journal",
          activeYear: 2026,
          patternAccessibilityMode: false,
          moods: DEFAULT_MOODS,
          optionalPages: { energy: false, focus: false, media: true, highlights: true },
          customTrackers: [],
          hasDoodledCover: true,
          coverDoodle: [],
        },
      })
    ).toBe(true);
  });
});
