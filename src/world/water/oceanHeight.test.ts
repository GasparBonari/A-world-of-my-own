import { describe, expect, it } from "vitest";
import { bakeOceanHeight } from "./oceanHeight";

describe("bakeOceanHeight", () => {
  it("keeps signed heights in north-to-south row order and measures slope in metres", () => {
    const samples = new Float32Array([-9, -1, 7, -3, 5, 13, 3, 11, 19]);
    const data = bakeOceanHeight({ samples, size: 3, spacing: 2 });
    expect(data.filter((_, index) => index % 2 === 0)).toEqual(samples);
    expect([...data.filter((_, index) => index % 2 === 1)]).toEqual(Array(9).fill(5));
  });

  it("averages the slopes on either side of a shore sample", () => {
    const samples = new Float32Array([-1, 0, 3, -1, 0, 3, -1, 0, 3]);
    const data = bakeOceanHeight({ samples, size: 3, spacing: 2 });
    expect([...data.slice(6, 12)]).toEqual([-1, 0.5, 0, 1, 3, 1.5]);
  });
});
