import type { IslandDefinition, TerrainPoint } from "./islandDef";
import { carveRiver, createRivers, type Rivers } from "./river";
import { barHeight } from "../water/surfBreak";

export type HeightField = {
  readonly min: number;
  readonly spacing: number;
  readonly size: number;
  /** Rows run north to south (+Z), columns west to east (+X). */
  readonly samples: Float32Array;
  heightAt(x: number, z: number): number;
  surfaceHeightAt(x: number, z: number): number;
  normalAt(x: number, z: number): { x: number; y: number; z: number };
  slopeAt(x: number, z: number): number;
};

type Grid = Pick<HeightField, "min" | "spacing" | "size">;
type GridCell = { nw: number; ne: number; sw: number; se: number; tx: number; tz: number };

/** The four grid values around a point, clamped to the grid, and the point's position inside the cell. */
function gridCell({ min, size, spacing }: Grid, values: ArrayLike<number>, x: number, z: number): GridCell {
  const gridX = Math.max(0, Math.min(size - 1, (x - min) / spacing));
  const gridZ = Math.max(0, Math.min(size - 1, (z - min) / spacing));
  const col = Math.min(size - 2, Math.floor(gridX));
  const row = Math.min(size - 2, Math.floor(gridZ));
  const index = row * size + col;
  return {
    nw: values[index], ne: values[index + 1],
    sw: values[index + size], se: values[index + size + 1],
    tx: gridX - col, tz: gridZ - row,
  };
}

/** Interpolates on the rendered triangles: the mesh splits each cell along its northeast–southwest diagonal. */
function onTriangles({ nw, ne, sw, se, tx, tz }: GridCell) {
  return tx + tz <= 1
    ? nw + (ne - nw) * tx + (sw - nw) * tz
    : se + (sw - se) * (1 - tx) + (ne - se) * (1 - tz);
}

function mix(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function smoothstep(min: number, max: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return t * t * (3 - 2 * t);
}

export function latticeValue(seed: number, x: number, z: number) {
  let hash = seed ^ Math.imul(x, 0x9e3779b1) ^ Math.imul(z, 0x85ebca77);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
  return ((hash ^ (hash >>> 16)) >>> 0) / 0x80000000 - 1;
}

export function valueNoise(seed: number, x: number, z: number) {
  const left = Math.floor(x);
  const top = Math.floor(z);
  const tx = smoothstep(left, left + 1, x);
  const tz = smoothstep(top, top + 1, z);
  return mix(
    mix(latticeValue(seed, left, top), latticeValue(seed, left + 1, top), tx),
    mix(latticeValue(seed, left, top + 1), latticeValue(seed, left + 1, top + 1), tx),
    tz,
  );
}

/** Distance from the island's centre to the shoreline along a heading (radians, from +X toward +Z). */
function shoreRadius({ coast, seed }: IslandDefinition, heading: number) {
  const bearing = (heading / (2 * Math.PI) + 1) % 1 * coast.radii.length;
  const sector = Math.floor(bearing);
  const radius = mix(
    coast.radii[sector],
    coast.radii[(sector + 1) % coast.radii.length],
    smoothstep(0, 1, bearing - sector),
  );
  const east = Math.cos(heading);
  const south = Math.sin(heading);
  return radius + coast.noise * (
    valueNoise(seed, east * 5, south * 5) * 0.7 + valueNoise(seed, east * 12, south * 12) * 0.3
  );
}

function coastalHeight(definition: IslandDefinition, x: number, z: number) {
  const { coast, beach, seed } = definition;
  const heading = Math.atan2(z, x);
  const east = Math.cos(heading);
  const south = Math.sin(heading);
  const inland = shoreRadius(definition, heading) - Math.hypot(x, z);
  const beachWeight = smoothstep(...beach.southness, south);

  if (inland <= 0) {
    const offshore = -inland;
    const depth = offshore * mix(0.66, 0.17, beachWeight) +
      Math.max(0, offshore - beach.width) * beachWeight * 0.28;
    return { height: -Math.min(12, depth), inland };
  }

  // A steep face whose height wanders along the coast, so headlands stand over coves. The wander fades inland:
  // it follows the heading, which would otherwise carve wedges that meet at the island's centre.
  const { cliff } = coast;
  const wander = cliff.variation * valueNoise(seed ^ 0x51a, east * 9, south * 9);
  const cliffTop = cliff.height + wander * (1 - smoothstep(cliff.width, cliff.width * 6, inland));
  const cliffFace = 1 - (1 - Math.min(1, inland / cliff.width)) ** 2;
  const cliffs = cliffTop * cliffFace + 3 * smoothstep(cliff.width, 44, inland);
  const beachSlope = 2.5 * Math.min(1, inland / beach.width) + 8.5 * smoothstep(beach.width, beach.width + 34, inland);
  const relief = (valueNoise(seed, x / 24, z / 24) * 1.8 + valueNoise(seed, x / 9, z / 9) * 0.7) *
    smoothstep(5, 38, inland);
  return { height: mix(cliffs, beachSlope, beachWeight) + relief, inland };
}

function ellipseOffset(x: number, z: number, center: TerrainPoint, radii: TerrainPoint) {
  return [(x - center[0]) / radii[0], (z - center[1]) / radii[1]] as const;
}

function peakHeight(definition: IslandDefinition, x: number, z: number, coastHeight: number, inland: number) {
  const { peak, seed } = definition;
  const [peakX, peakZ] = ellipseOffset(x, z, peak.center, peak.radii);
  const distance = Math.hypot(peakX, peakZ);
  const heading = Math.atan2(peakZ, peakX);
  const ridges = 1 + 0.16 * Math.cos(5 * heading + distance * 3);
  const dome = Math.max(0, 1 - distance * mix(1, ridges, smoothstep(0, 0.4, distance))) ** peak.profile;
  // Seven narrow spurs run down from the horn, with broad gullies between them.
  const spurs = 1 - 0.38 * Math.abs(Math.cos(3.5 * heading + distance * 5)) ** 0.35;
  const reach = peak.spire.radius * mix(1, spurs, smoothstep(0, 0.12, distance));
  const horn = Math.max(0, 1 - distance / reach) ** 1.6;
  const { offset, radius, rise } = peak.shoulder;
  const [shoulderX, shoulderZ] = ellipseOffset(x, z, [peak.center[0] + offset[0], peak.center[1] + offset[1]], peak.radii);
  const shoulder = Math.max(0, 1 - Math.hypot(shoulderX, shoulderZ) / radius) ** 1.6;
  const land = smoothstep(0, 20, inland);
  // The higher of horn and shoulder, so a saddle joins them and the summit keeps the peak's height.
  const summits = Math.max(peak.spire.rise * horn, rise * shoulder);
  const height = mix(coastHeight, peak.height - peak.spire.rise, dome * land) + summits * land;

  if (dome === 0) return height;
  // Cliff bands: terraces with steep risers, broken into crags by a noise mask and a warped phase.
  const { step, riser } = peak.crags;
  const strength = cragStrength(definition, x, z, height);
  if (strength === 0) return height;
  const warp = valueNoise(seed ^ 0x2f3, x / 9, z / 9) * step * 0.45;
  const level = (height + warp) / step;
  const ledge = Math.floor(level);
  const terrace = (ledge + smoothstep(1 - riser, 1, level - ledge)) * step - warp;
  return mix(height, terrace, strength);
}

/** How strongly the peak's cliff bands shape the ground at a point of the given height (0–1). */
export function cragStrength({ peak, seed }: IslandDefinition, x: number, z: number, height: number) {
  const { from, to } = peak.crags;
  const band = smoothstep(from - 3, from + 2, height) * (1 - smoothstep(to - 3, to + 2, height));
  return band && band * smoothstep(-0.2, 0.25, valueNoise(seed ^ 0x6c1, x / 13, z / 13));
}

export type SeaStack = { x: number; z: number; radius: number };

/**
 * Seeded sea stack positions: clusters spread around the coast, skipping the beach arc, each a few stacks
 * set out from the shoreline.
 */
export function seaStacks(definition: IslandDefinition): SeaStack[] {
  const { stacks, beach, seed } = definition;
  const placed: SeaStack[] = [];
  for (let cluster = 0; cluster < stacks.clusters; cluster++) {
    const roll = (lane: number) => latticeValue(seed ^ 0x5eac, cluster, lane) * 0.5 + 0.5;
    const heading = (cluster + 0.2 + roll(1) * 0.6) / stacks.clusters * Math.PI * 2;
    const [east, south] = [Math.cos(heading), Math.sin(heading)];
    if (south > beach.southness[0]) continue;
    const shore = shoreRadius(definition, heading);
    const count = 1 + Math.floor(roll(2) * stacks.perCluster);
    for (let index = 0; index < count; index++) {
      const offshore = mix(...stacks.offshore, roll(3 + index * 3));
      const along = (roll(4 + index * 3) - 0.5) * 12;
      const distance = shore + offshore;
      placed.push({
        x: east * distance - south * along,
        z: south * distance + east * along,
        radius: mix(...stacks.radius, roll(5 + index * 3)),
      });
    }
  }
  return placed;
}

/** The seabed raised by any sea stack shoal: a level top inside 60% of the radius, then a steep drop. */
function shoalHeight({ stacks }: IslandDefinition, shoals: readonly SeaStack[], x: number, z: number) {
  let height = -Infinity;
  for (const { x: stackX, z: stackZ, radius } of shoals) {
    const reach = Math.hypot(x - stackX, z - stackZ) - radius * 0.6;
    height = Math.max(height, stacks.top - 1.5 * Math.max(0, reach));
  }
  return height;
}

function bakeHeight(definition: IslandDefinition, rivers: Rivers, shoals: readonly SeaStack[], x: number, z: number) {
  const { flattenZones, spacing } = definition;
  const { height: coastHeight, inland } = coastalHeight(definition, x, z);
  if (inland <= 0) {
    return Math.max(coastHeight, shoalHeight(definition, shoals, x, z), barHeight(definition.surf, x, z));
  }

  let height = peakHeight(definition, x, z, coastHeight, inland);

  for (const zone of flattenZones) {
    const [zoneX, zoneZ] = ellipseOffset(x, z, zone.center, zone.radii);
    const distance = (Math.hypot(zoneX, zoneZ) - 1) * Math.min(...zone.radii);
    // The core stays level even in cells that straddle its edge.
    const padding = spacing * Math.SQRT2;
    const weight = 1 - smoothstep(padding, padding + zone.blend, distance);
    height = mix(height, zone.height, weight);
  }

  const nearest = rivers.sample(x, z);
  return nearest ? carveRiver(height, nearest) : height;
}

export function bakeHeightField(definition: IslandDefinition): HeightField {
  const { gridRadius, spacing } = definition;
  const min = -gridRadius;
  const size = Math.ceil(2 * gridRadius / spacing) + 1;
  const samples = new Float32Array(size * size);
  const rivers = createRivers(definition.rivers);
  const shoals = seaStacks(definition);

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      samples[row * size + col] = bakeHeight(definition, rivers, shoals, min + col * spacing, min + row * spacing);
    }
  }

  function cellAt(x: number, z: number) {
    return gridCell({ min, size, spacing }, samples, x, z);
  }

  function gradientAt(x: number, z: number) {
    const { nw, ne, sw, se, tx, tz } = cellAt(x, z);
    return {
      dx: mix(ne - nw, se - sw, tz) / spacing,
      dz: mix(sw - nw, se - ne, tx) / spacing,
    };
  }

  return {
    min, spacing, size, samples,
    heightAt(x, z) {
      const { nw, ne, sw, se, tx, tz } = cellAt(x, z);
      return mix(mix(nw, ne, tx), mix(sw, se, tx), tz);
    },
    surfaceHeightAt(x, z) {
      return onTriangles(cellAt(x, z));
    },
    normalAt(x, z) {
      const { dx, dz } = gradientAt(x, z);
      const length = Math.hypot(dx, 1, dz);
      return { x: -dx / length, y: 1 / length, z: -dz / length };
    },
    slopeAt(x, z) {
      const { dx, dz } = gradientAt(x, z);
      return Math.atan(Math.hypot(dx, dz));
    },
  };
}

/**
 * The up component of smooth terrain normals: central differences at each grid vertex, one-sided at the edges.
 * Interpolated on the rendered triangles, it changes gradually across faces, so ground chosen by slope follows the
 * landform instead of the triangle edges. `at` matches what the terrain mesh interpolates.
 */
export function smoothTerrainUp(field: HeightField) {
  const { size, spacing, samples } = field;
  const vertices = new Float32Array(samples.length);
  for (let row = 0; row < size; row++) {
    const north = Math.max(0, row - 1);
    const south = Math.min(size - 1, row + 1);
    for (let col = 0; col < size; col++) {
      const west = Math.max(0, col - 1);
      const east = Math.min(size - 1, col + 1);
      const dx = (samples[row * size + east] - samples[row * size + west]) / ((east - west) * spacing);
      const dz = (samples[south * size + col] - samples[north * size + col]) / ((south - north) * spacing);
      vertices[row * size + col] = 1 / Math.hypot(dx, 1, dz);
    }
  }
  return {
    vertices,
    at: (x: number, z: number) => onTriangles(gridCell(field, vertices, x, z)),
  };
}

/** How far around each sample `terrainRidges` looks, in metres: about the width of the peak's spurs. */
export const ridgeReach = 4;

/**
 * Per-vertex ridge strength: the height above the mean of the eight samples about `ridgeReach` metres around it.
 * Crests and ledge lips are positive, gullies and the feet of risers negative, a plane zero. The terrain shader
 * keeps crests bare and lets snow lie in the gullies. `at` matches what the terrain mesh interpolates.
 */
export function terrainRidges(field: HeightField) {
  const { size, spacing, samples } = field;
  const step = Math.max(1, Math.round(ridgeReach / spacing));
  const vertices = new Float32Array(samples.length);
  const clamp = (index: number) => Math.max(0, Math.min(size - 1, index));
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      let around = 0;
      for (const [rows, cols] of [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]) {
        around += samples[clamp(row + rows * step) * size + clamp(col + cols * step)];
      }
      vertices[row * size + col] = samples[row * size + col] - around / 8;
    }
  }
  return {
    vertices,
    at: (x: number, z: number) => onTriangles(gridCell(field, vertices, x, z)),
  };
}
