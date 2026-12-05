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

export type Rivers = {
  /** The nearest centreline sample, or undefined when there are no rivers. */
  sample(x: number, z: number): RiverSample | undefined;
  /** The river surface where water can stand, including the wet slope of each bank. */
  surfaceAt(x: number, z: number): number | undefined;
  /** Distances along each river where a waterfall ends, for plunge-pool foam. */
  falls: readonly { river: IslandRiver; along: number }[];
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

export function createRivers(rivers: readonly IslandRiver[]): Rivers {
  const segments = rivers.flatMap(riverSegments);
  const falls = segments.filter(({ fall }) => fall > waterfallSlope)
    .map(({ river, along, length }) => ({ river, along: along + length }));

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
