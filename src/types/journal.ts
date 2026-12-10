export type DateKey = string; // Always "YYYY-MM-DD"

export type PatternId =
  | "solid"
  | "dots"
  | "diagonal"
  | "crosshatch"
  | "waves"
  | "grid";

export interface MoodOption {
  id: string;
  label: string;
  color: string;
  pattern: PatternId;
}

export type WeatherId =
  | "sunny"
  | "cloudy"
  | "rain"
  | "storm"
  | "cold"
  | "humid";

export type EnergyLevel = 1 | 2 | 3 | 4 | 5;

export type FocusStatus = "done" | "partly" | "rest";

export type MediaType =
  | "movie"
  | "series"
  | "anime"
  | "podcast"
  | "book"
  | "game"
  | "event"
  | "trip"
  | "other";

export interface MediaEntry {
  type: MediaType;
  title: string;
  rating?: 1 | 2 | 3 | 4 | 5;
  imageUrl?: string;
}

export interface CustomTrackerOption {
  id: string;
  label: string;
  color: string;
  pattern?: PatternId;
  symbol?: string;
}

export interface CustomTrackerConfig {
  id: string;
  name: string;
  enabled: boolean;
  options: CustomTrackerOption[]; // 2 to 6 options
}

export interface HandStroke {
  moodId: string;
  points: [number, number][]; // Normalized 0..36 coordinates inside a day square
}

export interface DayEntry {
  date: DateKey;
  moodId?: string;
  strokes?: HandStroke[];
  weather?: WeatherId;
  energy?: EnergyLevel;
  focus?: FocusStatus;
  focusHours?: number;
  media?: MediaEntry;
  highlightWord?: string;
  highlightNote?: string;
  noteStickerId?: string;
  custom?: Record<string, string>; // customTrackerId -> optionId
  customStrokes?: Record<string, HandStroke[]>; // trackerId ("energy"|"focus"|customId) -> strokes
  scribbleSeed: number;
  updatedAt: string;
}

export type PageId =
  | "cover"
  | "year"
  | "month"
  | "weather"
  | "media"
  | "highlights"
  | "energy"
  | "focus"
  | "custom-1"
  | "custom-2"
  | "custom-3";

export interface OptionalPagesEnabled {
  energy: boolean;
  focus: boolean;
  media: boolean;
  highlights: boolean;
}

export interface PlacedDecoration {
  id: string;
  pageKey: string; // e.g. "cover", "month-2026-12", "highlights"
  kind: "sticker" | "washi";
  assetId: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  rotation: number; // degrees
  scale?: number; // e.g. 0.85, 1, 1.3
}

export type CoverThemeId = "kraft" | "sage" | "rose" | "navy" | "plum" | "espresso";
export type ThemeMode = "light" | "dark";
export type LockShape = "star" | "heart" | "triangle";

export interface CoverDoodleStroke {
  color: string;
  points: [number, number][];
}

export interface JournalSettings {
  title: string;
  ownerName: string;
  activeYear: number;
  coverTheme?: CoverThemeId;
  coverDoodle?: Array<[number, number][] | CoverDoodleStroke>;
  hasDoodledCover?: boolean;
  coverLockPattern?: LockShape[];
  themeMode?: ThemeMode;
  patternAccessibilityMode: boolean;
  moods: MoodOption[]; // 2-8 items
  optionalPages: OptionalPagesEnabled;
  customTrackers: CustomTrackerConfig[]; // up to 3
}

export interface JournalExportPayload {
  schemaVersion: 1;
  exportedAt: string;
  settings: JournalSettings;
  entries: Record<DateKey, DayEntry>;
  decorations: PlacedDecoration[];
}
