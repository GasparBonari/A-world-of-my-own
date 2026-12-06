import { describe, expect, it } from "vitest";
import { bakeHeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import { headlandStepProfile, headlandSteps, withHeadlandSteps } from "./headlandSteps";

const field = bakeHeightField(islandDef);
const surface = (x: number, z: number) => field.surfaceHeightAt(x, z);
const profile = headlandStepProfile(surface);
const [footX, footZ] = headlandSteps.foot;
const up = [-Math.sin(headlandSteps.yaw), -Math.cos(headlandSteps.yaw)] as const;
const across = [-up[1], up[0]] as const;
const at = (along: number, side: number) => [
  footX + up[0] * along + across[0] * side, footZ + up[1] * along + across[1] * side,
] as const;

describe("headland steps", () => {
  it("climbs from the trail to the knoll top in risers the player can step", () => {
    const heights = [0, ...profile.treads.map(({ height }) => height)];
    for (let index = 1; index < heights.length; index++) {
      expect(heights[index] - heights[index - 1]).toBeLessThanOrEqual(headlandSteps.maxRiser + 1e-9);
    }
    expect(profile.base + heights.at(-1)!).toBeCloseTo(headlandSteps.top, 6);
    expect(profile.treads[0].start).toBe(0);
    for (let index = 1; index < profile.treads.length; index++) {
      expect(profile.treads[index].start).toBe(profile.treads[index - 1].end);
    }
  });

  it("keeps every tread on or above the ground and its blocks reaching below it", () => {
    for (const { start, end, height, bottom } of profile.treads) {
      for (let along = start; along <= end; along += 0.05) {
        for (const side of [-1, -0.5, 0, 0.5, 1]) {
          const ground = surface(...at(along, side)) - profile.base;
          expect(height).toBeGreaterThan(ground - 0.06);
          expect(bottom).toBeLessThanOrEqual(ground + 1e-9);
        }
      }
    }
  });

  it("stands the player on the treads only within the flight", () => {
    const ground = withHeadlandSteps(profile, (x, z) => ({ height: surface(x, z), slope: 0.5 }));
    const tread = profile.treads[10];
    const [x, z] = at((tread.start + tread.end) / 2, 0);
    expect(ground(x, z)).toEqual({ height: profile.base + tread.height, slope: 0 });
    const [outsideX, outsideZ] = at((tread.start + tread.end) / 2, headlandSteps.width);
    expect(ground(outsideX, outsideZ)?.height).toBe(surface(outsideX, outsideZ));
  });
});
