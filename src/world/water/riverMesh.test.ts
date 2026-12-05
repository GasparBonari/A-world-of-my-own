import { describe, expect, it } from "vitest";
import { bakeHeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import { createRivers, waterfallSlope } from "../terrain/river";
import { buildRiverMesh } from "./riverMesh";

const field = bakeHeightField(islandDef);
const rivers = createRivers(islandDef.rivers);
const mesh = buildRiverMesh(field, rivers);

function terrainAt(vertex: number) {
  return field.heightAt(mesh.positions[vertex * 3], mesh.positions[vertex * 3 + 2]);
}

describe("river mesh", () => {
  it("covers the whole course above sea level", () => {
    expect(mesh.indices.length).toBeGreaterThan(0);
    for (const { at: [x, z], surface } of islandDef.rivers[0].points) {
      if (surface <= 0.5) continue;
      const near = Array.from({ length: mesh.positions.length / 3 }, (_, vertex) => vertex)
        .some((vertex) => Math.hypot(mesh.positions[vertex * 3] - x, mesh.positions[vertex * 3 + 2] - z) < field.spacing);
      expect(near).toBe(true);
    }
  });

  it("keeps a wet corner in every triangle and buries every outer edge in the banks", () => {
    const edges = new Map<string, number>();
    for (let index = 0; index < mesh.indices.length; index += 3) {
      const corners = [mesh.indices[index], mesh.indices[index + 1], mesh.indices[index + 2]];
      expect(corners.some((vertex) => terrainAt(vertex) < mesh.positions[vertex * 3 + 1])).toBe(true);
      for (const [a, b] of [[corners[0], corners[1]], [corners[1], corners[2]], [corners[2], corners[0]]]) {
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    }
    for (const [key, count] of edges) {
      if (count > 1) continue;
      for (const vertex of key.split(":").map(Number)) {
        const surface = mesh.positions[vertex * 3 + 1];
        if (surface > 0) expect(terrainAt(vertex)).toBeGreaterThanOrEqual(surface - 1e-4);
      }
    }
  });

  it("flows downstream, faster on steeper reaches, and churns below the waterfall and at the mouth", () => {
    const [fall] = rivers.falls;
    let churned = 0;
    for (let vertex = 0; vertex < mesh.positions.length / 3; vertex++) {
      const x = mesh.positions[vertex * 3];
      const z = mesh.positions[vertex * 3 + 2];
      const sample = rivers.sample(x, z)!;
      const [vx, vz, churn] = mesh.flow.subarray(vertex * 3, vertex * 3 + 3);
      expect(vx * sample.flow[0] + vz * sample.flow[1]).toBeGreaterThan(0);
      if (sample.fall > waterfallSlope) expect(Math.hypot(vx, vz)).toBeGreaterThan(1.5);
      if (churn > 0.65) {
        churned++;
        expect(Math.abs(sample.along - fall.along)).toBeLessThan(5);
      }
      // Surf where the river meets the sea.
      if (sample.surface < 0.4 && sample.along > fall.along + 20) expect(churn).toBeGreaterThan(0.3);
    }
    expect(churned).toBeGreaterThan(0);
  });
});
