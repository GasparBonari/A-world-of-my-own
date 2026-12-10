import { describe, expect, it } from "vitest";
import { islandDef } from "../terrain/islandDef";
import { pathSegments } from "../terrain/paths";
import { boardReach, labelWidth, signpostLayout } from "./signposts";

const signposts = signpostLayout(islandDef);

describe("signposts", () => {
  it("stands at the cabin trailhead, the campsite and the lift base, clear of every trail", () => {
    expect(signposts.map(({ boards }) => boards.map(({ label }) => label))).toEqual([
      ["Lighthouse", "Campsite", "Beach", "Cabin"], ["Ski lift", "Cabin"], ["Campsite"],
    ]);
    const trails = pathSegments(islandDef.paths, 0);
    for (const { at } of signposts) {
      expect(Math.min(...trails.map((trail) => trail.distanceAt(...at)))).toBeGreaterThanOrEqual(1.2);
    }
  });

  it("points each board along its trail, away from the junction", () => {
    for (const [index, { at, boards }] of signposts.entries()) {
      for (const [board, { trail: id }] of islandDef.signposts[index].boards.entries()) {
        const { points } = islandDef.paths.find((path) => path.id === id)!;
        const near = (point: readonly [number, number]) => Math.hypot(point[0] - at[0], point[1] - at[1]);
        const [end, next] = near(points[0]) <= near(points.at(-1)!) ? points : [...points].reverse();
        const heading = Math.atan2(next[1] - end[1], next[0] - end[0]);
        // The board's +X turned by its angle about +Y ends up at (cos, −sin).
        const angle = boards[board].angle * Math.PI / 180;
        expect(Math.cos(angle) * Math.cos(heading) - Math.sin(angle) * Math.sin(heading)).toBeGreaterThan(0.9);
      }
    }
  });

  it("sizes each board to its name in texels", () => {
    expect(labelWidth("Cabin")).toBe(18);
    expect(labelWidth("Ski lift")).toBe(26);
    expect(boardReach("Lighthouse")).toBeCloseTo(0.15 + 38 / 16 + 3.5 / 16);
  });

  it("refuses a signpost naming a missing trail", () => {
    expect(() => signpostLayout({ ...islandDef, signposts: [{ at: [0, 0], boards: [{ trail: "nowhere", label: "X" }] }] }))
      .toThrow(/nowhere/);
  });
});
