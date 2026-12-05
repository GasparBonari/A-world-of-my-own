import { describe, expect, it } from "vitest";
import { canStepTo } from "../player/controller";
import { bakeHeightField } from "./heightField";
import { islandDef, type IslandRiver, type RiverPoint } from "./islandDef";
import { carveRiver, createRivers, riverStations, waterfallSlope } from "./river";

const straight: IslandRiver = {
  id: "test",
  bank: 2,
  freeboard: 0.5,
  crest: 2,
  blend: 6,
  points: [
    { at: [0, 0], surface: 10, width: 4, depth: 1 },
    { at: [0, 20], surface: 8, width: 6, depth: 1 },
    { at: [0, 22], surface: 2, width: 6, depth: 1 },
  ],
};
const rivers = createRivers([straight]);
const field = bakeHeightField(islandDef);
const island = createRivers(islandDef.rivers);

describe("river course", () => {
  it("interpolates the surface, width and flow along the centreline", () => {
    const sample = rivers.sample(1, 10)!;
    expect(sample.distance).toBeCloseTo(1);
    expect(sample.surface).toBeCloseTo(9);
    expect(sample.width).toBeCloseTo(5);
    expect(sample.flow).toEqual([0, 1]);
    expect(sample.along).toBeCloseTo(10);
    expect(createRivers([]).sample(0, 0)).toBeUndefined();
  });

  it("marks steep drops as waterfalls ending at the plunge pool", () => {
    expect(rivers.sample(0, 21)!.fall).toBeGreaterThan(waterfallSlope);
    expect(rivers.falls).toEqual([{ river: straight, along: 22, x: 0, z: 22, surface: 2, drop: 6, flow: [0, 1] }]);
    expect(island.falls).toHaveLength(1);
  });

  it("spaces stations evenly along the centreline", () => {
    const stations = riverStations(straight, 5);
    expect(stations.map(({ along }) => along)).toEqual([0, 5, 10, 15, 20]);
    expect(stations[2]).toMatchObject({ x: 0, z: 10, surface: 9, width: 5 });
    expect(stations[4].fall).toBeGreaterThan(waterfallSlope);
  });

  it("reports water only between the bank tops", () => {
    // Bed edge 2.5 m and bank top 4.5 m from the centreline at this point.
    expect(rivers.surfaceAt(4.4, 10)).toBeCloseTo(9);
    expect(rivers.surfaceAt(4.6, 10)).toBeUndefined();
  });
});

describe("river carving", () => {
  it("cuts a level bed, raises banks to the freeboard and returns to the terrain", () => {
    const at = (x: number, natural: number) => carveRiver(natural, rivers.sample(x, 10)!);
    expect(at(0, 20)).toBeCloseTo(8);
    expect(at(2.4, 20)).toBeCloseTo(8);
    expect(at(4.5, 20)).toBeCloseTo(9.5);
    expect(at(4.5, 0)).toBeCloseTo(9.5);
    expect(at(6.4, 0)).toBeCloseTo(9.5);
    expect(at(13, 20)).toBe(20);
    expect(at(8, 20)).toBeLessThan(20);
  });

  it("only cuts below sea level so the mouth leaves no bar", () => {
    const mouth = { ...rivers.sample(0, 10)!, surface: -0.3 };
    expect(carveRiver(-2, mouth)).toBe(-2);
    expect(carveRiver(1, mouth)).toBeCloseTo(-1.3);
  });

  it("holds the island river below its banks from source to sea", () => {
    const steep = (a: RiverPoint | undefined, b: RiverPoint | undefined) => a && b &&
      (a.surface - b.surface) / Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]) > waterfallSlope;
    const course = islandDef.rivers[0].points;
    for (const [index, point] of course.entries()) {
      const { at: [x, z], surface, depth } = point;
      // The grid smears the waterfall's lip and foot.
      if (surface <= 0 || steep(course[index - 1], point) || steep(point, course[index + 1])) continue;
      // The 2 m grid samples a sloping bed, so allow a quarter metre.
      expect(Math.abs(field.heightAt(x, z) - (surface - depth))).toBeLessThan(0.25);
    }
    // Every grid vertex on a bank crest stands above its own river surface.
    const { min, size, spacing, samples } = field;
    let crests = 0;
    for (let index = 0; index < samples.length; index++) {
      const sample = island.sample(min + index % size * spacing, min + Math.floor(index / size) * spacing)!;
      const bankTop = sample.width / 2 + sample.river.bank;
      // Below 2 m the banks only partly fill, and the sea takes over at the mouth.
      if (sample.surface < 2 || sample.distance < bankTop || sample.distance > bankTop + sample.river.crest) continue;
      crests++;
      expect(samples[index]).toBeGreaterThan(sample.surface);
    }
    expect(crests).toBeGreaterThan(100);
  });

  it("blocks the deep channel and lets the trail ford it", () => {
    const ground = (x: number, z: number) => ({
      height: field.surfaceHeightAt(x, z), slope: field.slopeAt(x, z), water: island.surfaceAt(x, z),
    });
    const ford = islandDef.rivers[0].points.find(({ depth }) => depth < 0.4)!;
    expect(canStepTo(ground(ford.at[0], ford.at[1]), ford.surface - 0.35)).toBe(true);
    const deep = islandDef.rivers[0].points[5];
    expect(canStepTo(ground(...deep.at), deep.surface - deep.depth)).toBe(false);
  });
});
