import { describe, expect, it } from "vitest";
import { bakeHeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import { sagHeight, skiLift, skiLiftLayout } from "./skiLift";

const field = bakeHeightField(islandDef);
const surface = (x: number, z: number) => field.surfaceHeightAt(x, z);
const layout = skiLiftLayout(surface);

describe("ski lift layout", () => {
  it("runs from the lift trail's end to a station below the summit", () => {
    const [base, top] = layout.stations;
    const trailEnd = islandDef.paths.find(({ id }) => id === "lift")!.points.at(-1)!;
    expect(Math.hypot(base.x - trailEnd[0], base.z - trailEnd[1])).toBeCloseTo(skiLift.baseSetback, 6);
    expect(top.y).toBeGreaterThan(base.y + 15);
    expect(top.y).toBeLessThan(islandDef.peak.height - 8);
    // Both stations stand on level flats and face each other along the line.
    for (const { x, z } of layout.stations) expect(field.slopeAt(x, z)).toBe(0);
    expect(Math.abs(top.yaw - base.yaw)).toBeCloseTo(Math.PI, 10);
  });

  it("stands each pylon on its lowest ground and carries the cable at its height", () => {
    expect(layout.pylons.length).toBe(skiLift.pylonsAt.length);
    for (const [index, { x, y, z, height }] of layout.pylons.entries()) {
      expect(y).toBeLessThan(surface(x, z));
      expect(height).toBeGreaterThanOrEqual(skiLift.minPylon);
      expect(height * 2).toBe(Math.round(height * 2));
      // Each line meets its supports every `segments` cable points.
      for (const cable of layout.cables) expect(cable[(index + 1) * skiLift.segments].y).toBeCloseTo(y + height, 10);
    }
  });

  it("sags every span by the same fraction of its length, lowest at mid-span", () => {
    for (const points of layout.cables) {
      const perSpan = skiLift.segments;
      expect(points.length).toBe((layout.pylons.length + 1) * perSpan + 1);
      // No support stands clearly above the top bullwheel (heights round up to half a metre), so the cable
      // never humps into the station.
      expect(Math.max(...points.map(({ y }) => y))).toBeLessThan(points.at(-1)!.y + 0.25);
      for (let span = 0; span <= layout.pylons.length; span++) {
        const from = points[span * perSpan];
        const to = points[(span + 1) * perSpan];
        const middle = points[span * perSpan + perSpan / 2];
        const length = Math.hypot(to.x - from.x, to.z - from.z);
        expect((from.y + to.y) / 2 - middle.y).toBeCloseTo(skiLift.sag * length, 6);
        // Symmetric about the middle.
        const quarter = points[span * perSpan + perSpan / 4 | 0];
        const t = (perSpan / 4 | 0) / perSpan;
        expect(quarter.y).toBeCloseTo(sagHeight(from, to, t), 10);
      }
    }
  });

  it("keeps chairs evenly spaced and clear of the ground", () => {
    expect(layout.chairs.length).toBeGreaterThanOrEqual(10);
    // Chairs glide down to their platforms near the stations, and ride well clear of the ground elsewhere.
    for (const { x, y, z } of layout.chairs) {
      const station = Math.min(...layout.stations.map((s) => Math.hypot(x - s.x, z - s.z)));
      expect(y - surface(x, z)).toBeGreaterThan(station < skiLift.stationApproach + skiLift.gauge / 2 ? 0.8 : 1.2);
    }
    // Beyond the station approaches, a chair anywhere on the cable clears the ground.
    for (const points of layout.cables) {
      for (const { x, y, z } of points) {
        const station = Math.min(...layout.stations.map((s) => Math.hypot(x - s.x, z - s.z)));
        if (station < skiLift.stationApproach + skiLift.gauge / 2) continue;
        expect(y - skiLift.chairDrop - surface(x, z)).toBeGreaterThan(skiLift.clearance - 0.3);
      }
    }
    for (const line of [1, -1]) {
      const chairs = layout.chairs.filter((chair) => chair.line === line);
      expect(chairs.length).toBeGreaterThanOrEqual(5);
      // Evenly spaced along the cable, which a straight gap only shortens where it spans a support.
      for (const [index, chair] of chairs.slice(1).entries()) {
        const from = chairs[index];
        expect(chair.along - from.along).toBeCloseTo(skiLift.chairSpacing, 10);
        expect(Math.hypot(chair.x - from.x, chair.y - from.y, chair.z - from.z))
          .toBeLessThanOrEqual(skiLift.chairSpacing + 1e-9);
      }
    }
  });

  it("clears scatter along the whole line", () => {
    const { corridor } = layout;
    for (const { x, z } of [...layout.stations, ...layout.pylons, ...layout.chairs]) {
      const dx = x - corridor.x;
      const dz = z - corridor.z;
      const across = dx * Math.cos(corridor.yaw) - dz * Math.sin(corridor.yaw);
      const along = dx * Math.sin(corridor.yaw) + dz * Math.cos(corridor.yaw);
      expect(Math.abs(across)).toBeLessThan(corridor.halfX);
      expect(Math.abs(along)).toBeLessThan(corridor.halfZ);
    }
  });
});
