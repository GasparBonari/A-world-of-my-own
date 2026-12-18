import { describe, expect, it } from "vitest";
import { bakeHeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import { createSurfBreak, surfWaves } from "./surfBreak";
import { fillSurf, oceanMesh, surfGrid, surfOverlap, surfPatchHeight, surfStride } from "./surfPatch";

const def = islandDef.surf;
const field = bakeHeightField(islandDef);
const seabed = field.surfaceHeightAt;
const grid = surfGrid(def, [3, 1.5], seabed);

describe("surf patch", () => {
  it("samples across the rendered triangles and holds the mesh heights at its corners", () => {
    const firstCell = { ...grid, cols: 2, rows: 2 };
    const lifts = new Float32Array(4 * surfStride);
    [0, 1, 2, 4].forEach((value, index) => { lifts[index * surfStride] = value; });
    const at = (col: number, row: number) => surfPatchHeight(firstCell, lifts, grid.x0 + col * grid.dx, grid.z0 + row * grid.dz);
    expect(at(0, 0)).toBeCloseTo(0);
    expect(at(1, 1)).toBeCloseTo(4);
    expect(at(0.25, 0.25)).toBeCloseTo(0.75);
    expect(at(0.75, 0.75)).toBeCloseTo(2.75);
    expect(at(-0.2, 0)).toBe(0);
  });
  it("writes the same sea the game samples", () => {
    const surf = createSurfBreak(def, seabed);
    const out = new Float32Array(grid.cols * grid.rows * surfStride);
    const set = surfWaves(def, 1000).find((wave) => wave.set) ?? surfWaves(def, 1000)[0];
    let compared = 0;
    for (const time of [set.start + 10, set.start + 16, set.start + 22]) {
      fillSurf(def, grid, time, seabed, out);
      for (let row = 0; row < grid.rows; row++) {
        for (let col = 0; col < grid.cols; col++) {
          const vertex = row * grid.cols + col;
          if (grid.edge[vertex] < 1) continue;
          const point = surf.sample(time, grid.x0 + col * grid.dx, grid.z0 + row * grid.dz);
          expect(out[vertex * surfStride]).toBeCloseTo(point.lift, 4);
          expect(out[vertex * surfStride + 1]).toBeCloseTo(point.foam, 4);
          if (point.lift > 0.5) compared++;
        }
      }
    }
    expect(compared).toBeGreaterThan(20);
  });

  it("stays flat on the ring that overlaps the coarse ocean", () => {
    const out = new Float32Array(grid.cols * grid.rows * surfStride);
    // Gathered, then asserted once: an expect per value made this test slow under load.
    const raised: string[] = [];
    for (let time = 0; time < 120; time += 3) {
      fillSurf(def, grid, time, seabed, out);
      for (let row = 0; row < grid.rows; row++) {
        for (let col = 0; col < grid.cols; col++) {
          const x = grid.x0 + col * grid.dx;
          const z = grid.z0 + row * grid.dz;
          const inset = Math.min(x - def.area.x[0], def.area.x[1] - x, z - def.area.z[0], def.area.z[1] - z);
          if (inset > surfOverlap + 1e-6) continue;
          for (let value = 0; value < surfStride; value++) {
            const sample = out[(row * grid.cols + col) * surfStride + value];
            if (sample !== 0) raised.push(`t ${time}, row ${row}, col ${col}, value ${value}: ${sample}`);
          }
        }
      }
    }
    expect(raised).toEqual([]);
  });
});

describe("ocean mesh", () => {
  for (const segments of [1, 96]) {
    it(`covers the plane once outside the patch, facing up, with ${segments} coarse segments`, () => {
      const span = 1000;
      const { positions, indices, patchVertices } = oceanMesh(span, segments, grid);
      expect(patchVertices).toBe(grid.cols * grid.rows);
      const point = (index: number) => [positions[index * 3], positions[index * 3 + 2]] as const;
      let area = 0;
      for (let index = 0; index < indices.length; index += 3) {
        const [ax, az] = point(indices[index]);
        const [bx, bz] = point(indices[index + 1]);
        const [cx, cz] = point(indices[index + 2]);
        // Seen from above (+Y), counter-clockwise winding gives a positive cross product (b − a) × (c − a) along −Y.
        const cross = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        expect(cross).toBeGreaterThan(0);
        area += cross / 2;
      }
      const patch = (def.area.x[1] - def.area.x[0]) * (def.area.z[1] - def.area.z[0]);
      const hole = (def.area.x[1] - def.area.x[0] - 2 * surfOverlap) * (def.area.z[1] - def.area.z[0] - 2 * surfOverlap);
      expect(area).toBeCloseTo(span * span + patch - hole, 0);
    });
  }
});
