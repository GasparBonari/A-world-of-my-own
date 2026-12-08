import { describe, expect, it } from "vitest";
import { bakeHeightField } from "./heightField";
import { islandDef } from "./islandDef";
import { pebbleSolid, plantPathEdges } from "./pathEdges";
import { pathSegments } from "./paths";
import { createRivers } from "./river";

const field = bakeHeightField(islandDef);
const plants = plantPathEdges(islandDef, field);
const trails = pathSegments(islandDef.paths, 0);
const trailDistance = (x: number, z: number) => Math.min(...trails.map((trail) => trail.distanceAt(x, z)));

describe("trail verge planting", () => {
  it("is deterministic and plants tufts, pebbles and flowers along the trails", () => {
    expect(plantPathEdges(islandDef, field)).toEqual(plants);
    expect(plantPathEdges({ ...islandDef, seed: islandDef.seed + 1 }, field)).not.toEqual(plants);
    const count = (model: string) => plants.filter((plant) => plant.model === model).length;
    expect(count("grass_tuft")).toBeGreaterThan(80);
    expect(count("rock_round")).toBeGreaterThan(20);
    expect(count("meadow_flowers")).toBeGreaterThan(20);
    expect(plants.length).toBe(count("grass_tuft") + count("rock_round") + count("meadow_flowers"));
    // Every plant hugs a trail.
    for (const { x, z } of plants) expect(trailDistance(x, z)).toBeLessThan(1.6);
  });

  it("keeps the walkable width clear, and pebbles' colliders off it on every tier", () => {
    for (const { model, x, z, scale, rank } of plants) {
      expect(trailDistance(x, z)).toBeGreaterThanOrEqual(0.05);
      if (model === "rock_round") {
        expect(trailDistance(x, z)).toBeGreaterThanOrEqual(pebbleSolid * scale);
        expect(rank).toBe(0);
      }
    }
  });

  it("leaves rivers, the beach, snow and colliders bare", () => {
    const rivers = createRivers(islandDef.rivers);
    for (const { x, y, z } of plants) {
      const height = field.surfaceHeightAt(x, z);
      expect(y).toBeLessThan(height);
      expect(height).toBeLessThan(islandDef.peak.snowLine);
      const river = rivers.sample(x, z)!;
      expect(river.distance).toBeGreaterThan(river.width / 2 + river.river.bank);
      expect(height >= 4.5 || z / Math.hypot(x, z) <= 0.78).toBe(true);
    }
    const [first] = plants;
    const blocked = plantPathEdges(islandDef, field, [{ shape: "circle", x: first.x, z: first.z, radius: 0.3 }]);
    expect(blocked).not.toContainEqual(first);
    expect(blocked).toContainEqual(plants.at(-1));
  });
});
