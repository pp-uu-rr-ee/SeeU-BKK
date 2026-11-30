import { describe, expect, test } from "bun:test";
import {
  MAP_BACKGROUNDS,
  ROUTE_COLORS,
  contrastRatio,
  routeCasingPaint,
  routeLinePaint,
  type MapStyleName,
} from "../route-style";

const STYLES: MapStyleName[] = ["light", "dark", "satellite"];

describe("route colours", () => {
  test.each(STYLES)("%s: line meets 3:1 non-text contrast against the map", (style: MapStyleName) => {
    expect(contrastRatio(ROUTE_COLORS[style].line, MAP_BACKGROUNDS[style])).toBeGreaterThanOrEqual(3);
  });

  test.each(STYLES)("%s: casing separates clearly from the line", (style: MapStyleName) => {
    expect(contrastRatio(ROUTE_COLORS[style].line, ROUTE_COLORS[style].casing)).toBeGreaterThanOrEqual(4.5);
  });

  test("dark and satellite no longer use the light-map teal", () => {
    expect(ROUTE_COLORS.dark.line).not.toBe(ROUTE_COLORS.light.line);
    expect(ROUTE_COLORS.satellite.line).not.toBe(ROUTE_COLORS.light.line);
  });

  test("casing is drawn wider than the line", () => {
    for (const style of STYLES) {
      expect(routeCasingPaint(style)["line-width"]).toBeGreaterThan(routeLinePaint(style)["line-width"]);
    }
  });

  test("dashed fallback keeps the dash pattern", () => {
    expect(routeLinePaint("dark", { dashed: true })["line-dasharray"]).toEqual([2, 2]);
    expect("line-dasharray" in routeLinePaint("dark")).toBe(false);
  });

  test("contrastRatio matches known values", () => {
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21, 0);
    expect(contrastRatio("#777777", "#777777")).toBeCloseTo(1, 5);
  });
});
