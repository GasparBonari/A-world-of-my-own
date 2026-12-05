import { describe, expect, it } from "vitest";
import { clearExplorePosition, segmentBoundsEntry } from "../engine/exploreCamera";
import { bridgeCameraBounds, withBridgeGround } from "./bridgeGround";

const position = [-22.5, 7.3, 56] as const;
const [x, y, z] = position;
const bed = { height: 7.5, slope: 0.1, water: 8.4 };
const ground = withBridgeGround(position, () => bed);
const cameraBounds = bridgeCameraBounds(position);
const waterHeight = () => bed.water;

describe("bridge surfaces", () => {
  it("uses the sloped deck inside the footprint and preserves the river sample beside it", () => {
    expect(ground(x, z)).toEqual({ height: y + 3.15, slope: 0 });
    expect(ground(x - 4.4, z)?.height).toBeCloseTo(y + (1.51 + 2.38) / 2);
    expect(ground(x - 4.4, z)?.slope).toBeCloseTo(Math.atan((2.38 - 1.51) / 2.2));
    expect(ground(x, z + 1.66)).toBe(bed);
    expect(ground(x - 5.51, z)).toBe(bed);
    const bank = { height: 8.9, slope: 0.2 };
    expect(withBridgeGround(position, () => bank)(x - 5.5, z)).toBe(bank);
  });

  it("allows Explore arms over and under the arch but stops an arm through the deck or rails", () => {
    for (const height of [9.05, 12.2]) {
      const target = { x, y: height, z: z - 3 };
      const desired = { x, y: height, z: z + 3 };
      expect(clearExplorePosition(target, desired, waterHeight, cameraBounds)).toEqual(desired);
    }

    for (const height of [10.4, 11.35]) {
      const target = { x, y: height, z: z - 3 };
      const desired = { x, y: height, z: z + 3 };
      const result = clearExplorePosition(target, desired, waterHeight, cameraBounds);
      expect(result.z).toBeLessThan(z - 1.65);
      expect(result.z).toBeGreaterThan(target.z);
      expect(cameraBounds.every((bound) => segmentBoundsEntry(target, result, bound, bound.padding) === undefined)).toBe(true);
    }
  });
});
