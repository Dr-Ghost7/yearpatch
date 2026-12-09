import type { DateKey, DayEntry, JournalSettings, MoodOption } from "@/types/journal";
import { computeJournalInsights, getDaysInMonth, formatDateKey, getWeekdayIndex } from "@/lib/dateGrid";

export interface StickerCheckContext {
  year: number;
  entries: Record<DateKey, DayEntry>;
  moods: MoodOption[];
  settings?: JournalSettings;
}

export interface StickerDefinition {
  id: string;
  name: string;
  description: string;
  color: string;
  imageSrc?: string; // Drop custom 256x256 transparent PNGs into /public/stickers/ and link here
  isUnlocked: (ctx: StickerCheckContext) => boolean;
  getProgress?: (ctx: StickerCheckContext) => string;
}

export interface WashiDefinition {
  id: string;
  name: string;
  pattern:
    | "gingham"
    | "stripes"
    | "floral"
    | "kraft"
    | "polka"
    | "lavender"
    | "matcha"
    | "sunset"
    | "stars"
    | "zigzag";
  primary: string;
  secondary: string;
  imageSrc?: string; // Optional custom 320x80 transparent PNG in /public/washi/
}

export const WASHI_TAPES: WashiDefinition[] = [
  {
    id: "washi-gingham",
    name: "Rose Gingham",
    pattern: "gingham",
    primary: "#E5989B",
    secondary: "#FFF6EC",
  },
  {
    id: "washi-sage",
    name: "Sage Stripe",
    pattern: "stripes",
    primary: "#9BB890",
    secondary: "#E7F0DF",
  },
  {
    id: "washi-kraft",
    name: "Kraft Paper",
    pattern: "kraft",
    primary: "#D2B48C",
    secondary: "#B89365",
  },
  {
    id: "washi-sky",
    name: "Sky Polka",
    pattern: "polka",
    primary: "#89ACC8",
    secondary: "#F9F4E8",
  },
  {
    id: "washi-ochre",
    name: "Meadow Grid",
    pattern: "floral",
    primary: "#E9B872",
    secondary: "#FAF1DC",
  },
  {
    id: "washi-lavender",
    name: "Lilac Check",
    pattern: "lavender",
    primary: "#B298DC",
    secondary: "#F5EFFC",
  },
  {
    id: "washi-matcha",
    name: "Matcha Dots",
    pattern: "matcha",
    primary: "#7AA874",
    secondary: "#EFF6EA",
  },
  {
    id: "washi-sunset",
    name: "Peach Fade",
    pattern: "sunset",
    primary: "#F4A261",
    secondary: "#E07A8B",
  },
  {
    id: "washi-stars",
    name: "Night Dots",
    pattern: "stars",
    primary: "#2F3E54",
    secondary: "#F7D98C",
  },
  {
    id: "washi-zigzag",
    name: "Clay Zigzag",
    pattern: "zigzag",
    primary: "#C97B63",
    secondary: "#FDF3EB",
  },
];

function countMaxDaysInAnyMonth(year: number, entries: Record<DateKey, DayEntry>): number {
  let best = 0;
  for (let m = 1; m <= 12; m++) {
    const days = getDaysInMonth(year, m);
    let count = 0;
    for (let d = 1; d <= days; d++) {
      const k = formatDateKey(year, m, d);
      if (entries[k]?.moodId || entries[k]?.weather) count += 1;
    }
    if (count > best) best = count;
  }
  return best;
}

export const STICKER_CATALOG: StickerDefinition[] = [
  // Starter creative pack (always available)
  {
    id: "sticker-first-day",
    name: "Gold Star",
    description: "Starter sticker",
    color: "#F4A261",
    isUnlocked: () => true,
  },
  {
    id: "sticker-rainbow",
    name: "Color Pop",
    description: "Starter sticker",
    color: "#6D597A",
    isUnlocked: () => true,
  },
  {
    id: "sticker-coffee",
    name: "Warm Mug",
    description: "Starter sticker",
    color: "#9C6B4E",
    isUnlocked: () => true,
  },
  {
    id: "sticker-heart-stamp",
    name: "Heart Stamp",
    description: "Starter sticker",
    color: "#E07A8B",
    isUnlocked: () => true,
  },
  {
    id: "sticker-paper-plane",
    name: "Paper Plane",
    description: "Starter sticker",
    color: "#6C8EAD",
    isUnlocked: () => true,
  },
  {
    id: "sticker-music-note",
    name: "Vinyl Note",
    description: "Starter sticker",
    color: "#8C6BB1",
    isUnlocked: () => true,
  },
  // Challenge & milestone rewards
  {
    id: "sticker-first-pixel",
    name: "First Pixel",
    description: "Color your first day",
    color: "#E76F51",
    isUnlocked: ({ entries }) => Object.values(entries).some((e) => Boolean(e.moodId)),
    getProgress: ({ entries }) =>
      `${Math.min(1, Object.values(entries).filter((e) => Boolean(e.moodId)).length)}/1`,
  },
  {
    id: "sticker-three-streak",
    name: "3-Day Spark",
    description: "Log 3 days in a row",
    color: "#E9B872",
    isUnlocked: ({ year, entries, moods }) =>
      computeJournalInsights(year, entries, moods).longestStreak >= 3,
    getProgress: ({ year, entries, moods }) =>
      `${Math.min(3, computeJournalInsights(year, entries, moods).longestStreak)}/3`,
  },
  {
    id: "sticker-first-week",
    name: "Full Week",
    description: "Log all 7 days of a week",
    color: "#8AB17D",
    isUnlocked: ({ year, entries, moods }) =>
      computeJournalInsights(year, entries, moods).fullWeeksCount >= 1,
    getProgress: ({ year, entries, moods }) =>
      `${Math.min(1, computeJournalInsights(year, entries, moods).fullWeeksCount)}/1 wk`,
  },
  {
    id: "sticker-half-month",
    name: "Half Moon",
    description: "Log 15 days in a month",
    color: "#D48C3B",
    isUnlocked: ({ year, entries }) => countMaxDaysInAnyMonth(year, entries) >= 15,
    getProgress: ({ year, entries }) =>
      `${Math.min(15, countMaxDaysInAnyMonth(year, entries))}/15`,
  },
  {
    id: "sticker-first-month",
    name: "Full Month",
    description: "Finish every day of a month",
    color: "#6C8EAD",
    isUnlocked: ({ year, entries, moods }) =>
      computeJournalInsights(year, entries, moods).fullMonthsCount >= 1,
    getProgress: ({ year, entries, moods }) =>
      `${Math.min(1, computeJournalInsights(year, entries, moods).fullMonthsCount)}/1 mo`,
  },
  {
    id: "sticker-sky-watcher",
    name: "Weather Watch",
    description: "Log 4 different weather types",
    color: "#4D82B8",
    isUnlocked: ({ entries }) => {
      const types = new Set(Object.values(entries).map((e) => e.weather).filter(Boolean));
      return types.size >= 4;
    },
    getProgress: ({ entries }) => {
      const types = new Set(Object.values(entries).map((e) => e.weather).filter(Boolean));
      return `${Math.min(4, types.size)}/4`;
    },
  },
  {
    id: "sticker-rainy-cozy",
    name: "Rainy Tea",
    description: "Log 2 rainy or stormy days",
    color: "#5FA8B8",
    isUnlocked: ({ entries }) =>
      Object.values(entries).filter((e) => e.weather === "rain" || e.weather === "storm")
        .length >= 2,
    getProgress: ({ entries }) => {
      const c = Object.values(entries).filter(
        (e) => e.weather === "rain" || e.weather === "storm"
      ).length;
      return `${Math.min(2, c)}/2`;
    },
  },
  {
    id: "sticker-media-buff",
    name: "Story Pin",
    description: "Log 3 movies, books, or games",
    color: "#E07A8B",
    isUnlocked: ({ entries }) =>
      Object.values(entries).filter((e) => Boolean(e.media?.title)).length >= 3,
    getProgress: ({ entries }) => {
      const c = Object.values(entries).filter((e) => Boolean(e.media?.title)).length;
      return `${Math.min(3, c)}/3`;
    },
  },
  {
    id: "sticker-note-keeper",
    name: "Ink & Paper",
    description: "Write 3 daily notes",
    color: "#9C6B4E",
    isUnlocked: ({ entries }) =>
      Object.values(entries).filter(
        (e) => Boolean(e.highlightWord?.trim() || e.highlightNote?.trim())
      ).length >= 3,
    getProgress: ({ entries }) => {
      const c = Object.values(entries).filter(
        (e) => Boolean(e.highlightWord?.trim() || e.highlightNote?.trim())
      ).length;
      return `${Math.min(3, c)}/3`;
    },
  },
  {
    id: "sticker-weekend",
    name: "Slow Weekend",
    description: "Color 4 weekend days",
    color: "#5B8E7D",
    isUnlocked: ({ entries }) => {
      const count = Object.values(entries).filter((e) => {
        if (!e.moodId) return false;
        const wd = getWeekdayIndex(e.date);
        return wd === 0 || wd === 6;
      }).length;
      return count >= 4;
    },
    getProgress: ({ entries }) => {
      const count = Object.values(entries).filter((e) => {
        if (!e.moodId) return false;
        const wd = getWeekdayIndex(e.date);
        return wd === 0 || wd === 6;
      }).length;
      return `${Math.min(4, count)}/4`;
    },
  },
  {
    id: "sticker-palette",
    name: "Full Palette",
    description: "Use 5 different mood colors",
    color: "#C95D84",
    isUnlocked: ({ entries }) => {
      const distinct = new Set(
        Object.values(entries)
          .map((e) => e.moodId)
          .filter((id): id is string => Boolean(id))
      );
      return distinct.size >= 5;
    },
    getProgress: ({ entries }) => {
      const distinct = new Set(
        Object.values(entries)
          .map((e) => e.moodId)
          .filter((id): id is string => Boolean(id))
      );
      return `${Math.min(5, distinct.size)}/5`;
    },
  },
  {
    id: "sticker-cover-artist",
    name: "Cover Artist",
    description: "Draw a doodle on your cover",
    color: "#5C7EA8",
    isUnlocked: ({ settings }) => Boolean(settings?.coverDoodle?.length),
    getProgress: ({ settings }) => (settings?.coverDoodle?.length ? "1/1" : "0/1"),
  },
];
