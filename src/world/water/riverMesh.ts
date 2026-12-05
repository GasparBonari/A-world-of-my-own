import type { HeightField } from "../terrain/heightField";
import type { Rivers } from "../terrain/river";

export type RiverMesh = {
  /** Grid vertices raised to the river surface. */
  positions: Float32Array;
  /** Per vertex: downstream velocity on XZ in m/s, then white-water churn from 0 to 1 (plunge pools and the mouth). */
  flow: Float32Array;
  indices: Uint32Array;
};

const plungeLength = 9;
const mouthReach = 1;
const mouthChurn = 0.6;

function speedFor(fall: number) {
  return 0.7 + 4 * Math.min(fall, 0.25);
}

/**
 * Builds the water on the terrain grid with the terrain's own diagonal, so
 * water and ground interpolate on matching triangles. A triangle is kept
 * when any corner inside the banks is under water. Its outer edges then lie
 * on the bank crests at or above the surface, where the terrain hides them.
 */
export function buildRiverMesh({ min, size, spacing, samples }: Pick<HeightField, "min" | "size" | "spacing" | "samples">, rivers: Rivers): RiverMesh {
  const surfaces = new Float32Array(size * size).fill(Number.NaN);
  const wet = new Uint8Array(size * size);
  const vertexOf = new Int32Array(size * size).fill(-1);
  const positions: number[] = [];
  const flow: number[] = [];
  const indices: number[] = [];

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const nearest = rivers.sample(min + col * spacing, min + row * spacing);
      if (!nearest) continue;
      const index = row * size + col;
      const bankTop = nearest.width / 2 + nearest.river.bank;
      // Reach past the bank top so every wet corner has defined neighbours.
      if (nearest.distance <= bankTop + 2 * spacing) surfaces[index] = nearest.surface;
      // Ground outside the bank tops is never river, even below its surface.
      wet[index] = Number(nearest.distance <= bankTop && samples[index] < nearest.surface);
    }
  }

  function vertex(index: number) {
    if (vertexOf[index] >= 0) return vertexOf[index];
    const x = min + index % size * spacing;
    const z = min + Math.floor(index / size) * spacing;
    const nearest = rivers.sample(x, z)!;
    const speed = speedFor(nearest.fall);
    const plunge = Math.max(0, ...rivers.falls.map(({ river, along }) => {
      const after = nearest.along - along;
      return river === nearest.river && after > -spacing && after < plungeLength ? 1 - Math.max(0, after) / plungeLength : 0;
    }));
    // Rivers that reach the sea break into surf over their last metre above sea level.
    const reachesSea = (nearest.river.points.at(-1)?.surface ?? 1) <= 0;
    const mouth = reachesSea ? mouthChurn * Math.max(0, Math.min(1, (mouthReach - nearest.surface) / mouthReach)) : 0;
    const churn = Math.max(plunge, mouth);
    vertexOf[index] = positions.length / 3;
    positions.push(x, surfaces[index], z);
    flow.push(nearest.flow[0] * speed, nearest.flow[1] * speed, churn);
    return vertexOf[index];
  }

  function triangle(a: number, b: number, c: number) {
    const corners = [a, b, c];
    if (corners.some((index) => Number.isNaN(surfaces[index]))) return;
    if (!corners.some((index) => wet[index])) return;
    // The opaque sea covers any water at or below sea level.
    if (!corners.some((index) => surfaces[index] > 0)) return;
    indices.push(vertex(a), vertex(b), vertex(c));
  }

  for (let row = 0; row < size - 1; row++) {
    for (let col = 0; col < size - 1; col++) {
      const nw = row * size + col;
      const ne = nw + 1;
      const sw = nw + size;
      const se = sw + 1;
      triangle(nw, sw, ne);
      triangle(ne, sw, se);
    }
  }

  return { positions: new Float32Array(positions), flow: new Float32Array(flow), indices: new Uint32Array(indices) };
}
