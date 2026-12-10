import { describe, expect, it } from "vitest";
import { labelWidth } from "../../src/world/locations/signposts";
import { islandDef } from "../../src/world/terrain/islandDef";
import { letterRects } from "./signpost";

describe("signpost lettering", () => {
  const labels = islandDef.signposts.flatMap(({ boards }) => boards.map(({ label }) => label));

  it("draws every board's name within the width its board is sized for", () => {
    for (const label of labels) {
      const rects = letterRects(label);
      expect(Math.max(...rects.map(({ x, width }) => x + width))).toBeLessThanOrEqual(labelWidth(label));
      expect(Math.max(...rects.map(({ y, height }) => y + height))).toBe(5);
    }
  });

  it("merges each glyph's repeated runs into rectangles", () => {
    // H: the posts above the crossbar, the crossbar, and the posts below it.
    expect(letterRects("H")).toEqual([
      { x: 0, y: 0, width: 1, height: 2 }, { x: 2, y: 0, width: 1, height: 2 }, { x: 0, y: 2, width: 3, height: 1 },
      { x: 0, y: 3, width: 1, height: 2 }, { x: 2, y: 3, width: 1, height: 2 },
    ]);
    expect(letterRects("I")).toEqual([{ x: 0, y: 0, width: 1, height: 5 }]);
  });

  it("refuses a letter it has no glyph for", () => {
    expect(() => letterRects("Quay")).toThrow(/Q/);
  });
});
