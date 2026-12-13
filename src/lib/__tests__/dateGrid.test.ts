import { describe, expect, it } from "vitest";
import {
  addDaysToDateKey,
  buildMonthCalendarWeeks,
  buildYearGridMatrix,
  buildYearWeeks,
  computeJournalInsights,
  formatMidnightCountdown,
  getAllYearDateKeys,
  getDaysInMonth,
  getDaysInYear,
  getLocalTodayKey,
  getMsUntilLocalMidnight,
  getWeekdayIndex,
  isEditableDateKey,
  isLeapYear,
  isValidDateKey,
  sanitizeOneWord,
} from "@/lib/dateGrid";
import { DEFAULT_MOODS } from "@/lib/defaults";
import type { DateKey, DayEntry } from "@/types/journal";

describe("dateGrid calendar & leap year integrity", () => {
  it("correctly detects Gregorian leap years", () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2026)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
  });

  it("returns exact days in month and year for leap and non-leap years", () => {
    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2026, 2)).toBe(28);
    expect(getDaysInYear(2024)).toBe(366);
    expect(getDaysInYear(2026)).toBe(365);
    expect(getAllYearDateKeys(2024)).toHaveLength(366);
    expect(getAllYearDateKeys(2026)).toHaveLength(365);
  });

  it("builds a 31x12 Year in Pixels matrix with null padding on invalid dates", () => {
    const leapMatrix = buildYearGridMatrix(2024);
    const stdMatrix = buildYearGridMatrix(2026);

    expect(leapMatrix).toHaveLength(31);
    expect(leapMatrix[28][1]).toBe("2024-02-29"); // Row 29, Feb (col 1)
    expect(stdMatrix[28][1]).toBeNull(); // No Feb 29 in 2026
    expect(stdMatrix[30][3]).toBeNull(); // No Apr 31
    expect(stdMatrix[30][11]).toBe("2026-12-31");
  });

  it("validates strict YYYY-MM-DD strings and avoids timezone drift", () => {
    expect(isValidDateKey("2024-02-29")).toBe(true);
    expect(isValidDateKey("2025-02-29")).toBe(false);
    expect(isValidDateKey("2026-04-31")).toBe(false);
    expect(isValidDateKey("2026-13-01")).toBe(false);
    expect(addDaysToDateKey("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDaysToDateKey("2026-02-28", 1)).toBe("2026-03-01");
  });

  it("aligns weeks that cross month boundaries accurately", () => {
    // Jan 31, 2026 is a Saturday; Feb 1, 2026 is a Sunday.
    expect(getWeekdayIndex("2026-01-31")).toBe(6);
    expect(getWeekdayIndex("2026-02-01")).toBe(0);

    const janWeeks = buildMonthCalendarWeeks(2026, 1, true);
    const lastJanWeek = janWeeks[janWeeks.length - 1];
    // Mon-first: Jan 26..31 (6 days) + 1 trailing null for Sunday Feb 1
    expect(lastJanWeek[5].dateKey).toBe("2026-01-31");
    expect(lastJanWeek[6].dateKey).toBeNull();

    const yearWeeks = buildYearWeeks(2026, true);
    // Find the week containing Jan 31 and Feb 1 together
    const crossWeek = yearWeeks.find((w) => w.includes("2026-01-31"));
    expect(crossWeek).toBeDefined();
    expect(crossWeek?.[5]).toBe("2026-01-31");
    expect(crossWeek?.[6]).toBe("2026-02-01");
  });

  it("computes gentle insights including weekday patterns and streaks", () => {
    const entries: Record<DateKey, DayEntry> = {
      "2026-03-02": { date: "2026-03-02", moodId: "pensive", scribbleSeed: 1, updatedAt: "" }, // Mon
      "2026-03-03": { date: "2026-03-03", moodId: "radiant", scribbleSeed: 2, updatedAt: "" },
      "2026-03-04": { date: "2026-03-04", moodId: "radiant", scribbleSeed: 3, updatedAt: "" },
      "2026-03-09": { date: "2026-03-09", moodId: "pensive", scribbleSeed: 4, updatedAt: "" }, // Mon
    };
    const insights = computeJournalInsights(2026, entries, DEFAULT_MOODS, 3);
    expect(insights.filledDaysCount).toBe(4);
    expect(insights.longestStreak).toBe(3);
    expect(insights.weekdayMoodInsight).toContain("Mondays are mostly");
  });

  it("enforces 48h grace window (today and yesterday) and calculates countdown to midnight", () => {
    const mockNow = new Date(2026, 11, 9, 23, 30, 15, 0); // Dec 9, 2026 23:30:15
    const today = getLocalTodayKey(mockNow);
    expect(today).toBe("2026-12-09");
    expect(isEditableDateKey("2026-12-09", today)).toBe(true); // today
    expect(isEditableDateKey("2026-12-08", today)).toBe(true); // yesterday grace period
    expect(isEditableDateKey("2026-12-07", today)).toBe(false); // 2 days ago locked
    expect(isEditableDateKey("2026-12-10", today)).toBe(false); // future locked
    expect(isEditableDateKey("2026-12-31", "2027-01-01")).toBe(true); // year-boundary grace

    const msLeft = getMsUntilLocalMidnight(mockNow);
    expect(formatMidnightCountdown(msLeft)).toBe("0h 29m 45s");
    expect(sanitizeOneWord("  Hi   world  ")).toBe("Hiworld");
    expect(sanitizeOneWord("Coffee")).toBe("Coffee");
  });
});
