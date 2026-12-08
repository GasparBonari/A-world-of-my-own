import { describe, expect, it } from "vitest";
import { bakeHeightField, seaStacks } from "./heightField";
import { islandDef } from "./islandDef";
import { placeSeaStackRocks } from "./seaStacks";

const field = bakeHeightField(islandDef);
const stacks = seaStacks(islandDef);
const rocks = placeSeaStackRocks(islandDef, field);

describe("sea stacks", () => {
  it("are seeded, and stay off the beach", () => {
    expect(seaStacks(islandDef)).toEqual(stacks);
    expect(seaStacks({ ...islandDef, seed: islandDef.seed + 1 })).not.toEqual(stacks);
    expect(stacks.length).toBeGreaterThan(islandDef.stacks.clusters / 2);
    expect(stacks.length).toBeLessThanOrEqual(islandDef.stacks.clusters * islandDef.stacks.perCluster);
    for (const { x, z } of stacks) {
      expect(z / Math.hypot(x, z)).toBeLessThanOrEqual(islandDef.beach.southness[0] + 0.1);
    }
  });

  it("raise hidden shoals: just under the surface, with deep water around them", () => {
    for (const { x, z, radius } of stacks) {
      const top = field.heightAt(x, z);
      // Below the depth where terrain is drawn, so only the ocean shows, and the land stays one piece.
      expect(top).toBeLessThan(-0.15);
      expect(top).toBeGreaterThan(islandDef.stacks.top - 1);
      const outward = (radius + 4) / Math.hypot(x, z);
      expect(field.heightAt(x * (1 + outward), z * (1 + outward))).toBeLessThan(top - 2);
    }
  });

  it("stand a tall crag on every shoal, the same on every tier, with bases under the water", () => {
    const crags = rocks.filter(({ stretch }) => (stretch ?? 1) >= 1.8);
    expect(crags).toHaveLength(stacks.length);
    for (const rock of rocks) {
      expect(rock.rank).toBe(0);
      expect(rock.y).toBeLessThan(0);
      expect(["rock", "rock_round", "rock_slab"]).toContain(rock.model);
    }
  });
});
