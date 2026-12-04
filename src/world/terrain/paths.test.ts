import { describe, expect, it } from "vitest";
import { bakeHeightField } from "./heightField";
import { islandDef } from "./islandDef";
import { buildPathPositions, pathLift } from "./paths";

const field = bakeHeightField(islandDef);
const paths = buildPathPositions(field, islandDef.paths);

function facesAt(x: number, z: number, positions: Float32Array) {
  let count = 0;
  for (let i = 0; i < positions.length; i += 9) {
    const [ax, , az, bx, , bz, cx, , cz] = positions.subarray(i, i + 9);
    if ((x - ax) * (bz - az) - (z - az) * (bx - ax) > 0 &&
        (x - bx) * (cz - bz) - (z - bz) * (cx - bx) > 0 &&
        (x - cx) * (az - cz) - (z - cz) * (ax - cx) > 0) count++;
  }
  return count;
}

describe("island trails", () => {
  it("covers the shared junction once, with open ground between the branches", () => {
    expect(facesAt(21.86, 62.17, paths)).toBe(1);
    expect(facesAt(20.37, 61.89, paths)).toBe(1);
    expect(facesAt(25.21, 65.73, paths)).toBe(0);
  });

  it("honours per-path width and rounds the end", () => {
    const ribbon = buildPathPositions(field, [{ id: "test", width: 3, points: [[0, 0], [10, 0]] }]);
    expect(facesAt(5.1, 1.39, ribbon)).toBe(1);
    expect(facesAt(5.1, 1.59, ribbon)).toBe(0);
    expect(facesAt(10.91, 0.81, ribbon)).toBe(1);
    expect(facesAt(11.42, 0.84, ribbon)).toBe(0);
  });

  it("drapes every triangle on its terrain face, including over slopes", () => {
    let largestError = 0;
    for (let i = 0; i < paths.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = paths.subarray(i, i + 9);
      const ground = field.surfaceHeightAt((ax + bx + cx) / 3, (az + bz + cz) / 3);
      largestError = Math.max(largestError, Math.abs((ay + by + cy) / 3 - ground - pathLift));
    }
    expect(paths.length).toBeGreaterThan(0);
    expect(largestError).toBeLessThan(0.00001);
  });
});
