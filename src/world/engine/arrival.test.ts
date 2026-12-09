import { describe, expect, it } from "vitest";
import { arrivalPan, fitOverview, geometricZoom, smootherstep } from "./arrival";
import { overviewFrame } from "./cameraPresets";

describe("overview fit", () => {
  it("uses the height in landscape and the width in portrait", () => {
    const inset = { left: 0, bottom: 0 };
    expect(fitOverview(1440, 720, inset)).toEqual({ pixelsPerUnit: 720 / 205, x: -0, y: 0 });
    expect(fitOverview(390, 844, inset)).toEqual({ pixelsPerUnit: 390 / 365, x: -0, y: 0 });
  });

  it.each([
    { width: 1280, height: 720, left: 360, bottom: 0 },
    { width: 390, height: 844, left: 0, bottom: 320 },
    { width: 390, height: 440, left: 0, bottom: 250 },
  ])("fits and centres the island in the available area of a $width × $height viewport", ({ width, height, left, bottom }) => {
    const { pixelsPerUnit, x, y } = fitOverview(width, height, { left, bottom });
    const [frameWidth, frameHeight] = overviewFrame;
    expect(pixelsPerUnit).toBe(Math.min((width - left) / frameWidth, (height - bottom) / frameHeight));
    expect(width / 2 - x * pixelsPerUnit).toBeCloseTo((width + left) / 2);
    expect(height / 2 + y * pixelsPerUnit).toBeCloseTo((height - bottom) / 2);
  });

  it("retains a drawable area for an oversized inset", () => {
    expect(fitOverview(390, 844, { left: Infinity, bottom: 900 }).pixelsPerUnit).toBe(1 / 365);
  });

  it("can fit below the current portrait hero", () => {
    const { pixelsPerUnit, y } = fitOverview(390, 844, { left: 0, bottom: 0, top: 470 });
    expect(pixelsPerUnit).toBe(390 / 365);
    expect(844 / 2 + y * pixelsPerUnit).toBeCloseTo((844 + 470) / 2);
  });
});

describe("arrival flight", () => {
  it("zooms from the overview to the play scale monotonically", () => {
    const zoom = (time: number) => geometricZoom(3, 32, smootherstep(time));
    const samples = [0, 0.25, 0.5, 0.75, 1].map(zoom);
    expect(samples[0]).toBe(3);
    expect(samples[4]).toBeCloseTo(32);
    expect(samples.slice(1).every((sample, index) => sample > samples[index])).toBe(true);
  });

  it("changes scale by the same ratio for equal steps of eased progress", () => {
    const samples = [0, 0.25, 0.5, 0.75, 1].map((eased) => geometricZoom(2, 32, eased));
    samples.slice(1).forEach((sample, index) => expect(sample / samples[index]).toBeCloseTo(2));
  });

  it("moves the centre ahead of the zoom and holds it for the last 30 percent", () => {
    expect(arrivalPan(0)).toBe(0);
    expect(arrivalPan(0.35)).toBeCloseTo(0.5);
    expect(arrivalPan(0.5)).toBeGreaterThan(smootherstep(0.5));
    expect(arrivalPan(0.7)).toBe(1);
    expect(arrivalPan(1)).toBe(1);
  });
});
