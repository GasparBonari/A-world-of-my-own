import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCountryMap, rasterizeMap } from "./worldMapRaster";

const shapes = parseCountryMap(readFileSync(join(process.cwd(), "art/maps/world.svg"), "utf8"));
const grid = { columns: 48, rows: 19, cellDegrees: 7.5, north: 82.5 };
const cellAt = (cells: readonly (string | null)[], longitude: number, latitude: number) =>
  cells[Math.floor((82.5 - latitude) / 7.5) * grid.columns + Math.floor((longitude + 180) / 7.5)];

describe("world map raster", () => {
  it("reads every country outline", () => {
    expect(shapes.size).toBeGreaterThan(170);
    expect(shapes.get("CA")?.length).toBeGreaterThan(10);
  });

  it("colours large countries and leaves the open ocean empty", () => {
    const cells = rasterizeMap(shapes, grid, (code) => code);
    expect(cells).toHaveLength(48 * 19);
    expect(cellAt(cells, -52, -10)).toBe("BR");
    expect(cellAt(cells, 100, 62)).toBe("RU");
    expect(cellAt(cells, -105, 58)).toBe("CA");
    expect(cellAt(cells, 135, -25)).toBe("AU");
    expect(cellAt(cells, -150, 0)).toBeNull();
    expect(cells).not.toContain("JP");
  });

  it("adds up neighbours of one colour", () => {
    const asia = new Set(["CN", "MN", "KZ", "IN"]);
    const cells = rasterizeMap(shapes, grid, (code) => asia.has(code) ? "asia" : "land");
    expect(cellAt(cells, 100, 35)).toBe("asia");
    expect(cellAt(cells, 100, 62)).toBe("land");
  });

  it("lets a kept island too thin for a cell colour the sea cell at its position", () => {
    const cells = rasterizeMap(shapes, grid, (code) => code, new Set(["JP", "BR"]));
    expect(cellAt(cells, 138, 37)).toBe("JP");
    expect(cells.filter((code) => code === "JP")).toHaveLength(1);
  });
});
