import { describe, expect, it } from "vitest";
import { tileUvs } from "./atlasGeometry";

describe("tileUvs", () => {
  it("maps ground faces to metres with rows running toward +Z", () => {
    const uvs = tileUvs([[0, 2, 0], [0, 2, 1], [1, 2, 0]]);
    expect(uvs[2][0] - uvs[0][0]).toBeCloseTo(1);
    expect(uvs[1][1] - uvs[0][1]).toBeCloseTo(1);
  });

  it("keeps one metre per cell on steep faces, with rows running downhill", () => {
    const uvs = tileUvs([[0, 0, 0], [1, 0, 0], [0, 1, 0.2]]);
    const [[u0, v0], [u1], [, v2]] = uvs;
    expect(Math.abs(u1 - u0)).toBeCloseTo(1);
    expect(v2 - v0).toBeCloseTo(-Math.hypot(1, 0.2));
  });

  it("does not depend on winding", () => {
    const [[, a0], , [, a2]] = tileUvs([[0, 0, 0], [1, 0, 0], [0, 1, 0]]);
    const [[, b0], [, b2]] = tileUvs([[0, 0, 0], [0, 1, 0], [1, 0, 0]]);
    expect(a2 - a0).toBeCloseTo(b2 - b0);
  });
});
