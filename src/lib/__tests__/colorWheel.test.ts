import { describe, expect, it } from "vitest";
import {
  hexToHsv,
  hsvToHex,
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
});
