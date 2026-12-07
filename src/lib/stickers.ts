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
    name: "Gold Star",
    description: "Ready for your cover or pages.",
    color: "#F4A261",
    isUnlocked: () => true,
  },
  {
    id: "sticker-rainbow",
    name: "Color Pop",
    description: "Ready for your cover or pages.",
    color: "#6D597A",
    isUnlocked: () => true,
  },
  {
    id: "sticker-first-week",
    name: "Full Week",
    description: "Log all 7 days in a week.",
    color: "#8AB17D",
    isUnlocked: ({ year, entries, moods }) =>
      computeJournalInsights(year, entries, moods).fullWeeksCount >= 1,
  },
  {
    id: "sticker-first-month",
    name: "Full Month",
    description: "Log every day of a month.",
    color: "#6C8EAD",
    isUnlocked: ({ year, entries, moods }) =>
      computeJournalInsights(year, entries, moods).fullMonthsCount >= 1,
  },
  {
    id: "sticker-rainy-cozy",
    name: "Rainy Tea",
    description: "Log 2 rainy or stormy days.",
    color: "#5FA8B8",
    isUnlocked: ({ entries }) => {
      const count = Object.values(entries).filter(
        (e) => e.weather === "rain" || e.weather === "storm"
      ).length;
      return count >= 2;
    },
  },
  {
    id: "sticker-media-buff",
    name: "Story Pin",
    description: "Log 2 movies, books, games, or trips.",
    color: "#E07A8B",
    isUnlocked: ({ entries }) => {
      const count = Object.values(entries).filter((e) => Boolean(e.media?.title)).length;
      return count >= 2;
    },
  },
];
