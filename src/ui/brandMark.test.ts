import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const svg = readFileSync(new URL("../../public/brand/island.svg", import.meta.url), "utf8");
const palette = JSON.parse(readFileSync(new URL("../../art/palette/palette.json", import.meta.url), "utf8")) as unknown;

function paletteColours(value: unknown): string[] {
  if (typeof value === "string") return /^#[0-9a-f]{6}$/i.test(value) ? [value.toLowerCase()] : [];
  if (Array.isArray(value)) return value.flatMap(paletteColours);
  if (value && typeof value === "object") return Object.values(value).flatMap(paletteColours);
  return [];
}

describe("island mark", () => {
  it("is a 16 × 16 pixel grid of whole-pixel rects", () => {
    expect(svg).toContain('viewBox="0 0 16 16"');
    expect(svg).toContain('shape-rendering="crispEdges"');
    for (const [, x, y, width, height] of svg.matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"/g)) {
      expect(Number(x) + Number(width)).toBeLessThanOrEqual(16);
      expect(Number(y) + Number(height)).toBeLessThanOrEqual(16);
    }
  });

  it("uses only palette colours", () => {
    const colours = new Set(paletteColours(palette));
    const fills = [...svg.matchAll(/fill="(#[0-9a-f]{6})"/gi)].map(([, fill]) => fill.toLowerCase());
    expect(fills.length).toBeGreaterThan(0);
    expect(fills.filter((fill) => !colours.has(fill))).toEqual([]);
  });
});
