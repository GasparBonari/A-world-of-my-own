import { islandDef, type TerrainPoint } from "../terrain/islandDef";

type Surface = (x: number, z: number) => number;
export type LiftPoint = { x: number; y: number; z: number };
export type LiftPlacement = LiftPoint & { yaw: number };

function flatZone(id: string) {
  const zone = islandDef.flattenZones.find((candidate) => candidate.id === id);
  if (!zone) throw new Error(`The island needs the ${id} flatten zone.`);
  return zone;
}

const baseZone = flatZone("liftBase");
const topZone = flatZone("liftTop");

/** Shared by the model generators (through manifest params) and the runtime layout. */
export const skiLiftDimensions = {
  /** Distance between the up and down lines, which is also the bullwheel diameter. */
  gauge: 3.2,
  /** Cable height above a station floor, at the bullwheel. */
  stationCable: 3.4,
  /** The lowest pylon, from footing to cable. */
  minPylon: 5,
  /** Chair height from its lowest point to the grip on the cable. */
  chairDrop: 1.9,
} as const;

export const skiLift = {
  ...skiLiftDimensions,
  /** Pylons as fractions of the way up the line. Each is a model variant at its computed height. */
  pylonsAt: [0.4, 0.74],
  /** Least gap between a chair and the ground, beyond the station approaches. */
  clearance: 1.2,
  /** Chairs dip to their platforms within this horizontal distance of a station. */
  stationApproach: 6,
  /** Mid-span sag as a fraction of the horizontal span. */
  sag: 0.08,
  chairSpacing: 6.5,
  /** No chairs closer than this to a bullwheel. */
  stationClear: 2.4,
  /** The base station sits this far up the line from the trail end, at the centre of its flat. */
  baseSetback: 2.5,
  /** Cable pieces per span. */
  segments: 6,
} as const;

const [trailX, trailZ] = baseZone.center;
const [topX, topZ] = topZone.center;
const reach = Math.hypot(topX - trailX, topZ - trailZ);
/** Unit vector up the line, and the one to its right. */
const up = [(topX - trailX) / reach, (topZ - trailZ) / reach] as const;
const across = [-up[1], up[0]] as const;
/** Rotation about Y that turns a model's −Z up the line. */
const yaw = Math.atan2(-up[0], -up[1]);
const base: TerrainPoint = [trailX + up[0] * skiLift.baseSetback, trailZ + up[1] * skiLift.baseSetback];
const top: TerrainPoint = [topX, topZ];

/** Height of the sagging cable between two supports `t` (0–1) of the way along a span. */
export function sagHeight(from: LiftPoint, to: LiftPoint, t: number, sag = skiLift.sag) {
  const span = Math.hypot(to.x - from.x, to.z - from.z);
  return from.y + (to.y - from.y) * t - 4 * sag * span * t * (1 - t);
}

function pointAlong(points: readonly LiftPoint[], distance: number): LiftPoint {
  let remaining = distance;
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1];
    const to = points[index];
    const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    if (remaining <= length || index === points.length - 1) {
      const t = Math.min(1, remaining / length);
      return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z: from.z + (to.z - from.z) * t };
    }
    remaining -= length;
  }
  return points[points.length - 1];
}

function polylineLength(points: readonly LiftPoint[]) {
  return points.slice(1).reduce((sum, to, index) => {
    const from = points[index];
    return sum + Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  }, 0);
}

/**
 * The lift from the end of the `lift` trail to below the summit: stations on their flats, pylons on the ground
 * between them, two cables sagging evenly between the supports, and chairs spaced evenly along each cable.
 */
export function skiLiftLayout(surface: Surface) {
  const { gauge, stationCable, chairDrop, segments, chairSpacing, stationClear, minPylon, clearance } = skiLift;
  const stations = [
    { kind: "base" as const, x: base[0], y: surface(...base), z: base[1], yaw },
    { kind: "top" as const, x: top[0], y: surface(...top), z: top[1], yaw: yaw + Math.PI },
  ];
  const [baseWheel, topWheel] = stations.map(({ x, y, z }) => ({ x, y: y + stationCable, z }));

  const footings = skiLift.pylonsAt.map((t) => {
    const x = base[0] + (top[0] - base[0]) * t;
    const z = base[1] + (top[1] - base[1]) * t;
    // The footing meets the lowest ground under it, so it never floats on the slope.
    const y = Math.min(...[[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]
      .map(([dx, dz]) => surface(x + dx, z + dz))) - 0.05;
    return { x, y, z, chord: baseWheel.y + (topWheel.y - baseWheel.y) * t };
  });

  // Start from the straight line between the bullwheels, then raise pylons until every chair clears the ground.
  const cable = footings.map(({ y, chord }) => Math.max(chord, y + minPylon));
  const supportsAt = () => [baseWheel, ...footings.map(({ x, z }, index) => ({ x, y: cable[index], z })), topWheel];
  for (let pass = 0; pass < 40; pass++) {
    const supports = supportsAt();
    let raised = false;
    for (let span = 1; span < supports.length; span++) {
      const from = supports[span - 1];
      const to = supports[span];
      let deficit = 0;
      for (let step = 1; step < 20; step++) {
        const t = step / 20;
        const x = from.x + (to.x - from.x) * t;
        const z = from.z + (to.z - from.z) * t;
        if (Math.min(...stations.map((station) => Math.hypot(x - station.x, z - station.z))) < skiLift.stationApproach) {
          continue;
        }
        deficit = Math.max(deficit, surface(x, z) + chairDrop + clearance - sagHeight(from, to, t));
      }
      if (deficit <= 0) continue;
      raised = true;
      if (span > 1) cable[span - 2] += deficit;
      if (span < supports.length - 1) cable[span - 1] += deficit;
    }
    if (!raised) break;
  }

  const pylons = footings.map(({ x, y, z }, index) => ({
    // Heights round up to half a metre, so the generated variants stay few and tidy.
    x, y, z, yaw, height: Math.ceil((cable[index] - y) * 2) / 2,
  }));
  const centres: LiftPoint[] = [
    baseWheel,
    ...pylons.map(({ x, y, z, height }) => ({ x, y: y + height, z })),
    topWheel,
  ];

  // The up line runs on the right of the line going uphill.
  const lines = [1, -1].map((side) => {
    const supports = centres.map(({ x, y, z }) => ({
      x: x + across[0] * side * gauge / 2, y, z: z + across[1] * side * gauge / 2,
    }));
    const points: LiftPoint[] = [supports[0]];
    for (let index = 1; index < supports.length; index++) {
      const from = supports[index - 1];
      const to = supports[index];
      for (let step = 1; step <= segments; step++) {
        const t = step / segments;
        points.push({ x: from.x + (to.x - from.x) * t, y: sagHeight(from, to, t), z: from.z + (to.z - from.z) * t });
      }
    }
    return { side, supports, points };
  });

  const chairs = lines.flatMap(({ side, points }) => {
    const length = polylineLength(points);
    // Offset the down line by half a spacing so the two lines don't pair up.
    const first = stationClear + (side < 0 ? chairSpacing / 2 : 0);
    const count = Math.floor((length - stationClear - first) / chairSpacing) + 1;
    return Array.from({ length: Math.max(0, count) }, (_, index) => {
      const along = first + index * chairSpacing;
      const { x, y, z } = pointAlong(points, along);
      // Riders face the way they travel: up the line on the right, down it on the left.
      return { x, y: y - chairDrop, z, yaw: side > 0 ? yaw + Math.PI : yaw, line: side, along };
    });
  });

  return {
    stations, pylons, chairs,
    cables: lines.map(({ points }) => points),
    supports: lines.map(({ supports }) => supports),
    /** Keeps scatter out of the line: a box from station to station, wide enough for both lines and chairs. */
    corridor: {
      shape: "box" as const,
      x: (base[0] + top[0]) / 2, z: (base[1] + top[1]) / 2,
      halfX: gauge / 2 + 2.2,
      halfZ: Math.hypot(top[0] - base[0], top[1] - base[1]) / 2 + 3,
      yaw,
    },
  };
}
