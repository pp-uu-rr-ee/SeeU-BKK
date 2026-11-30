import { describe, expect, test } from "bun:test";
import { clampSheetDrag, shouldToggleSheet } from "../sheet-drag";

describe("clampSheetDrag", () => {
  test("open sheet only moves down, up to the full travel", () => {
    expect(clampSheetDrag(true, -40, 500)).toBe(0);
    expect(clampSheetDrag(true, 120, 500)).toBe(120);
    expect(clampSheetDrag(true, 900, 500)).toBe(500);
  });

  test("collapsed sheet only moves up, up to the full travel", () => {
    expect(clampSheetDrag(false, 40, 500)).toBe(0);
    expect(clampSheetDrag(false, -120, 500)).toBe(-120);
    expect(clampSheetDrag(false, -900, 500)).toBe(-500);
  });

  test("no travel measured yet means no movement", () => {
    expect(clampSheetDrag(false, -50, 0)).toBe(0);
    expect(clampSheetDrag(true, 50, -10)).toBe(0);
  });
});

describe("shouldToggleSheet", () => {
  test("swipe up past a quarter opens a collapsed sheet", () => {
    expect(shouldToggleSheet(false, -110, 0, 400)).toBe(true);
    expect(shouldToggleSheet(false, -90, 0, 400)).toBe(false);
  });

  test("threshold is capped at 100px on tall sheets", () => {
    expect(shouldToggleSheet(true, 101, 0, 800)).toBe(true);
    expect(shouldToggleSheet(true, 99, 0, 800)).toBe(false);
  });

  test("a quick flick toggles even when short", () => {
    expect(shouldToggleSheet(true, 30, 0.8, 600)).toBe(true);
    expect(shouldToggleSheet(false, -30, -0.8, 600)).toBe(true);
  });

  test("tiny or wrong-direction movement does not toggle", () => {
    expect(shouldToggleSheet(true, 5, 2, 600)).toBe(false);
    expect(shouldToggleSheet(true, 0, 0, 600)).toBe(false);
    expect(shouldToggleSheet(false, 30, 1, 600)).toBe(false);
    expect(shouldToggleSheet(true, 30, -0.8, 600)).toBe(false);
  });
});
