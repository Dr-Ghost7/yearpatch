import type {
  CustomTrackerConfig,
  DateKey,
  DayEntry,
  JournalSettings,
  MediaType,
  MoodOption,
  PatternId,
  PlacedDecoration,
  WeatherId,
} from "@/types/journal";
import { addDaysToDateKey, getLocalTodayKey, seedFromDateKey } from "@/lib/dateGrid";

export const DEFAULT_MOODS: MoodOption[] = [
  { id: "radiant", label: "Happy", color: "#F4A261", pattern: "dots" },
  { id: "calm", label: "Calm", color: "#8AB17D", pattern: "waves" },
  { id: "cozy", label: "Cozy", color: "#E07A8B", pattern: "diagonal" },
  { id: "pensive", label: "Down", color: "#6C8EAD", pattern: "grid" },
  { id: "tired", label: "Tired", color: "#C5B4A0", pattern: "crosshatch" },
  { id: "heavy", label: "Stressed", color: "#6D597A", pattern: "solid" },
];

export const PATTERN_OPTIONS: { id: PatternId; label: string }[] = [
  { id: "dots", label: "Dots" },
  { id: "waves", label: "Waves" },
  { id: "diagonal", label: "Stripes" },
  { id: "grid", label: "Grid" },
  { id: "crosshatch", label: "Crosshatch" },
  { id: "solid", label: "Solid" },
];

export const WEATHER_OPTIONS: {
  id: WeatherId;
  label: string;
  color: string;
}[] = [
  { id: "sunny", label: "Sunny", color: "#E08E26" },
  { id: "cloudy", label: "Cloudy", color: "#7B8794" },
  { id: "rain", label: "Rain", color: "#4D82B8" },
  { id: "storm", label: "Storm", color: "#5E4B75" },
  { id: "cold", label: "Cold", color: "#5FA8B8" },
  { id: "humid", label: "Humid", color: "#5D9B7E" },
];

export const MEDIA_OPTIONS: {
  id: MediaType;
  label: string;
  shortLabel: string;
  accent: string;
}[] = [
  { id: "movie", label: "Movie", shortLabel: "Movie", accent: "#D96B52" },
  { id: "series", label: "Series", shortLabel: "Series", accent: "#5C7EA8" },
  { id: "anime", label: "Anime", shortLabel: "Anime", accent: "#C95D84" },
  { id: "podcast", label: "Podcast", shortLabel: "Pod", accent: "#8C6BB1" },
  { id: "book", label: "Book", shortLabel: "Book", accent: "#5B8E7D" },
  { id: "game", label: "Game", shortLabel: "Game", accent: "#D48C3B" },
  { id: "event", label: "Concert / Event", shortLabel: "Event", accent: "#B85C5C" },
  { id: "trip", label: "Trip / Outing", shortLabel: "Trip", accent: "#4E8D9C" },
  { id: "other", label: "Other", shortLabel: "Other", accent: "#7E7870" },
];

export const CUSTOM_COLOR_SWATCHES: string[] = [
  "#E69F00",
  "#56B4E9",
  "#009E73",
  "#CC79A7",
  "#D55E00",
  "#0072B2",
  "#C5B4A0",
  "#6D597A",
];

export const DEFAULT_CUSTOM_TRACKERS: CustomTrackerConfig[] = [];

export function createDefaultSettings(year = new Date().getFullYear()): JournalSettings {
  return {
    title: "YearPatch",
    ownerName: "My Journal",
    activeYear: year,
    coverTheme: "kraft",
    themeMode: "light",
    patternAccessibilityMode: false,
    moods: DEFAULT_MOODS.map((m) => ({ ...m })),
    optionalPages: {
      energy: false,
      focus: false,
      media: true,
      highlights: true,
    },
    customTrackers: DEFAULT_CUSTOM_TRACKERS.map((t) => ({
      ...t,
      options: t.options.map((o) => ({ ...o })),
    })),
  };
}

export const DEFAULT_DECORATIONS: PlacedDecoration[] = [];

/**
 * Creates a small sample of entries around today so the app isn't completely empty on first load.
 */
export function createStarterSampleEntries(
  todayKey: DateKey = getLocalTodayKey()
): Record<DateKey, DayEntry> {
  const sampleMoods = ["radiant", "calm", "cozy", "calm", "pensive", "radiant", "tired"];
  const sampleWeathers: WeatherId[] = [
    "sunny",
    "cloudy",
    "rain",
    "sunny",
    "cold",
    "sunny",
    "humid",
  ];
  const sampleMedia: Array<{ type: MediaType; title: string; rating: 1 | 2 | 3 | 4 | 5 }> = [
    { type: "anime", title: "Frieren", rating: 5 },
    { type: "book", title: "Before the Coffee Gets Cold", rating: 4 },
    { type: "game", title: "Stardew Valley", rating: 5 },
    { type: "movie", title: "Perfect Days", rating: 5 },
    { type: "podcast", title: "99% Invisible", rating: 4 },
    { type: "trip", title: "Park Walk", rating: 5 },
  ];
  const sampleHighlights: Array<[string, string]> = [
    ["Coffee", "Quiet morning before work."],
    ["Rain", "Stayed in and read for an hour."],
    ["Walk", "Left my phone at home for a bit."],
    ["Cozy", "Made soup and watched two episodes."],
    ["Done", "Finished a project I'd been putting off."],
    ["Out", "Grabbed iced coffee with a friend."],
  ];

  const entries: Record<DateKey, DayEntry> = {};
  const activeYear = Number(todayKey.slice(0, 4));

  for (let offset = 18; offset >= 1; offset--) {
    const key = addDaysToDateKey(todayKey, -offset);
    if (Number(key.slice(0, 4)) !== activeYear) continue;
    if (offset === 11 || offset === 5) continue;

    const idx = offset % sampleMoods.length;
    const mediaPick =
      offset % 3 === 0 ? sampleMedia[((offset / 3) | 0) % sampleMedia.length] : undefined;
    const highlightPick =
      offset % 2 === 0
        ? sampleHighlights[((offset / 2) | 0) % sampleHighlights.length]
        : undefined;

    entries[key] = {
      date: key,
      moodId: sampleMoods[idx],
      weather: sampleWeathers[idx],
      energy: (((offset * 2) % 5) + 1) as 1 | 2 | 3 | 4 | 5,
      focus: offset % 4 === 0 ? "partly" : offset % 5 === 0 ? "rest" : "done",
      focusHours: offset % 4 === 0 ? 1.5 : offset % 5 === 0 ? 0 : 3,
      media: mediaPick,
      highlightWord: highlightPick?.[0],
      highlightNote: highlightPick?.[1],
      scribbleSeed: seedFromDateKey(key),
      updatedAt: new Date().toISOString(),
    };
  }

  return entries;
}
