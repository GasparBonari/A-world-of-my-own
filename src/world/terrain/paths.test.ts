import { describe, expect, it } from "vitest";
import { bakeHeightField } from "./heightField";
import { islandDef } from "./islandDef";
import { buildPathPositions, pathLift, pathRag, pathRagAt } from "./paths";

const field = bakeHeightField(islandDef);
const { positions: paths, insets } = buildPathPositions(field, islandDef.paths, islandDef.seed);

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

  it("honours per-path width and rounds the end, with an edge that wanders within the rag", () => {
    const { positions: ribbon } = buildPathPositions(field, [{ id: "test", width: 3, points: [[0, 0], [10, 0]] }], 7);
    // The 0.5 m clip grid interpolates the noise, so allow a few centimetres beyond its amplitude.
    const inside = 1.5 - pathRag.amplitude - 0.06;
    const outside = 1.5 + pathRag.amplitude + 0.06;
    let wanders = 0;
    for (let x = 0.3; x < 10; x += 0.37) {
      expect(facesAt(x, inside, ribbon)).toBe(1);
      expect(facesAt(x, -inside, ribbon)).toBe(1);
      expect(facesAt(x, outside, ribbon)).toBe(0);
      if (facesAt(x, 1.5 + pathRag.amplitude / 2, ribbon) !== facesAt(x + 0.5, 1.5 + pathRag.amplitude / 2, ribbon)) wanders++;
    }
    expect(wanders).toBeGreaterThan(2);
    expect(facesAt(10 + Math.SQRT1_2 * inside, Math.SQRT1_2 * inside, ribbon)).toBe(1);
    expect(facesAt(10 + Math.SQRT1_2 * outside, Math.SQRT1_2 * outside, ribbon)).toBe(0);
    expect(Math.abs(pathRagAt(7, 3.3, 1.2))).toBeLessThanOrEqual(pathRag.amplitude);
  });

  it("gives each vertex its inset from the ragged edge", () => {
    expect(insets.length * 3).toBe(paths.length);
    let deepest = 0;
    let shallowest = 0;
    for (const inset of insets) {
      shallowest = Math.min(shallowest, inset);
      deepest = Math.max(deepest, inset);
    }
    expect(shallowest).toBeGreaterThanOrEqual(-1e-6);
    const widest = Math.max(...islandDef.paths.map(({ width }) => width));
    expect(deepest).toBeGreaterThan(widest / 2 - pathRag.amplitude - 0.5);
    expect(deepest).toBeLessThanOrEqual(widest / 2 + pathRag.amplitude);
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
