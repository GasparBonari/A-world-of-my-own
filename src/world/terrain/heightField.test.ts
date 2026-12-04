import { describe, expect, it } from "vitest";
import { bakeHeightField } from "./heightField";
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
