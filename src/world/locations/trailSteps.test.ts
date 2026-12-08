import { describe, expect, it } from "vitest";
import { bakeHeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import { maxRiser, stepProfile, trailFlights, withTrailSteps, type TrailFlight } from "./trailSteps";

const field = bakeHeightField(islandDef);
const surface = (x: number, z: number) => field.surfaceHeightAt(x, z);
const flights = trailFlights(islandDef.paths).map((flight) => ({ flight, profile: stepProfile(flight, surface) }));
const at = ({ foot, up, across }: TrailFlight, along: number, side: number) => [
  foot[0] + up[0] * along + across[0] * side, foot[1] + up[1] * along + across[1] * side,
] as const;

describe("trail steps", () => {
  it("names one flight per declared pitch: the headland knoll and the top of the lift trail", () => {
    expect(flights.map(({ flight }) => flight.name)).toEqual(["steps_headland_0", "steps_lift_0"]);
  });

  it("climbs from the foot to the head's height in risers the player can step", () => {
    for (const { flight, profile } of flights) {
      const heights = [0, ...profile.treads.map(({ height }) => height)];
      for (let index = 1; index < heights.length; index++) {
        expect(heights[index] - heights[index - 1]).toBeLessThanOrEqual(maxRiser + 1e-9);
      }
      expect(profile.base + heights.at(-1)!).toBeCloseTo(surface(...at(flight, flight.reach, 0)), 6);
      expect(profile.treads[0].start).toBe(0);
      for (let index = 1; index < profile.treads.length; index++) {
        expect(profile.treads[index].start).toBe(profile.treads[index - 1].end);
      }
    }
    // The headland flight still lands on the knoll's level top.
    const knoll = islandDef.flattenZones.find(({ id }) => id === "lighthouse")!;
    expect(flights[0].profile.base + flights[0].profile.treads.at(-1)!.height).toBeCloseTo(knoll.height, 6);
  });

  it("keeps every tread on or above the ground and its blocks reaching below it", () => {
    for (const { flight, profile } of flights) {
      for (const { start, end, height, bottom } of profile.treads) {
        for (let along = start; along <= end; along += 0.05) {
          for (const side of [-1, -0.5, 0, 0.5, 1]) {
            const ground = surface(...at(flight, along, side * flight.width / 2)) - profile.base;
            expect(height).toBeGreaterThan(ground - 0.06);
            expect(bottom).toBeLessThanOrEqual(ground + 1e-9);
          }
        }
      }
    }
  });

  it("stands the player on the treads only within each flight", () => {
    const ground = withTrailSteps(flights, (x, z) => ({ height: surface(x, z), slope: 0.5 }));
    for (const { flight, profile } of flights) {
      const tread = profile.treads[Math.floor(profile.treads.length / 2)];
      const [x, z] = at(flight, (tread.start + tread.end) / 2, 0);
      expect(ground(x, z)).toEqual({ height: profile.base + tread.height, slope: 0 });
      const [outsideX, outsideZ] = at(flight, (tread.start + tread.end) / 2, flight.width);
      expect(ground(outsideX, outsideZ)?.height).toBe(surface(outsideX, outsideZ));
    }
  });
});
