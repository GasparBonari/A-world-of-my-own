import { describe, expect, it } from "vitest";
import { bakeHeightField, ridgeReach, smoothTerrainUp, terrainRidges } from "./heightField";
import { islandDef } from "./islandDef";

const field = bakeHeightField(islandDef);

function countConnectedSamples(start: number, dry: boolean) {
  const { size, samples } = field;
  const visited = new Uint8Array(samples.length);
  const pending = [start];
  visited[start] = 1;
  let count = 0;

  while (pending.length > 0) {
    const index = pending.pop()!;
    const col = index % size;
    const neighbors = [
      col > 0 ? index - 1 : -1,
      col < size - 1 ? index + 1 : -1,
      index - size,
      index + size,
    ];
    count++;

    for (const neighbor of neighbors) {
      if (neighbor < 0 || neighbor >= samples.length || visited[neighbor] || (samples[neighbor] > 0) !== dry) continue;
      visited[neighbor] = 1;
      pending.push(neighbor);
    }
  }

  return count;
}

describe("island height field", () => {
  it("reproduces the same grid from a seed and changes with a different seed", () => {
    expect(bakeHeightField(islandDef).samples).toEqual(field.samples);
    expect(bakeHeightField({ ...islandDef, seed: islandDef.seed + 1 }).samples).not.toEqual(field.samples);
    expect(Math.max(...field.samples)).toBe(islandDef.peak.height);
    expect(field.heightAt(...islandDef.peak.center)).toBe(islandDef.peak.height);
  });

  it.each(islandDef.flattenZones)("keeps the $id core level between grid vertices", ({ center, radii, height, blend }) => {
    const [x, z] = center;
    const [rx, rz] = radii;
    for (const angle of [0, Math.PI / 3, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
      const sampleX = x + 0.99 * rx * Math.cos(angle);
      const sampleZ = z + 0.99 * rz * Math.sin(angle);
      expect(field.heightAt(sampleX, sampleZ)).toBe(height);
      expect(field.slopeAt(sampleX, sampleZ)).toBe(0);
    }
    expect(field.heightAt(x + rx + blend + field.spacing * 2, z)).not.toBe(height);
  });

  it("raises a spire above the dome and breaks the upper peak into cliff bands", () => {
    const { peak } = islandDef;
    const crags = { ...peak.crags, from: 1e3, to: 1e3 };
    const smooth = bakeHeightField({ ...islandDef, peak: { ...peak, crags } });
    const domeOnly = bakeHeightField({
      ...islandDef, peak: { ...peak, crags, height: peak.height - peak.spire.rise, spire: { ...peak.spire, rise: 0 } },
    });
    const [x, z] = peak.center;
    expect(smooth.heightAt(x, z) - domeOnly.heightAt(x, z)).toBe(peak.spire.rise);
    // The spire only steepens the top: beyond its radius the two surfaces meet.
    const edge = x + peak.radii[0] * peak.spire.radius + smooth.spacing;
    expect(smooth.heightAt(edge, z)).toBeCloseTo(domeOnly.heightAt(edge, z), 6);

    function profile(heightField: typeof field) {
      let cliffs = 0;
      let ledges = 0;
      const { min, size, spacing, samples } = heightField;
      for (let index = 0; index < samples.length; index++) {
        const height = samples[index];
        if (height < peak.crags.from || height > peak.crags.to) continue;
        const x = min + (index % size) * spacing + spacing / 2;
        const z = min + Math.floor(index / size) * spacing + spacing / 2;
        const slope = heightField.slopeAt(x, z);
        if (slope > Math.PI / 3) cliffs++;
        else if (slope < Math.PI / 12) ledges++;
      }
      return { cliffs, ledges };
    }
    const terraced = profile(field);
    const plain = profile(smooth);
    expect(terraced.cliffs).toBeGreaterThan(plain.cliffs * 2 + 50);
    expect(terraced.ledges).toBeGreaterThan(plain.ledges * 1.5);
  });

  it("adds a lower second summit beside the horn, with a saddle between them, on a concave cone", () => {
    const { peak } = islandDef;
    const crags = { ...peak.crags, from: 1e3, to: 1e3 };
    const smooth = bakeHeightField({ ...islandDef, peak: { ...peak, crags } });
    const single = bakeHeightField({ ...islandDef, peak: { ...peak, crags, shoulder: { ...peak.shoulder, rise: 0 } } });
    const [x, z] = peak.center;
    const shoulderX = x + peak.shoulder.offset[0];
    const shoulderZ = z + peak.shoulder.offset[1];
    const shoulder = smooth.heightAt(shoulderX, shoulderZ);
    const ridge = Array.from({ length: 9 }, (_, step) => 0.1 + step * 0.1);
    const saddle = Math.min(...ridge.map((t) => smooth.heightAt(x + (shoulderX - x) * t, z + (shoulderZ - z) * t)));
    expect(smooth.heightAt(x, z)).toBe(peak.height);
    expect(shoulder).toBeLessThan(peak.height - 5);
    expect(shoulder - single.heightAt(shoulderX, shoulderZ)).toBeGreaterThan(peak.shoulder.rise / 2);
    expect(saddle).toBeLessThan(shoulder - 2);
    // The other flanks are untouched.
    expect(smooth.heightAt(x - 30, z + 20)).toBe(single.heightAt(x - 30, z + 20));
    // Concave: the slope eases from the summit down to the foothills.
    const drop = (from: number, to: number) => single.heightAt(x - from, z) - single.heightAt(x - to, z);
    expect(drop(10, 20)).toBeGreaterThan(drop(40, 50) * 1.5);
  });

  it("samples bilinearly and derives a unit normal and slope from that surface", () => {
    const x = -66;
    const z = -62;
    const step = field.spacing;
    const nw = field.heightAt(x, z);
    const ne = field.heightAt(x + step, z);
    const sw = field.heightAt(x, z + step);
    const se = field.heightAt(x + step, z + step);
    const sampleX = x + step / 4;
    const sampleZ = z + step * 3 / 4;
    const dx = (0.25 * (ne - nw) + 0.75 * (se - sw)) / step;
    const dz = (0.75 * (sw - nw) + 0.25 * (se - ne)) / step;

    expect(field.heightAt(sampleX, sampleZ)).toBeCloseTo((3 * nw + ne + 9 * sw + 3 * se) / 16, 10);
    expect(field.slopeAt(sampleX, sampleZ)).toBeCloseTo(Math.atan(Math.hypot(dx, dz)), 10);
    const normal = field.normalAt(sampleX, sampleZ);
    expect(Math.hypot(normal.x, normal.y, normal.z)).toBeCloseTo(1, 10);
    expect(normal.y).toBeGreaterThan(0);
    expect(normal.x / normal.y).toBeCloseTo(-dx, 10);
    expect(normal.z / normal.y).toBeCloseTo(-dz, 10);
    expect(field.heightAt(field.min - 5, z)).toBe(field.heightAt(field.min, z));
    expect(field.heightAt(-field.min + 5, z)).toBe(field.heightAt(-field.min, z));
  });

  it("has one connected island enclosed by one body of water", () => {
    const { size, samples } = field;
    for (let index = 0; index < size; index++) {
      expect(samples[index]).toBeLessThan(0);
      expect(samples[(size - 1) * size + index]).toBeLessThan(0);
      expect(samples[index * size]).toBeLessThan(0);
      expect(samples[index * size + size - 1]).toBeLessThan(0);
    }
    const drySamples = samples.filter((height) => height > 0).length;
    expect(drySamples).toBeGreaterThan(0);
    expect(countConnectedSamples(samples.findIndex((height) => height > 0), true)).toBe(drySamples);
    expect(countConnectedSamples(0, false)).toBe(samples.length - drySamples);
  });

  it("rises off the beach as a steep sea cliff, topped within the cliff's width", () => {
    const { cliff } = islandDef.coast;
    for (let degrees = 0; degrees < 360; degrees += 15) {
      const heading = degrees * Math.PI / 180;
      const [east, south] = [Math.cos(heading), Math.sin(heading)];
      if (south > islandDef.beach.southness[0]) continue;
      let shore = field.min * -1;
      while (field.heightAt(east * shore, south * shore) < 0) shore -= 0.25;
      const top = field.heightAt(east * (shore - cliff.width - 1), south * (shore - cliff.width - 1));
      expect(top, `${degrees}°`).toBeGreaterThan(cliff.height - cliff.variation - 1);
    }
  });

  it("samples both faces of the rendered mesh and agrees along their shared diagonal", () => {
    const x = -66;
    const z = -62;
    const step = field.spacing;
    const nw = field.heightAt(x, z);
    const ne = field.heightAt(x + step, z);
    const sw = field.heightAt(x, z + step);
    const se = field.heightAt(x + step, z + step);

    expect(field.surfaceHeightAt(x + step / 4, z + step / 4)).toBeCloseTo((2 * nw + ne + sw) / 4, 10);
    expect(field.surfaceHeightAt(x + step / 2, z + step / 2)).toBeCloseTo((ne + sw) / 2, 10);
    expect(field.surfaceHeightAt(x + step * 3 / 4, z + step * 3 / 4)).toBeCloseTo((2 * se + ne + sw) / 4, 10);
  });

  it("keeps the arrival on the south beach and all trail centrelines above sea level", () => {
    const beachHeight = field.heightAt(...islandDef.beach.arrival);
    expect(beachHeight).toBeGreaterThan(0);
    expect(beachHeight).toBeLessThan(2.5);

    for (const { points } of islandDef.paths) {
      for (let index = 1; index < points.length; index++) {
        const [x, z] = points[index - 1];
        const dx = points[index][0] - x;
        const dz = points[index][1] - z;
        const steps = Math.ceil(Math.hypot(dx, dz));
        for (let step = 0; step <= steps; step++) {
          const sampleX = x + dx * step / steps;
          const sampleZ = z + dz * step / steps;
          expect(field.heightAt(sampleX, sampleZ)).toBeGreaterThan(0);
          expect(field.slopeAt(sampleX, sampleZ)).toBeLessThan(Math.PI / 4);
        }
      }
    }
  });
});

describe("smooth terrain up", () => {
  const up = smoothTerrainUp(field);

  it("is exact on a plane, edges included", () => {
    const size = 5;
    const samples = new Float32Array(size * size);
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) samples[row * size + col] = 0.5 * col * 2 + 0.25 * row * 2;
    }
    const plane = smoothTerrainUp({ ...field, min: 0, size, spacing: 2, samples });
    const expected = 1 / Math.hypot(0.5, 1, 0.25);
    for (const value of plane.vertices) expect(value).toBeCloseTo(expected, 6);
    expect(plane.at(3.3, 5.1)).toBeCloseTo(expected, 6);
  });

  it("is level on the cabin plateau and steep around the horn", () => {
    const cabin = islandDef.flattenZones.find(({ id }) => id === "cabin")!;
    const [cabinX, cabinZ] = cabin.center;
    expect(up.at(cabinX, cabinZ)).toBeCloseTo(1, 6);
    const [peakX, peakZ] = islandDef.peak.center;
    const ring = Array.from({ length: 32 }, (_, index) => {
      const heading = index / 32 * Math.PI * 2;
      return up.at(peakX + 10 * Math.cos(heading), peakZ + 10 * Math.sin(heading));
    });
    expect(ring.reduce((sum, value) => sum + value, 0) / ring.length).toBeLessThan(0.8);
  });

  it("interpolates on the rendered triangles, matching the vertices", () => {
    const x = -66;
    const z = -62;
    const step = field.spacing;
    const vertex = (vx: number, vz: number) =>
      up.vertices[Math.round((vz - field.min) / step) * field.size + Math.round((vx - field.min) / step)];
    const nw = vertex(x, z);
    const ne = vertex(x + step, z);
    const sw = vertex(x, z + step);
    const se = vertex(x + step, z + step);

    expect(up.at(x, z)).toBeCloseTo(nw, 6);
    expect(up.at(x + step / 4, z + step / 4)).toBeCloseTo((2 * nw + ne + sw) / 4, 6);
    expect(up.at(x + step / 2, z + step / 2)).toBeCloseTo((ne + sw) / 2, 6);
    expect(up.at(x + step * 3 / 4, z + step * 3 / 4)).toBeCloseTo((2 * se + ne + sw) / 4, 6);
  });
});

describe("terrain ridges", () => {
  const ridges = terrainRidges(field);

  it("is zero on a plane and on the flats, with the sign of the curvature on a crest and in a trough", () => {
    const size = 9;
    const spacing = 2;
    const surface = (shape: (x: number) => number) => {
      const samples = new Float32Array(size * size);
      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) samples[row * size + col] = shape(col * spacing) + 0.3 * row * spacing;
      }
      return terrainRidges({ ...field, min: 0, size, spacing, samples });
    };
    const centre = (size - 1) / 2 * spacing;
    expect(surface((x) => 0.5 * x).at(centre, centre)).toBeCloseTo(0, 6);
    // A roof-shaped crest stands above its surroundings by the drop over the reach; a trough sits as far below.
    const drop = 0.5 * ridgeReach * 6 / 8;
    expect(surface((x) => -0.5 * Math.abs(x - centre)).at(centre, centre)).toBeCloseTo(drop, 6);
    expect(surface((x) => 0.5 * Math.abs(x - centre)).at(centre, centre)).toBeCloseTo(-drop, 6);
    for (const { id, center } of islandDef.flattenZones) {
      expect(Math.abs(ridges.at(center[0], center[1])), id).toBeLessThan(0.01);
    }
  });

  it("raises the horn and sinks the river bed", () => {
    expect(ridges.at(...islandDef.peak.center)).toBeGreaterThan(5);
    for (const [x, z] of [[-22.5, -2], [-25, 8], [-20.5, 18]] as const) {
      expect(ridges.at(x, z)).toBeLessThan(-0.5);
    }
  });
});
