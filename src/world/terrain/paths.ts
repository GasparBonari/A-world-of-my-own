import { valueNoise, type HeightField } from "./heightField";
import type { IslandPath } from "./islandDef";

type PathSample = { x: number; z: number; distance: number };

// Keep the path in front of the surface at grazing angles without drawing a raised edge.
export const pathLift = 0.012;
const subdivisions = 4;
/** Trail edges wander this far either side of the walkable width, over a few metres, so they don't read as ribbons. */
export const pathRag = { amplitude: 0.22, wavelength: 2.6 } as const;

export function pathSegments(paths: readonly IslandPath[], padding: number) {
  return paths.flatMap(({ points, width }) => points.slice(1).map(([endX, endZ], index) => {
    const [x, z] = points[index];
    const dx = endX - x;
    const dz = endZ - z;
    const lengthSquared = dx * dx + dz * dz;
    const radius = width / 2;
    const reach = radius + padding;
    return {
      minX: Math.min(x, endX) - reach,
      maxX: Math.max(x, endX) + reach,
      minZ: Math.min(z, endZ) - reach,
      maxZ: Math.max(z, endZ) + reach,
      distanceAt(px: number, pz: number) {
        const offsetX = px - x;
        const offsetZ = pz - z;
        const t = lengthSquared === 0 ? 0
          : Math.max(0, Math.min(1, (offsetX * dx + offsetZ * dz) / lengthSquared));
        return Math.hypot(offsetX - t * dx, offsetZ - t * dz) - radius;
      },
    };
  }));
}

/** World-space noise on the clip distance: positive pulls the edge in, negative pushes it out. */
export function pathRagAt(seed: number, x: number, z: number) {
  return pathRag.amplitude * valueNoise(seed ^ 0x9a7e, x / pathRag.wavelength, z / pathRag.wavelength);
}

/**
 * The trails' mesh: terrain triangles clipped to each trail's ragged width. `insets` gives each vertex's distance
 * inside the edge, in metres, for the shader's rim and fray.
 */
export function buildPathPositions(field: HeightField, paths: readonly IslandPath[], seed: number) {
  const { min, size, spacing } = field;
  const step = spacing / subdivisions;
  const segments = pathSegments(paths, step * Math.SQRT2 + pathRag.amplitude);
  const positions: number[] = [];
  const insets: number[] = [];

  function writeTriangle(a: PathSample, b: PathSample, c: PathSample) {
    if (a.distance > 0 && b.distance > 0 && c.distance > 0) return;
    const polygon: PathSample[] = [];
    for (const [start, end] of [[a, b], [b, c], [c, a]]) {
      if (start.distance <= 0) polygon.push(start);
      if ((start.distance < 0 && end.distance > 0) || (start.distance > 0 && end.distance < 0)) {
        const t = start.distance / (start.distance - end.distance);
        polygon.push({ x: start.x + (end.x - start.x) * t, z: start.z + (end.z - start.z) * t, distance: 0 });
      }
    }
    for (let index = 2; index < polygon.length; index++) {
      for (const { x, z, distance } of [polygon[0], polygon[index - 1], polygon[index]]) {
        positions.push(x, field.surfaceHeightAt(x, z) + pathLift, z);
        insets.push(-distance);
      }
    }
  }

  for (let row = 0; row < size - 1; row++) {
    for (let col = 0; col < size - 1; col++) {
      const x = min + col * spacing;
      const z = min + row * spacing;
      const nearby = segments.filter(({ minX, maxX, minZ, maxZ }) =>
        x <= maxX && x + spacing >= minX && z <= maxZ && z + spacing >= minZ,
      );
      if (nearby.length === 0) continue;

      // Following the terrain diagonal keeps every clipped triangle on one terrain face.
      const side = subdivisions + 1;
      const samples = Array.from({ length: side * side }, (_, index): PathSample => {
        const px = x + index % side * step;
        const pz = z + Math.floor(index / side) * step;
        const distance = Math.min(...nearby.map((segment) => segment.distanceAt(px, pz)));
        return { x: px, z: pz, distance: distance + pathRagAt(seed, px, pz) };
      });
      for (let v = 0; v < subdivisions; v++) {
        for (let u = 0; u < subdivisions; u++) {
          const nw = v * side + u;
          const ne = nw + 1;
          const sw = nw + side;
          writeTriangle(samples[nw], samples[sw], samples[ne]);
          writeTriangle(samples[ne], samples[sw], samples[sw + 1]);
        }
      }
    }
  }
  return { positions: new Float32Array(positions), insets: new Float32Array(insets) };
}
