import { islandDef, type TerrainPoint } from "../terrain/islandDef";

type Surface = (x: number, z: number) => number;
export type LiftPoint = { x: number; y: number; z: number };
export type LiftPlacement = LiftPoint & { yaw: number };

// The island defines both lift flats; the layout tests fail without them.
const flatZone = (id: string) => islandDef.flattenZones.find((zone) => zone.id === id)!;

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
  chairCount: 11,
  /** Haul rope speed in metres per second. */
  speed: 1.65,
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

function chairLoop(points: LiftPlacement[]) {
  let length = 0;
  const ends = points.slice(1).map((to, index) => {
    const from = points[index];
    length += Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    return length;
  });
  return {
    points, length,
    chairAt(distance: number): LiftPlacement {
      const along = distance % length;
      const index = ends.findIndex((end) => along < end);
      const from = points[index];
      const to = points[index + 1];
      const start = index === 0 ? 0 : ends[index - 1];
      const t = (along - start) / (ends[index] - start);
      return {
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t - skiLift.chairDrop,
        z: from.z + (to.z - from.z) * t,
        yaw: from.yaw + (to.yaw - from.yaw) * t,
      };
    },
  };
}

/**
 * The lift from the end of the `lift` trail to below the summit: stations on their flats, pylons on the ground
 * between them, and a continuous haul rope that sags between supports and wraps around the bullwheels.
 */
export function skiLiftLayout(surface: Surface) {
  const { gauge, stationCable, chairDrop, segments, minPylon, clearance } = skiLift;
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
    return points;
  });

  const turn = (wheel: LiftPoint, side: number, heading: number) => Array.from({ length: 8 }, (_, index) => {
    const angle = Math.PI * (index + 1) / 8;
    const lateral = side * gauge / 2 * Math.cos(angle);
    const forward = side * gauge / 2 * Math.sin(angle);
    return {
      x: wheel.x + lateral * across[0] + forward * up[0],
      y: wheel.y,
      z: wheel.z + lateral * across[1] + forward * up[1],
      yaw: heading + angle,
    };
  });
  const [upLine, downLine] = lines;
  const loop = chairLoop([
    ...upLine.map((point) => ({ ...point, yaw: yaw + Math.PI })),
    ...turn(topWheel, 1, yaw + Math.PI),
    ...downLine.slice(0, -1).reverse().map((point) => ({ ...point, yaw: yaw + 2 * Math.PI })),
    ...turn(baseWheel, -1, yaw + 2 * Math.PI),
  ]);

  return {
    stations, pylons, loop, cables: lines,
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
