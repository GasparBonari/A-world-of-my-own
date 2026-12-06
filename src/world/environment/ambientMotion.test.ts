import { describe, expect, it } from "vitest";
import {
  advanceAmbience, ambientFrame, beamQuads, campfirePuffs, flameTongues, mistVeils, sampleBeam, sampleButterfly,
  sampleCampfireSmoke, sampleFlame, sampleSmoke, sampleSpray, smokePuffs, sprayPuffs,
} from "./ambientMotion";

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

  it("throws spray up from the plunge pool and drifts it downstream", () => {
    for (let frame = 0; frame < 200; frame++) {
      for (let index = 0; index < sprayPuffs + mistVeils; index++) {
        const { along, across, y, size, opacity } = sampleSpray(frame, index, 7.6);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(7.6 * 0.5);
        expect(Math.abs(across)).toBeLessThan(1.5);
        expect(along).toBeGreaterThan(-0.5);
        expect(size).toBeGreaterThan(0.4);
        expect(opacity).toBeGreaterThanOrEqual(0);
        expect(opacity).toBeLessThanOrEqual(1);
      }
    }
    const young = sampleSpray(0, 0, 7.6);
    const older = sampleSpray(8, 0, 7.6);
    expect(older.along).toBeGreaterThan(young.along);
  });

  it("flickers the campfire through stepped shapes that stand on the fire", () => {
    for (let index = 0; index < flameTongues; index++) {
      const shapes = new Set<number>();
      for (let frame = 0; frame < 12; frame++) {
        const { y, height, width, shape } = sampleFlame(frame, index);
        expect(y).toBeCloseTo(height / 2);
        expect(height).toBeGreaterThan(width);
        expect(height).toBeLessThan(1.5);
        shapes.add(shape);
      }
      expect(shapes.size).toBe(6);
    }
    expect(sampleFlame(0, 0).height).not.toBe(sampleFlame(1, 0).height);
  });

  it("starts campfire smoke above the flames", () => {
    for (let frame = 0; frame < 100; frame++) {
      for (let index = 0; index < campfirePuffs; index++) {
        const { y, size } = sampleCampfireSmoke(frame, index);
        expect(y).toBeGreaterThan(0.85);
        expect(size).toBeLessThan(1.4);
      }
    }
  });

  it("turns the lighthouse beam in 15° steps with two opposite beams", () => {
    const step = Math.PI / 12;
    const headings = new Set<number>();
    for (let frame = 0; frame < 200; frame++) {
      const [first, , second] = Array.from({ length: beamQuads }, (_, index) => sampleBeam(frame, index));
      expect(first.yaw / step).toBeCloseTo(Math.round(first.yaw / step), 9);
      expect(second.yaw - first.yaw).toBeCloseTo(Math.PI, 9);
      headings.add(first.yaw);
    }
    expect(headings.size).toBe(24);
    expect(sampleBeam(0, 0).yaw).toBe(sampleBeam(4, 0).yaw);
    expect([0, 1, 2, 3].map((index) => sampleBeam(0, index).upright)).toEqual([false, true, false, true]);
  });

  it("holds the beam still with reduced motion", () => {
    const time = advanceAmbience(3.2, 0.5, true);
    expect(sampleBeam(ambientFrame(time), 0)).toEqual(sampleBeam(ambientFrame(3.2), 0));
  });
});
