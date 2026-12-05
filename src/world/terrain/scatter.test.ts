import { describe, expect, it } from "vitest";
import type { Collider } from "../collision/colliders";
import { bakeHeightField } from "./heightField";
import { islandDef } from "./islandDef";
import { createRivers } from "./river";
import { beyondScatterFog, buildScatter, scatterModels } from "./scatter";

const field = bakeHeightField(islandDef);
const placements = buildScatter(islandDef, field);

describe("island scatter", () => {
  it("culls only when the entire prop is beyond the view-space fog plane", () => {
    const camera = { x: 10, y: 7, z: 20 };
    const east = { x: 1, y: 0, z: 0 };
    expect(beyondScatterFog({ x: 103, y: 7, z: 20 }, 4, camera, east, 90)).toBe(false);
    expect(beyondScatterFog({ x: 104, y: 7, z: 20 }, 4, camera, east, 90)).toBe(true);
    expect(beyondScatterFog({ x: 60, y: 7, z: 106 }, 4, camera, east, 90)).toBe(false);
    const downward = { x: 0, y: -Math.SQRT1_2, z: -Math.SQRT1_2 };
    expect(beyondScatterFog({ x: 10, y: -63, z: -50 }, 4, camera, downward, 90)).toBe(true);
  });

  it("generates stable quality ranks and transforms from the seed", () => {
    expect(buildScatter(islandDef, field)).toEqual(placements);
    expect(buildScatter({ ...islandDef, seed: islandDef.seed + 1 }, field)).not.toEqual(placements);
    const bankOnly = new Set(["reed_clump"]);
    expect(new Set(placements.map(({ model }) => model)))
      .toEqual(new Set(Object.keys(scatterModels).filter((model) => !bankOnly.has(model))));
    expect(placements.map(({ rank }) => rank)).toEqual(placements.map(({ rank }) => rank).sort((a, b) => a - b));
  });

  it("roots each model at its terrain surface and keeps vegetation in its elevation band", () => {
    for (const { model, x, y, z } of placements) {
      const height = field.surfaceHeightAt(x, z);
      expect(y).toBeLessThan(height);
      if (model === "palm") {
        expect(z / Math.hypot(x, z)).toBeGreaterThan(0.78);
        expect(height).toBeGreaterThanOrEqual(1.3);
        expect(height).toBeLessThan(8.5);
      } else if (model.startsWith("tree_pine")) {
        expect(height).toBeGreaterThan(12);
        expect(height).toBeLessThan(36.5);
      } else if (model.startsWith("tree_broadleaf")) {
        expect(height).toBeGreaterThanOrEqual(6.7);
        expect(height).toBeLessThanOrEqual(21);
      } else if (model.startsWith("rock")) {
        expect(height).toBeGreaterThanOrEqual(-1.65);
      } else {
        expect(height).toBeGreaterThanOrEqual(2.2);
        expect(height).toBeLessThan(29);
      }
    }
  });

  it("keeps the trail width, rounded ends and flatten zone cores clear", () => {
    for (const { model, x, z, scale } of placements) {
      const { footprint, wind } = scatterModels[model];
      const radius = footprint * scale + (wind ? 0.23 : 0);
      for (const { center: [cx, cz], radii: [rx, rz] } of islandDef.flattenZones) {
        expect(Math.hypot((x - cx) / rx, (z - cz) / rz)).toBeGreaterThanOrEqual(1 + radius / Math.min(rx, rz));
      }
      for (const { points, width } of islandDef.paths) {
        for (const [index, [endX, endZ]] of points.slice(1).entries()) {
          const [startX, startZ] = points[index];
          const dx = endX - startX;
          const dz = endZ - startZ;
          const segmentLength = Math.hypot(dx, dz);
          const along = ((x - startX) * dx + (z - startZ) * dz) / segmentLength;
          const t = Math.max(0, Math.min(1, along / segmentLength));
          expect(Math.hypot(x - startX - t * dx, z - startZ - t * dz)).toBeGreaterThanOrEqual(width / 2 + radius);
        }
      }
    }
  });

  it("keeps every base out of the river channel", () => {
    const rivers = createRivers(islandDef.rivers);
    for (const { x, z } of placements) {
      const river = rivers.sample(x, z)!;
      expect(river.distance).toBeGreaterThan(river.width / 2 + river.river.bank);
      expect(rivers.surfaceAt(x, z)).toBeUndefined();
    }
  });

  it("rejects both circle and rotated box footprints without shifting other placements", () => {
    const [first, second] = placements;
    const radius = scatterModels[first.model].footprint * first.scale;
    const obstacles: Collider[] = [
      { shape: "circle", x: first.x + radius, z: first.z, radius: 0.2 },
      { shape: "box", x: second.x, z: second.z, halfX: 1.7, halfZ: 0.4, yaw: Math.PI / 3 },
    ];
    const filtered = buildScatter(islandDef, field, obstacles);
    expect(filtered).not.toContainEqual(first);
    expect(filtered).not.toContainEqual(second);
    expect(filtered).toContainEqual(placements.at(-1));
    expect(placements.filter((placement) => filtered.some(({ rank }) => rank === placement.rank))).toEqual(filtered);
  });
});
