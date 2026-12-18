import { describe, expect, it } from "vitest";
import type { Collider } from "../collision/colliders";
import { bakeHeightField } from "./heightField";
import { islandDef } from "./islandDef";
import { createRivers } from "./river";
import { beyondScatterFog, buildScatter, driftBand, groveAt, groves, scatterModels } from "./scatter";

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
        expect(height).toBeLessThan(islandDef.peak.snowLine + 2);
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

  // Plain loops gather the offenders and assert once: an expect per check made these tests time out under load.
  it("keeps the trail width, rounded ends and flatten zone cores clear", () => {
    const blocked: string[] = [];
    for (const { model, x, z, scale } of placements) {
      const { footprint, wind } = scatterModels[model];
      const radius = footprint * scale + (wind ? 0.23 : 0);
      for (const [zone, { center: [cx, cz], radii: [rx, rz] }] of islandDef.flattenZones.entries()) {
        if (Math.hypot((x - cx) / rx, (z - cz) / rz) < 1 + radius / Math.min(rx, rz)) {
          blocked.push(`${model} at ${x}, ${z} in flatten zone ${zone}`);
        }
      }
      for (const [path, { points, width }] of islandDef.paths.entries()) {
        for (let index = 1; index < points.length; index++) {
          const [startX, startZ] = points[index - 1];
          const [endX, endZ] = points[index];
          const dx = endX - startX;
          const dz = endZ - startZ;
          const segmentLength = Math.hypot(dx, dz);
          const along = ((x - startX) * dx + (z - startZ) * dz) / segmentLength;
          const t = Math.max(0, Math.min(1, along / segmentLength));
          if (Math.hypot(x - startX - t * dx, z - startZ - t * dz) < width / 2 + radius) {
            blocked.push(`${model} at ${x}, ${z} on path ${path}, segment ${index}`);
          }
        }
      }
    }
    expect(blocked).toEqual([]);
  });

  it("grows pines up to the snow line and raises crags only on the upper peak", () => {
    const { snowLine, crags } = islandDef.peak;
    const pines = placements.filter(({ model }) => model.startsWith("tree_pine"));
    // Enough pines stand within 10 m below the snow line for the shader's dusting to read.
    expect(pines.filter(({ y }) => y > snowLine - 10).length).toBeGreaterThanOrEqual(10);

    const crag = placements.filter(({ stretch }) => (stretch ?? 1) > 1);
    expect(crag.length).toBeGreaterThanOrEqual(15);
    for (const { model, x, z, stretch } of crag) {
      expect(model.startsWith("rock")).toBe(true);
      expect(stretch).toBeGreaterThan(1);
      const height = field.surfaceHeightAt(x, z);
      expect(height).toBeGreaterThan(crags.from - 3);
      // The horn stays a clean snow cone.
      expect(height).toBeLessThanOrEqual(snowLine + 6);
    }
  });

  it("strews scree, boulders, drifts and dwarf pines over the mountain below the snow line", () => {
    const { snowLine } = islandDef.peak;
    const dwarfs = placements.filter(({ model, stretch }) => model === "tree_pine" && stretch !== undefined);
    expect(dwarfs.length).toBeGreaterThanOrEqual(30);
    for (const { x, z, stretch } of dwarfs) {
      expect(stretch).toBeLessThan(1);
      expect(field.surfaceHeightAt(x, z)).toBeGreaterThanOrEqual(18);
      expect(field.surfaceHeightAt(x, z)).toBeLessThan(snowLine);
    }
    const drifts = placements.filter(({ stretch, model }) => model.startsWith("rock") && (stretch ?? 1) < 1);
    expect(drifts.length).toBeGreaterThanOrEqual(3);
    for (const drift of drifts) {
      // Above every rock's dusting line in the scatter shader, so the whole drift reads as snow.
      expect(drift.y).toBeGreaterThan(snowLine - driftBand - 1);
      // Each leans on the uphill side of a boulder of the same rank.
      const boulder = placements.find((other) => other !== drift && other.rank === drift.rank)!;
      expect(Math.hypot(boulder.x - drift.x, boulder.z - drift.z)).toBeLessThan(boulder.scale * 1.5);
      expect(field.surfaceHeightAt(drift.x, drift.z)).toBeGreaterThan(field.surfaceHeightAt(boulder.x, boulder.z));
    }
    const mountainRocks = placements.filter(({ model, x, z }) =>
      model.startsWith("rock") && field.surfaceHeightAt(x, z) >= 12 && field.surfaceHeightAt(x, z) < snowLine);
    expect(mountainRocks.length).toBeGreaterThanOrEqual(250);
  });

  it("crowds trees into the groves and leaves the meadows open, with flowers", () => {
    const grove = ({ x, z }: { x: number; z: number }) => groveAt(islandDef.seed, x, z);
    const broadleaves = placements.filter(({ model }) => model.startsWith("tree_broadleaf"));
    const inGroves = broadleaves.filter((tree) => grove(tree) >= groves.grove).length;
    const inMeadows = broadleaves.filter((tree) => grove(tree) <= groves.clearing).length;
    expect(broadleaves.length).toBeGreaterThanOrEqual(250);
    expect(inGroves).toBeGreaterThan(inMeadows * 8);
    // Groves hold bushes and ferns underneath.
    expect(placements.filter(({ model, ...at }) => model === "bush" && grove(at) >= groves.grove).length)
      .toBeGreaterThanOrEqual(60);
    const flowers = placements.filter(({ model }) => model === "meadow_flowers");
    expect(flowers.length).toBeGreaterThanOrEqual(60);
    for (const flower of flowers) expect(grove(flower)).toBeLessThanOrEqual(groves.clearing + 0.06);
  });

  it("keeps tree trunks apart, even across layers", () => {
    const trees = placements.filter(({ model }) => model === "palm" || model.startsWith("tree_"));
    const crowded: string[] = [];
    for (let index = 0; index < trees.length; index++) {
      const tree = trees[index];
      for (let next = index + 1; next < trees.length; next++) {
        const other = trees[next];
        const canopies = scatterModels[tree.model].footprint * tree.scale + scatterModels[other.model].footprint * other.scale;
        if (Math.hypot(tree.x - other.x, tree.z - other.z) < canopies * 0.5 - 1e-9) {
          crowded.push(`${tree.model} at ${tree.x}, ${tree.z} and ${other.model} at ${other.x}, ${other.z}`);
        }
      }
    }
    expect(crowded).toEqual([]);
  });

  it("leaves the grove infill out of the Low tier", () => {
    const low = placements.filter(({ rank }) => rank < 0.4);
    const inGroves = (list: typeof placements) =>
      list.filter(({ model, x, z }) => model.startsWith("tree_") && groveAt(islandDef.seed, x, z) >= groves.grove).length;
    expect(inGroves(low)).toBeLessThan(inGroves(placements) * 0.25);
  });

  it("lines the back of the beach with palms and flowering bushes", () => {
    const beachBack = placements.filter(({ x, z }) => z / Math.hypot(x, z) > 0.8 && field.surfaceHeightAt(x, z) < 7);
    expect(beachBack.filter(({ model }) => model === "palm").length).toBeGreaterThanOrEqual(18);
    expect(beachBack.filter(({ model }) => model.startsWith("bush_flowers")).length).toBeGreaterThanOrEqual(12);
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
