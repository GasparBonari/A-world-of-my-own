import { describe, expect, it } from "vitest";
import { advanceAmbience, ambientFrame, sampleButterfly, sampleSmoke, smokePuffs } from "./ambientMotion";

describe("cabin ambience", () => {
  it("holds the current pose with reduced motion and caps long frame gaps", () => {
    expect(advanceAmbience(2, 0.025, true)).toBe(2);
    expect(advanceAmbience(2, 5, false)).toBeCloseTo(2.05);
  });

  it("steps the puffs and staggers their rise from the flue", () => {
    expect(ambientFrame(0.01)).toBe(ambientFrame(0.09));
    expect(ambientFrame(0.1)).toBe(1);
    const plume = Array.from({ length: smokePuffs }, (_, index) => sampleSmoke(0, index));
    expect(plume.map(({ y }) => y)).toEqual(plume.map(({ y }) => y).sort((a, b) => a - b));
    expect(plume[0].y).toBeLessThan(0.5);
    expect(plume.at(-1)!.size).toBeGreaterThan(plume[0].size);
    expect(plume.at(-1)!.opacity).toBeLessThan(plume[0].opacity);
    expect(sampleSmoke(43, 0).y).toBeLessThan(0.2);
  });

  it("flaps and stays within reach of its flower patch", () => {
    expect(sampleButterfly(1, 0).wings).not.toBe(sampleButterfly(0, 0).wings);
    for (let frame = 0; frame < 100; frame++) {
      const { x, y, z } = sampleButterfly(frame, 2);
      expect(Math.abs(x)).toBeLessThanOrEqual(0.68);
      expect(Math.abs(y)).toBeLessThanOrEqual(0.21);
      expect(Math.abs(z)).toBeLessThanOrEqual(0.42);
    }
  });
});
