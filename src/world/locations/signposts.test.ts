import { describe, expect, it } from "vitest";
import { islandDef } from "../terrain/islandDef";
import { pathSegments } from "../terrain/paths";
import { signpostLayout } from "./signposts";

const signposts = signpostLayout(islandDef);

describe("signposts", () => {
  it("stands at the cabin trailhead, the campsite and the lift base, clear of every trail", () => {
    expect(signposts.map(({ angles }) => angles.length)).toEqual([3, 2, 1]);
    const trails = pathSegments(islandDef.paths, 0);
    for (const { at } of signposts) {
      // Boards reach about a metre from the post, so they never hang over the walkable width.
      expect(Math.min(...trails.map((trail) => trail.distanceAt(...at)))).toBeGreaterThanOrEqual(1.2);
    }
  });

  it("points each board along its trail, away from the junction", () => {
    for (const [index, { at, angles }] of signposts.entries()) {
      for (const [board, id] of islandDef.signposts[index].trails.entries()) {
        const { points } = islandDef.paths.find((path) => path.id === id)!;
        const near = (point: readonly [number, number]) => Math.hypot(point[0] - at[0], point[1] - at[1]);
        const [end, next] = near(points[0]) <= near(points.at(-1)!) ? points : [...points].reverse();
        const heading = Math.atan2(next[1] - end[1], next[0] - end[0]);
        // The board's +X turned by its angle about +Y ends up at (cos, −sin).
        const angle = angles[board] * Math.PI / 180;
        expect(Math.cos(angle) * Math.cos(heading) - Math.sin(angle) * Math.sin(heading)).toBeGreaterThan(0.9);
      }
    }
  });

  it("refuses a signpost naming a missing trail", () => {
    expect(() => signpostLayout({ ...islandDef, signposts: [{ at: [0, 0], trails: ["nowhere"] }] })).toThrow(/nowhere/);
  });
});
