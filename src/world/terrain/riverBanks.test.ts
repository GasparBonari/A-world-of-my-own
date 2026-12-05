import { describe, expect, it } from "vitest";
import { bakeHeightField } from "./heightField";
import { islandDef } from "./islandDef";
import { pathSegments } from "./paths";
import { createRivers } from "./river";
import { plantRiverBanks } from "./riverBanks";

const field = bakeHeightField(islandDef);
const rivers = createRivers(islandDef.rivers);
const plants = plantRiverBanks(islandDef, field);

describe("river bank planting", () => {
  it("is deterministic and uses reeds, ferns and boulders", () => {
    expect(plantRiverBanks(islandDef, field)).toEqual(plants);
    expect(new Set(plants.map(({ model }) => model))).toEqual(new Set(["reed_clump", "grass_tuft", "bush", "rock_round", "rock"]));
    expect(plants.filter(({ model }) => model === "reed_clump").length).toBeGreaterThan(20);
  });

  it("roots reeds at the waterline and ferns on dry banks", () => {
    for (const { model, x, y, z } of plants) {
      const river = rivers.sample(x, z)!;
      const ground = field.surfaceHeightAt(x, z);
      expect(y).toBeLessThan(ground);
      if (model === "reed_clump") {
        expect(ground).toBeGreaterThanOrEqual(river.surface - 0.1);
        expect(river.distance).toBeLessThanOrEqual(river.width / 2 + river.river.bank + 0.6);
      }
      if (model === "grass_tuft" || model === "bush") expect(rivers.surfaceAt(x, z)).toBeUndefined();
    }
  });

  it("keeps the trails clear and every boulder on every tier", () => {
    const trails = pathSegments(islandDef.paths, 0);
    for (const { model, x, z, rank } of plants) {
      expect(Math.min(...trails.map((trail) => trail.distanceAt(x, z)))).toBeGreaterThanOrEqual(0.9);
      if (model.startsWith("rock")) expect(rank).toBe(0);
    }
  });

  it("flanks the plunge pool with boulders", () => {
    const [fall] = rivers.falls;
    const pool = plants.filter(({ model, x, z }) => model.startsWith("rock") &&
      Math.abs(rivers.sample(x, z)!.along - fall.along) < 6);
    expect(pool.length).toBeGreaterThanOrEqual(4);
    for (const { x, y, z } of pool) {
      // Seated on the pool's banks, not hanging on the gorge wall.
      expect(y).toBeLessThan(rivers.sample(x, z)!.surface + 0.8);
    }
  });
});
