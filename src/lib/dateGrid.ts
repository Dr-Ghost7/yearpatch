import type { DateKey, DayEntry, MediaType, MoodOption } from "@/types/journal";

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const MONTH_SHORT_NAMES = [
  "J",
  "F",
  "M",
  "A",
  "M",
  "J",
  "J",
  "A",
  "S",
  "O",
  "N",
  "D",
] as const;

export const MONTH_ABBR_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export const WEEKDAY_NAMES = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

export const FULL_WEEKDAY_NAMES = [
  "Sundays",
  "Mondays",
  "Tuesdays",
  "Wednesdays",
  "Thursdays",
  "Fridays",
  "Saturdays",
] as const;

/**
 * Pure Gregorian leap year check without Date timezone issues.
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Returns number of days in a 1-indexed month (1..12).
 */
export function getDaysInMonth(year: number, month: number): number {
  if (month < 1 || month > 12) {
    throw new RangeError(`Invalid month: ${month}. Expected 1..12.`);
  }
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[month - 1];
}

export function getDaysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365;
}

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Formats year, 1-indexed month, and 1-indexed day into "YYYY-MM-DD".
 */
export function formatDateKey(year: number, month: number, day: number): DateKey {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Parses a strict "YYYY-MM-DD" string and validates calendar existence (e.g. rejects 2025-02-29).
 */
export function parseDateKey(
  dateKey: string
): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return null;
  const maxDays = getDaysInMonth(year, month);
  if (day < 1 || day > maxDays) return null;
  return { year, month, day };
}

export function isValidDateKey(dateKey: string): boolean {
  return parseDateKey(dateKey) !== null;
}

/**
 * Returns local today's YYYY-MM-DD without UTC offset bugs.
 */
export function getLocalTodayKey(now: Date = new Date()): DateKey {
  return formatDateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/**
 * Today and yesterday (a 48-hour grace window matching device local date)
 * may be edited or marked; older past days and future days are locked.
 */
export function isEditableDateKey(
  dateKey: DateKey,
  todayKey: DateKey = getLocalTodayKey()
): boolean {
  return dateKey === todayKey || dateKey === addDaysToDateKey(todayKey, -1);
}

/**
 * Milliseconds remaining until local device midnight (next YYYY-MM-DD rollover).
 */
export function getMsUntilLocalMidnight(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    50
  );
  return Math.max(100, nextMidnight.getTime() - now.getTime());
}

export function formatMidnightCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours}h ${pad2(minutes)}m ${pad2(seconds)}s`;
}

/**
 * Forces note headings to stay strictly one word (no spaces/newlines).
 */
export function sanitizeOneWord(value: string): string {
  return value.replace(/\s+/g, "").slice(0, 24);
}

/**
 * Day of week (0 = Sunday .. 6 = Saturday) using Sakamoto's algorithm
 * so it never depends on runtime timezone or DST.
 */
export function getWeekdayIndex(dateKey: DateKey): number {
  const parsed = parseDateKey(dateKey);
  if (!parsed) {
    throw new RangeError(`Invalid dateKey: ${dateKey}`);
  }
  let { year } = parsed;
  const { month, day } = parsed;
  const offsets = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
  if (month < 3) year -= 1;
  return (
    (year +
      Math.floor(year / 4) -
      Math.floor(year / 100) +
      Math.floor(year / 400) +
      offsets[month - 1] +
      day) %
    7
  );
}

/**
 * Builds the 31-row x 12-month classic Year in Pixels matrix.
 * Non-existent cells (e.g. Feb 30, Apr 31) are null.
 */
export function buildYearGridMatrix(year: number): (DateKey | null)[][] {
  const rows: (DateKey | null)[][] = [];
  for (let day = 1; day <= 31; day++) {
    const row: (DateKey | null)[] = [];
    for (let month = 1; month <= 12; month++) {
      const maxDays = getDaysInMonth(year, month);
      row.push(day <= maxDays ? formatDateKey(year, month, day) : null);
    }
    rows.push(row);
  }
  return rows;
}

/**
 * Returns a month calendar grid of weeks (Monday-first or Sunday-first),
 * padded with null outside the month so weeks that cross month boundaries align accurately.
 */
export interface CalendarWeekCell {
  dateKey: DateKey | null;
  dayNumber: number | null;
  isCurrentMonth: boolean;
}

export function buildMonthCalendarWeeks(
  year: number,
  month: number,
  weekStartsOnMonday = true
): CalendarWeekCell[][] {
  const daysCount = getDaysInMonth(year, month);
  const firstWeekday = getWeekdayIndex(formatDateKey(year, month, 1));
  const leadingEmpty = weekStartsOnMonday
    ? (firstWeekday + 6) % 7
    : firstWeekday;

  const flat: CalendarWeekCell[] = [];
  for (let i = 0; i < leadingEmpty; i++) {
    flat.push({ dateKey: null, dayNumber: null, isCurrentMonth: false });
  }
  for (let day = 1; day <= daysCount; day++) {
    flat.push({
      dateKey: formatDateKey(year, month, day),
      dayNumber: day,
      isCurrentMonth: true,
    });
  }
  while (flat.length % 7 !== 0) {
    flat.push({ dateKey: null, dayNumber: null, isCurrentMonth: false });
  }

  const weeks: CalendarWeekCell[][] = [];
  for (let i = 0; i < flat.length; i += 7) {
    weeks.push(flat.slice(i, i + 7));
  }
  return weeks;
}

/**
 * Generates all YYYY-MM-DD keys for a given year in chronological order.
 */
export function getAllYearDateKeys(year: number): DateKey[] {
  const keys: DateKey[] = [];
  for (let month = 1; month <= 12; month++) {
    const days = getDaysInMonth(year, month);
    for (let day = 1; day <= days; day++) {
      keys.push(formatDateKey(year, month, day));
    }
  }
  return keys;
}

/**
 * Steps a DateKey forward or backward by 1 day using pure calendar math.
 */
export function addDaysToDateKey(dateKey: DateKey, delta: number): DateKey {
  const parsed = parseDateKey(dateKey);
  if (!parsed) throw new RangeError(`Invalid dateKey: ${dateKey}`);
  const utc = Date.UTC(parsed.year, parsed.month - 1, parsed.day + delta);
  const next = new Date(utc);
  return formatDateKey(
    next.getUTCFullYear(),
    next.getUTCMonth() + 1,
    next.getUTCDate()
  );
}

/**
 * Groups an entire year into 7-day weeks starting Jan 1 (or aligned to week boundaries),
 * returning week rows that cleanly span across month boundaries.
 */
export function buildYearWeeks(
  year: number,
  weekStartsOnMonday = true
): (DateKey | null)[][] {
  const jan1 = formatDateKey(year, 1, 1);
  const firstWeekday = getWeekdayIndex(jan1);
  const leadingEmpty = weekStartsOnMonday
    ? (firstWeekday + 6) % 7
    : firstWeekday;

  const cells: (DateKey | null)[] = Array.from(
    { length: leadingEmpty },
    () => null
  );
  cells.push(...getAllYearDateKeys(year));
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks: (DateKey | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

/**
 * Deterministic scribble seed from a YYYY-MM-DD key.
 */
export function seedFromDateKey(dateKey: DateKey): number {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) % 10000;
}

/**
 * Computes gentle, non-clinical insights for a year or month.
 */
export interface JournalInsights {
  filledDaysCount: number;
  longestStreak: number;
  topMood: { mood: MoodOption; count: number } | null;
  topMediaType: { type: MediaType; count: number } | null;
  weekdayMoodInsight: string | null;
  fullWeeksCount: number;
  fullMonthsCount: number;
}

export function computeJournalInsights(
  year: number,
  entries: Record<DateKey, DayEntry>,
  moods: MoodOption[],
  monthFilter?: number
): JournalInsights {
  const targetKeys = monthFilter
    ? Array.from({ length: getDaysInMonth(year, monthFilter) }, (_, idx) =>
        formatDateKey(year, monthFilter, idx + 1)
      )
    : getAllYearDateKeys(year);

  const moodById = new Map(moods.map((m) => [m.id, m]));
  const moodCounts = new Map<string, number>();
  const mediaCounts = new Map<MediaType, number>();
  const weekdayMoodCounts = new Map<number, Map<string, number>>();

  let filledDaysCount = 0;
  let currentStreak = 0;
  let longestStreak = 0;

  for (const key of targetKeys) {
    const entry = entries[key];
    const hasLog = Boolean(entry && (entry.moodId || entry.weather));
    if (hasLog) {
      filledDaysCount += 1;
      currentStreak += 1;
      if (currentStreak > longestStreak) longestStreak = currentStreak;
    } else {
      currentStreak = 0;
    }

    if (entry?.moodId && moodById.has(entry.moodId)) {
      moodCounts.set(entry.moodId, (moodCounts.get(entry.moodId) ?? 0) + 1);
      const wd = getWeekdayIndex(key);
      if (!weekdayMoodCounts.has(wd)) {
        weekdayMoodCounts.set(wd, new Map());
      }
      const wdMap = weekdayMoodCounts.get(wd)!;
      wdMap.set(entry.moodId, (wdMap.get(entry.moodId) ?? 0) + 1);
    }

    if (entry?.media?.type) {
      mediaCounts.set(
        entry.media.type,
        (mediaCounts.get(entry.media.type) ?? 0) + 1
      );
    }
  }

  let topMood: { mood: MoodOption; count: number } | null = null;
  for (const [moodId, count] of moodCounts.entries()) {
    const mood = moodById.get(moodId);
    if (mood && (!topMood || count > topMood.count)) {
      topMood = { mood, count };
    }
  }

  let topMediaType: { type: MediaType; count: number } | null = null;
  for (const [type, count] of mediaCounts.entries()) {
    if (!topMediaType || count > topMediaType.count) {
      topMediaType = { type, count };
    }
  }

  let weekdayMoodInsight: string | null = null;
  let bestShare = 0;
  for (const [wd, map] of weekdayMoodCounts.entries()) {
    let total = 0;
    let bestId = "";
    let bestCount = 0;
    for (const [id, count] of map.entries()) {
      total += count;
      if (count > bestCount) {
        bestCount = count;
        bestId = id;
      }
    }
    if (total >= 2 && bestCount / total >= 0.5 && bestCount > bestShare) {
      const mood = moodById.get(bestId);
      if (mood) {
        bestShare = bestCount;
        weekdayMoodInsight = `${FULL_WEEKDAY_NAMES[wd]} are mostly ${mood.label.toLowerCase()}`;
      }
    }
  }

  // Full weeks & full months across the active year (for gentle unlockable stickers)
  const yearWeeks = buildYearWeeks(year, true);
  let fullWeeksCount = 0;
  for (const week of yearWeeks) {
    const validDays = week.filter((k): k is DateKey => k !== null);
    if (
      validDays.length === 7 &&
      validDays.every((k) => Boolean(entries[k]?.moodId || entries[k]?.weather))
    ) {
      fullWeeksCount += 1;
    }
  }

  let fullMonthsCount = 0;
  for (let m = 1; m <= 12; m++) {
    const days = getDaysInMonth(year, m);
    let complete = true;
    for (let d = 1; d <= days; d++) {
      const k = formatDateKey(year, m, d);
      if (!entries[k]?.moodId && !entries[k]?.weather) {
        complete = false;
        break;
      }
    }
    if (complete) fullMonthsCount += 1;
  }

  return {
    filledDaysCount,
    longestStreak,
    topMood,
    topMediaType,
    weekdayMoodInsight,
    fullWeeksCount,
    fullMonthsCount,
  };
}
