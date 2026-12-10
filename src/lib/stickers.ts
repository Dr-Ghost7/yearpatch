import type { DateKey, DayEntry, JournalSettings, MoodOption } from "@/types/journal";
import { computeJournalInsights, formatDateKey, getDaysInMonth, parseDateKey } from "@/lib/dateGrid";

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
  imageSrc?: string;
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
  requiredDays: number;
  imageSrc?: string;
  isUnlocked: (ctx: StickerCheckContext) => boolean;
  getProgress: (ctx: StickerCheckContext) => string;
}

function isEntryLogged(entry?: DayEntry): boolean {
  if (!entry) return false;
  return Boolean(
    entry.moodId ||
      entry.weather ||
      entry.energy ||
      entry.focus ||
      entry.media?.title ||
      entry.highlightWord?.trim() ||
      entry.highlightNote?.trim() ||
      (entry.custom && Object.values(entry.custom).some(Boolean))
  );
}

export function countTotalLoggedDays(entries: Record<DateKey, DayEntry>): number {
  return Object.values(entries).filter((e) => isEntryLogged(e)).length;
}

function makeWashiRule(requiredDays: number) {
  return {
    requiredDays,
    isUnlocked: ({ entries }: StickerCheckContext) =>
      countTotalLoggedDays(entries) >= requiredDays,
    getProgress: ({ entries }: StickerCheckContext) =>
      `${Math.min(requiredDays, countTotalLoggedDays(entries))}/${requiredDays}`,
  };
}

export const WASHI_TAPES: WashiDefinition[] = [
  {
    id: "washi-gingham",
    name: "Rose Gingham",
    pattern: "gingham",
    primary: "#E5989B",
    secondary: "#FFF6EC",
    ...makeWashiRule(0),
  },
  {
    id: "washi-kraft",
    name: "Kraft Paper",
    pattern: "kraft",
    primary: "#D2B48C",
    secondary: "#B89365",
    ...makeWashiRule(5),
  },
  {
    id: "washi-sage",
    name: "Sage Stripe",
    pattern: "stripes",
    primary: "#9BB890",
    secondary: "#E7F0DF",
    ...makeWashiRule(10),
  },
  {
    id: "washi-sky",
    name: "Sky Polka",
    pattern: "polka",
    primary: "#89ACC8",
    secondary: "#F9F4E8",
    ...makeWashiRule(15),
  },
  {
    id: "washi-ochre",
    name: "Meadow Grid",
    pattern: "floral",
    primary: "#E9B872",
    secondary: "#FAF1DC",
    ...makeWashiRule(25),
  },
  {
    id: "washi-matcha",
    name: "Matcha Dots",
    pattern: "matcha",
    primary: "#7AA874",
    secondary: "#EFF6EA",
    ...makeWashiRule(35),
  },
  {
    id: "washi-sunset",
    name: "Peach Fade",
    pattern: "sunset",
    primary: "#F4A261",
    secondary: "#E07A8B",
    ...makeWashiRule(50),
  },
  {
    id: "washi-lavender",
    name: "Lilac Check",
    pattern: "lavender",
    primary: "#B298DC",
    secondary: "#F5EFFC",
    ...makeWashiRule(75),
  },
  {
    id: "washi-zigzag",
    name: "Clay Zigzag",
    pattern: "zigzag",
    primary: "#C97B63",
    secondary: "#FDF3EB",
    ...makeWashiRule(100),
  },
  {
    id: "washi-stars",
    name: "Night Dots",
    pattern: "stars",
    primary: "#2F3E54",
    secondary: "#F7D98C",
    ...makeWashiRule(150),
  },
];

function getLoggedYears(activeYear: number, entries: Record<DateKey, DayEntry>): number[] {
  const years = new Set<number>([activeYear]);
  for (const key of Object.keys(entries)) {
    const y = Number(key.slice(0, 4));
    if (Number.isFinite(y) && y >= 2000) years.add(y);
  }
  return Array.from(years);
}

function countMaxDaysInAnyMonth(year: number, entries: Record<DateKey, DayEntry>): number {
  let best = 0;
  for (const targetYear of getLoggedYears(year, entries)) {
    for (let m = 1; m <= 12; m++) {
      const days = getDaysInMonth(targetYear, m);
      let count = 0;
      for (let d = 1; d <= days; d++) {
        const k = formatDateKey(targetYear, m, d);
        if (entries[k]?.moodId || entries[k]?.weather) count += 1;
      }
      if (count > best) best = count;
    }
  }
  return best;
}

function getBestStreakAcrossYears(
  year: number,
  entries: Record<DateKey, DayEntry>,
  moods: MoodOption[]
): number {
  let best = 0;
  for (const targetYear of getLoggedYears(year, entries)) {
    const s = computeJournalInsights(targetYear, entries, moods).longestStreak;
    if (s > best) best = s;
  }
  return best;
}

function getBestFullWeeksAcrossYears(
  year: number,
  entries: Record<DateKey, DayEntry>,
  moods: MoodOption[]
): number {
  let best = 0;
  for (const targetYear of getLoggedYears(year, entries)) {
    const w = computeJournalInsights(targetYear, entries, moods).fullWeeksCount;
    if (w > best) best = w;
  }
  return best;
}

function getBestFullMonthsAcrossYears(
  year: number,
  entries: Record<DateKey, DayEntry>,
  moods: MoodOption[]
): number {
  let best = 0;
  for (const targetYear of getLoggedYears(year, entries)) {
    const m = computeJournalInsights(targetYear, entries, moods).fullMonthsCount;
    if (m > best) best = m;
  }
  return best;
}

function hasComebackAfterBreak(entries: Record<DateKey, DayEntry>): boolean {
  const dayNumbers = Object.values(entries)
    .filter((e) => isEntryLogged(e))
    .map((e) => {
      const parsed = parseDateKey(e.date);
      if (!parsed) return null;
      return Math.floor(Date.UTC(parsed.year, parsed.month - 1, parsed.day) / 86_400_000);
    })
    .filter((n): n is number => n !== null)
    .sort((a, b) => a - b);

  for (let i = 1; i < dayNumbers.length; i++) {
    // Difference >= 4 means at least 3 unlogged calendar days in between
    if (dayNumbers[i]! - dayNumbers[i - 1]! >= 4) {
      return true;
    }
  }
  return false;
}

export const STICKER_CATALOG: StickerDefinition[] = [
  // 2 Starter Stickers (always unlocked)
  {
    id: "sticker-first-day",
    name: "Gold Star",
    description: "Starter sticker",
    color: "#F4A261",
    imageSrc: "/stickers/sticker-first-day.png",
    isUnlocked: () => true,
  },
  {
    id: "sticker-heart-stamp",
    name: "Heart Stamp",
    description: "Starter sticker",
    color: "#E84A6A",
    imageSrc: "/stickers/sticker-heart-stamp.png",
    isUnlocked: () => true,
  },

  // Milestone & Activity Rewards
  {
    id: "sticker-first-pixel",
    name: "First Pixel",
    description: "Color your first day",
    color: "#F4A261",
    imageSrc: "/stickers/sticker-first-pixel.png",
    isUnlocked: ({ entries }) => Object.values(entries).some((e) => Boolean(e.moodId)),
    getProgress: ({ entries }) =>
      `${Math.min(1, Object.values(entries).filter((e) => Boolean(e.moodId)).length)}/1`,
  },
  {
    id: "sticker-cover-artist",
    name: "Cover Artist",
    description: "Doodle on your cover",
    color: "#6848E8",
    imageSrc: "/stickers/sticker-cover-artist.png",
    isUnlocked: ({ settings }) =>
      Boolean(settings?.hasDoodledCover || settings?.coverDoodle?.length),
    getProgress: ({ settings }) =>
      settings?.hasDoodledCover || settings?.coverDoodle?.length ? "1/1" : "0/1",
  },
  {
    id: "sticker-three-streak",
    name: "3-Day Spark",
    description: "Log 3 days in a row",
    color: "#E8A825",
    imageSrc: "/stickers/sticker-three-streak.png",
    isUnlocked: ({ year, entries, moods }) =>
      getBestStreakAcrossYears(year, entries, moods) >= 3,
    getProgress: ({ year, entries, moods }) =>
      `${Math.min(3, getBestStreakAcrossYears(year, entries, moods))}/3`,
  },
  {
    id: "sticker-first-week",
    name: "Full Week",
    description: "Log all 7 days of a week",
    color: "#1EB86C",
    imageSrc: "/stickers/sticker-first-week.png",
    isUnlocked: ({ year, entries, moods }) =>
      getBestFullWeeksAcrossYears(year, entries, moods) >= 1,
    getProgress: ({ year, entries, moods }) =>
      `${Math.min(1, getBestFullWeeksAcrossYears(year, entries, moods))}/1 wk`,
  },
  {
    id: "sticker-half-month",
    name: "Half Moon",
    description: "Log 15 days in a month",
    color: "#E5AE18",
    imageSrc: "/stickers/sticker-half-month.png",
    isUnlocked: ({ year, entries }) => countMaxDaysInAnyMonth(year, entries) >= 15,
    getProgress: ({ year, entries }) =>
      `${Math.min(15, countMaxDaysInAnyMonth(year, entries))}/15`,
  },
  {
    id: "sticker-first-month",
    name: "Full Month",
    description: "Finish every day of a month",
    color: "#D9A11E",
    imageSrc: "/stickers/sticker-first-month.png",
    isUnlocked: ({ year, entries, moods }) =>
      getBestFullMonthsAcrossYears(year, entries, moods) >= 1,
    getProgress: ({ year, entries, moods }) =>
      `${Math.min(1, getBestFullMonthsAcrossYears(year, entries, moods))}/1 mo`,
  },
  {
    id: "sticker-10-days",
    name: "10 Days In",
    description: "Reach 10 logged days",
    color: "#C97B53",
    imageSrc: "/stickers/sticker-10-days.png",
    isUnlocked: ({ entries }) => countTotalLoggedDays(entries) >= 10,
    getProgress: ({ entries }) => `${Math.min(10, countTotalLoggedDays(entries))}/10`,
  },
  {
    id: "sticker-25-days",
    name: "25-Day Club",
    description: "Reach 25 logged days",
    color: "#82909E",
    imageSrc: "/stickers/sticker-25-days.png",
    isUnlocked: ({ entries }) => countTotalLoggedDays(entries) >= 25,
    getProgress: ({ entries }) => `${Math.min(25, countTotalLoggedDays(entries))}/25`,
  },
  {
    id: "sticker-50-days",
    name: "50-Day Patch",
    description: "Reach 50 logged days",
    color: "#F2AE2E",
    imageSrc: "/stickers/sticker-50-days.png",
    isUnlocked: ({ entries }) => countTotalLoggedDays(entries) >= 50,
    getProgress: ({ entries }) => `${Math.min(50, countTotalLoggedDays(entries))}/50`,
  },
  {
    id: "sticker-100-days",
    name: "100-Day Quilt",
    description: "Reach 100 logged days",
    color: "#7D9FB5",
    imageSrc: "/stickers/sticker-100-days.png",
    isUnlocked: ({ entries }) => countTotalLoggedDays(entries) >= 100,
    getProgress: ({ entries }) => `${Math.min(100, countTotalLoggedDays(entries))}/100`,
  },
  {
    id: "sticker-palette",
    name: "Full Palette",
    description: "Use 5 different mood colors",
    color: "#C95D84",
    imageSrc: "/stickers/sticker-palette.png",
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
    id: "sticker-fresh-start",
    name: "Fresh Start",
    description: "Log the 1st of any month",
    color: "#268EE6",
    imageSrc: "/stickers/sticker-fresh-start.png",
    isUnlocked: ({ entries }) =>
      Object.values(entries).some((e) => isEntryLogged(e) && e.date.endsWith("-01")),
    getProgress: ({ entries }) =>
      Object.values(entries).some((e) => isEntryLogged(e) && e.date.endsWith("-01"))
        ? "1/1"
        : "0/1",
  },
  {
    id: "sticker-comeback",
    name: "Comeback Kid",
    description: "Log again after 3+ missed days",
    color: "#6A994E",
    imageSrc: "/stickers/sticker-comeback.png",
    isUnlocked: ({ entries }) => hasComebackAfterBreak(entries),
    getProgress: ({ entries }) => (hasComebackAfterBreak(entries) ? "1/1" : "0/1"),
  },
  {
    id: "sticker-sun-chaser",
    name: "Sun Chaser",
    description: "Log 5 sunny days",
    color: "#F28C28",
    imageSrc: "/stickers/sticker-sun-chaser.png",
    isUnlocked: ({ entries }) =>
      Object.values(entries).filter((e) => e.weather === "sunny").length >= 5,
    getProgress: ({ entries }) => {
      const c = Object.values(entries).filter((e) => e.weather === "sunny").length;
      return `${Math.min(5, c)}/5`;
    },
  },
  {
    id: "sticker-cloud-gazer",
    name: "Cloud Gazer",
    description: "Log 5 cloudy days",
    color: "#7E8F9F",
    imageSrc: "/stickers/sticker-cloud-gazer.png",
    isUnlocked: ({ entries }) =>
      Object.values(entries).filter((e) => e.weather === "cloudy").length >= 5,
    getProgress: ({ entries }) => {
      const c = Object.values(entries).filter((e) => e.weather === "cloudy").length;
      return `${Math.min(5, c)}/5`;
    },
  },
  {
    id: "sticker-rainy-cozy",
    name: "Rainy Tea",
    description: "Log 3 rainy or stormy days",
    color: "#4D82B8",
    imageSrc: "/stickers/sticker-rainy-cozy.png",
    isUnlocked: ({ entries }) =>
      Object.values(entries).filter((e) => e.weather === "rain" || e.weather === "storm")
        .length >= 3,
    getProgress: ({ entries }) => {
      const c = Object.values(entries).filter(
        (e) => e.weather === "rain" || e.weather === "storm"
      ).length;
      return `${Math.min(3, c)}/3`;
    },
  },
  {
    id: "sticker-sky-watcher",
    name: "Weather Watch",
    description: "Log 4 different weather types",
    color: "#D9687A",
    imageSrc: "/stickers/sticker-sky-watcher.png",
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
    id: "sticker-media-buff",
    name: "Story Pin",
    description: "Log 3 media or outing entries",
    color: "#E04747",
    imageSrc: "/stickers/sticker-media-buff.png",
    isUnlocked: ({ entries }) =>
      Object.values(entries).filter((e) => Boolean(e.media?.title)).length >= 3,
    getProgress: ({ entries }) => {
      const c = Object.values(entries).filter((e) => Boolean(e.media?.title)).length;
      return `${Math.min(3, c)}/3`;
    },
  },
  {
    id: "sticker-five-star",
    name: "Five-Star Fan",
    description: "Rate any media or outing 5/5",
    color: "#E09D1B",
    imageSrc: "/stickers/sticker-five-star.png",
    isUnlocked: ({ entries }) =>
      Object.values(entries).some((e) => Boolean(e.media?.title) && e.media?.rating === 5),
    getProgress: ({ entries }) =>
      Object.values(entries).some((e) => Boolean(e.media?.title) && e.media?.rating === 5)
        ? "1/1"
        : "0/1",
  },
  {
    id: "sticker-outing",
    name: "Memory Outing",
    description: "Log a trip or event",
    color: "#5DA84D",
    imageSrc: "/stickers/sticker-outing.png",
    isUnlocked: ({ entries }) =>
      Object.values(entries).some(
        (e) => Boolean(e.media?.title) && (e.media?.type === "trip" || e.media?.type === "event")
      ),
    getProgress: ({ entries }) =>
      Object.values(entries).some(
        (e) => Boolean(e.media?.title) && (e.media?.type === "trip" || e.media?.type === "event")
      )
        ? "1/1"
        : "0/1",
  },
  {
    id: "sticker-media-explorer",
    name: "Media Explorer",
    description: "Log 4 different media types",
    color: "#6E7DF0",
    imageSrc: "/stickers/sticker-media-explorer.png",
    isUnlocked: ({ entries }) => {
      const types = new Set(
        Object.values(entries)
          .filter((e) => Boolean(e.media?.title))
          .map((e) => e.media!.type)
      );
      return types.size >= 4;
    },
    getProgress: ({ entries }) => {
      const types = new Set(
        Object.values(entries)
          .filter((e) => Boolean(e.media?.title))
          .map((e) => e.media!.type)
      );
      return `${Math.min(4, types.size)}/4`;
    },
  },
  {
    id: "sticker-note-keeper",
    name: "Ink & Paper",
    description: "Write 3 daily notes",
    color: "#4A3D31",
    imageSrc: "/stickers/sticker-note-keeper.png",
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
    id: "sticker-full-charge",
    name: "Full Charge",
    description: "Log a 5/5 Energy battery day",
    color: "#55B83C",
    imageSrc: "/stickers/sticker-full-charge.png",
    isUnlocked: ({ entries }) => Object.values(entries).some((e) => e.energy === 5),
    getProgress: ({ entries }) =>
      Object.values(entries).some((e) => e.energy === 5) ? "1/1" : "0/1",
  },
  {
    id: "sticker-focus-streak",
    name: "Focus Streak",
    description: "Paint 3 Done days on Focus",
    color: "#7D4427",
    imageSrc: "/stickers/sticker-focus-streak.png",
    isUnlocked: ({ entries }) =>
      Object.values(entries).filter((e) => e.focus === "done").length >= 3,
    getProgress: ({ entries }) => {
      const c = Object.values(entries).filter((e) => e.focus === "done").length;
      return `${Math.min(3, c)}/3`;
    },
  },
];
