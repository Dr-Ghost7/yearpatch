import { describe, expect, it } from "vitest";
import {
  getRelativeLuminance,
  hexToHsv,
  hsvToHex,
  isDarkColor,
  normalizeHex,
  pointToWheelHs,
  wheelHsToPercent,
} from "@/lib/colorWheel";

describe("colorWheel utilities", () => {
  it("normalizes 3-digit and 6-digit hex codes", () => {
    expect(normalizeHex("f0a")).toBe("#FF00AA");
    expect(normalizeHex(" #56b4e9 ")).toBe("#56B4E9");
    expect(normalizeHex("nope")).toBeNull();
  });

  it("round-trips primary and custom colors cleanly between hex and HSV", () => {
    const samples = ["#FF0000", "#00FF00", "#0000FF", "#E69F00", "#56B4E9", "#FFFFFF", "#000000"];
    for (const hex of samples) {
      const hsv = hexToHsv(hex);
      expect(hsvToHex(hsv.h, hsv.s, hsv.v)).toBe(hex);
    }
  });

  it("maps wheel coordinates and clamps saturation to the wheel circle", () => {
    const rightEdge = pointToWheelHs(50, 0, 50);
    expect(rightEdge.h).toBeCloseTo(0, 4);
    expect(rightEdge.s).toBeCloseTo(1, 4);

    const outside = pointToWheelHs(0, 120, 50);
    expect(outside.h).toBeCloseTo(90, 4);
    expect(outside.s).toBe(1);

    const center = wheelHsToPercent(180, 0);
    expect(center).toEqual({ xPct: 50, yPct: 50 });

    const leftEdge = wheelHsToPercent(180, 1);
    expect(leftEdge.xPct).toBeCloseTo(0, 4);
    expect(leftEdge.yPct).toBeCloseTo(50, 4);
  });

  it("detects dark colors accurately so patterns and labels switch to light ink", () => {
    expect(getRelativeLuminance("#000000")).toBe(0);
    expect(getRelativeLuminance("#FFFFFF")).toBe(1);

    expect(isDarkColor("#000000")).toBe(true);
    expect(isDarkColor("#1A1A2E")).toBe(true);
    expect(isDarkColor("#6D597A")).toBe(true);
    expect(isDarkColor("#0072B2")).toBe(true);

    expect(isDarkColor("#FAF5EA")).toBe(false);
    expect(isDarkColor("#F4A261")).toBe(false);
    expect(isDarkColor("#8AB17D")).toBe(false);
    expect(isDarkColor(undefined)).toBe(false);
  });
});
