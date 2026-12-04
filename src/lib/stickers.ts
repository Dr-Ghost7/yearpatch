import type { DateKey, DayEntry, MoodOption } from "@/types/journal";
import { computeJournalInsights } from "@/lib/dateGrid";

export interface StickerDefinition {
  id: string;
  name: string;
  description: string;
  color: string;
  isUnlocked: (ctx: {
    year: number;
    entries: Record<DateKey, DayEntry>;
    moods: MoodOption[];
  }) => boolean;
}

export interface WashiDefinition {
  id: string;
  name: string;
  pattern: "gingham" | "stripes" | "floral" | "kraft" | "polka";
  primary: string;
  secondary: string;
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
];

export const STICKER_CATALOG: StickerDefinition[] = [
  {
    id: "sticker-first-day",
    name: "First Ink",
    description: "Colored your very first day.",
    color: "#F4A261",
    isUnlocked: ({ entries }) => Object.keys(entries).length >= 1,
  },
  {
    id: "sticker-first-week",
    name: "Gentle Week",
    description: "Logged all 7 days of a calendar week.",
    color: "#8AB17D",
    isUnlocked: ({ year, entries, moods }) =>
      computeJournalInsights(year, entries, moods).fullWeeksCount >= 1,
  },
  {
    id: "sticker-first-month",
    name: "Full Moon Spread",
    description: "Completed every day of a full month.",
    color: "#6C8EAD",
    isUnlocked: ({ year, entries, moods }) =>
      computeJournalInsights(year, entries, moods).fullMonthsCount >= 1,
  },
  {
    id: "sticker-rainy-cozy",
    name: "Rainy Tea",
    description: "Logged 3 rainy or stormy days.",
    color: "#5FA8B8",
    isUnlocked: ({ entries }) => {
      const count = Object.values(entries).filter(
        (e) => e.weather === "rain" || e.weather === "storm"
      ).length;
      return count >= 3;
    },
  },
  {
    id: "sticker-media-buff",
    name: "Story Keeper",
    description: "Recorded 5 books, films, shows, or outings.",
    color: "#E07A8B",
    isUnlocked: ({ entries }) => {
      const count = Object.values(entries).filter((e) => Boolean(e.media?.title)).length;
      return count >= 5;
    },
  },
  {
    id: "sticker-rainbow",
    name: "Full Palette",
    description: "Used at least 4 different mood colors.",
    color: "#6D597A",
    isUnlocked: ({ entries }) => {
      const distinct = new Set(
        Object.values(entries)
          .map((e) => e.moodId)
          .filter((id): id is string => Boolean(id))
      );
      return distinct.size >= 4;
    },
  },
];
