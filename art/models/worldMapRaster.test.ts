import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCountryMap, rasterizeCountries } from "./worldMapRaster";

const shapes = parseCountryMap(readFileSync(join(process.cwd(), "public/content/travel/world.svg"), "utf8"));
const grid = { columns: 48, rows: 19, cellDegrees: 7.5, north: 82.5 };
const cellAt = (cells: readonly (string | null)[], longitude: number, latitude: number) =>
  cells[Math.floor((82.5 - latitude) / 7.5) * grid.columns + Math.floor((longitude + 180) / 7.5)];

describe("world map raster", () => {
  it("reads every country outline and the dots for tiny countries", () => {
    expect(shapes.rings.size).toBeGreaterThan(170);
    expect(shapes.dots.get("MT")).toEqual([194.4, 54.1]);
  });

  it("fills large countries and leaves the open ocean empty", () => {
    const cells = rasterizeCountries(shapes, new Set(), grid);
    expect(cells).toHaveLength(48 * 19);
    expect(cellAt(cells, -52, -10)).toBe("BR");
    expect(cellAt(cells, 100, 62)).toBe("RU");
    expect(cellAt(cells, 135, -25)).toBe("AU");
    expect(cellAt(cells, -150, 0)).toBeNull();
    expect(cells).not.toContain("MT");
  });

  it("gives a visited country too small for a cell the cell at its position", () => {
    const cells = rasterizeCountries(shapes, new Set(["MT", "SG"]), grid);
    expect(cellAt(cells, 14.5, 35.9)).toBe("MT");
    expect(cellAt(cells, 103.8, 1.3)).toBe("SG");
  });
});
