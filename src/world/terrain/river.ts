import type { IslandRiver, RiverPoint } from "./islandDef";

export type RiverSample = {
  /** Horizontal distance from the centreline. */
  distance: number;
  surface: number;
  width: number;
  depth: number;
  /** Unit downstream direction on XZ. */
  flow: readonly [x: number, z: number];
  /** Distance from the source along the centreline. */
  along: number;
  /** Surface drop per metre along the flow. */
  fall: number;
  river: IslandRiver;
};

export type RiverFall = {
  river: IslandRiver;
  /** Distance along the river where the fall ends. */
  along: number;
  x: number;
  z: number;
  surface: number;
  /** Fall height. */
  drop: number;
  flow: readonly [x: number, z: number];
};

export type Rivers = {
  /** The nearest centreline sample, or undefined when there are no rivers. */
  sample(x: number, z: number): RiverSample | undefined;
  /** The river surface where water can stand, including the wet slope of each bank. */
  surfaceAt(x: number, z: number): number | undefined;
  /** The foot of each waterfall, for plunge-pool foam and spray. */
  falls: readonly RiverFall[];
};

/** Slopes steeper than this between two control points are drawn as falling water. */
export const waterfallSlope = 1;

function smoothstep(min: number, max: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return t * t * (3 - 2 * t);
}

function mix(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function lerpPoint(a: RiverPoint, b: RiverPoint, t: number) {
  return { surface: mix(a.surface, b.surface, t), width: mix(a.width, b.width, t), depth: mix(a.depth, b.depth, t) };
}

function riverSegments(river: IslandRiver) {
  let along = 0;
  return river.points.slice(1).map((end, index) => {
    const start = river.points[index];
    const dx = end.at[0] - start.at[0];
    const dz = end.at[1] - start.at[1];
    const length = Math.hypot(dx, dz);
    const segment = { river, start, end, dx, dz, length, along, fall: (start.surface - end.surface) / length };
    along += length;
    return segment;
  });
}

export type RiverStation = Omit<RiverSample, "distance"> & { x: number; z: number };

/** Evenly spaced centreline points from source to mouth, `step` metres apart. */
export function riverStations(river: IslandRiver, step: number): RiverStation[] {
  const stations: RiverStation[] = [];
  for (const segment of riverSegments(river)) {
    const { start, end, dx, dz, length, along } = segment;
    for (let at = Math.ceil(along / step) * step; at < along + length; at += step) {
      const t = (at - along) / length;
      stations.push({
        ...lerpPoint(start, end, t),
        x: start.at[0] + dx * t,
        z: start.at[1] + dz * t,
        flow: [dx / length, dz / length],
        along: at,
        fall: segment.fall,
        river,
      });
    }
  }
  return stations;
}

export function createRivers(rivers: readonly IslandRiver[]): Rivers {
  const segments = rivers.flatMap(riverSegments);
  const falls = segments.filter(({ fall }) => fall > waterfallSlope).map(({ river, start, end, dx, dz, along, length }) => ({
    river, along: along + length, x: end.at[0], z: end.at[1], surface: end.surface,
    drop: start.surface - end.surface, flow: [dx / length, dz / length] as const,
  }));

  function sample(x: number, z: number): RiverSample | undefined {
    let best: RiverSample | undefined;
    for (const segment of segments) {
      const { start, dx, dz, length } = segment;
      const offsetX = x - start.at[0];
      const offsetZ = z - start.at[1];
      const t = Math.max(0, Math.min(1, (offsetX * dx + offsetZ * dz) / (length * length)));
      const distance = Math.hypot(offsetX - t * dx, offsetZ - t * dz);
      if (best && distance >= best.distance) continue;
      best = {
        ...lerpPoint(start, segment.end, t),
        distance,
        flow: [dx / length, dz / length],
        along: segment.along + t * length,
        fall: segment.fall,
        river: segment.river,
      };
    }
    return best;
  }

  return {
    sample,
    surfaceAt(x, z) {
      const nearest = sample(x, z);
      if (!nearest || nearest.distance > nearest.width / 2 + nearest.river.bank) return undefined;
      return nearest.surface;
    },
    falls,
  };
}

/**
 * Cuts the bed and banks into the natural terrain height. The bank tops stand
 * `freeboard` above the water across a level crest, so the surface never
 * spills over a hillside.
 * Below sea level the river only cuts, so its mouth doesn't build a bar.
 */
export function carveRiver(natural: number, nearest: RiverSample): number {
  const { distance, surface, width, depth, river } = nearest;
  const bedEdge = width / 2;
  const bankTop = bedEdge + river.bank;
  const crestEdge = bankTop + river.crest;
  if (distance >= crestEdge + river.blend) return natural;

  const bed = surface - depth;
  const levee = surface + river.freeboard;
  const channel = distance <= bankTop
    ? mix(bed, levee, smoothstep(bedEdge, bankTop, distance))
    : mix(levee, natural, smoothstep(crestEdge, crestEdge + river.blend, distance));
  if (channel <= natural) return channel;
  return mix(natural, channel, smoothstep(0.5, 2, surface));
}
