import { describe, expect, it } from "vitest";
import { smoothNormals } from "./smoothNormals";

describe("smoothNormals", () => {
  // Two faces meeting at a shared vertex (origin), 90° apart.
  const positions = [0, 0, 0, 0, 0, 0, 1, 0, 0];
  const flat = () => [0, 1, 0, 1, 0, 0, 0, 0, 1];

  it("averages coincident normals within the crease angle", () => {
    const normals = flat();
    smoothNormals(positions, normals, () => true, 100);
    expect(normals[0]).toBeCloseTo(Math.SQRT1_2);
    expect(normals[1]).toBeCloseTo(Math.SQRT1_2);
    expect(normals[3]).toBeCloseTo(Math.SQRT1_2);
    expect(normals.slice(6)).toEqual([0, 0, 1]);
  });

  it("keeps faces beyond the crease angle and unselected vertices flat", () => {
    const sharp = flat();
    smoothNormals(positions, sharp, () => true, 80);
    expect(sharp).toEqual(flat());

    const skipped = flat();
    smoothNormals(positions, skipped, (vertex) => vertex !== 1, 100);
    expect(skipped).toEqual(flat());
  });

  it("leaves opposing faces of thin geometry untouched", () => {
    const normals = [0, 1, 0, 0, -1, 0];
    smoothNormals([0, 0, 0, 0, 0, 0], normals, () => true);
    expect(normals).toEqual([0, 1, 0, 0, -1, 0]);
  });
});
