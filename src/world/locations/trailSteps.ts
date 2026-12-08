import type { Collider } from "../collision/colliders";
import type { SampleGround } from "../player/controller";
import type { IslandPath } from "../terrain/islandDef";

type Surface = (x: number, z: number) => number;

/** A tread `start`–`end` metres up the flight, `height` above the foot, its block reaching down to `bottom`. */
export type StepTread = { start: number; end: number; height: number; bottom: number };
export type StepProfile = { base: number; length: number; treads: readonly StepTread[] };

/** A stone flight declared on a trail (`IslandPath.steps`), in world terms. */
export type TrailFlight = {
  /** Model name: `steps_<trail>_<index>`. */
  name: string;
  foot: readonly [number, number];
  width: number;
  /** Horizontal distance from the foot to the head, where the flight must have reached the head's height. */
  reach: number;
  /** Unit vector up the flight, and the one to its right. */
  up: readonly [number, number];
  across: readonly [number, number];
  /** Rotation about Y that turns the model's −Z (up the flight) toward the head. */
  yaw: number;
};

// Stays under the player's 0.2 m step-up limit.
export const maxRiser = 0.18;
const sampleStep = 0.02;
const minTread = 0.22;

export function trailFlights(paths: readonly IslandPath[]): TrailFlight[] {
  return paths.flatMap(({ id, steps = [] }) => steps.map(({ foot, head, width }, index) => {
    const reach = Math.hypot(head[0] - foot[0], head[1] - foot[1]);
    const up = [(head[0] - foot[0]) / reach, (head[1] - foot[1]) / reach] as const;
    return {
      name: `steps_${id}_${index}`, foot, width, reach, up, across: [-up[1], up[0]] as const,
      yaw: Math.atan2(-up[0], -up[1]),
    };
  }));
}

function local({ foot, up, across }: TrailFlight, x: number, z: number) {
  const dx = x - foot[0];
  const dz = z - foot[1];
  return { along: dx * up[0] + dz * up[1], side: dx * across[0] + dz * across[1] };
}

/**
 * Treads from the trail up to the head's height. Each tread starts where the ground has risen one riser and sits one
 * riser above that, so the ground stays below every tread across the flight's width.
 */
export function stepProfile(flight: TrailFlight, surface: Surface): StepProfile {
  const { foot: [footX, footZ], width, reach, up, across } = flight;
  const offsets = [-0.5, -0.25, 0, 0.25, 0.5].map((fraction) => fraction * width);
  const ground = (along: number) => offsets.map((side) => surface(
    footX + up[0] * along + across[0] * side, footZ + up[1] * along + across[1] * side,
  ));
  const highest = (along: number) => Math.max(...ground(along));
  const lowest = (along: number) => Math.min(...ground(along));

  // The lowest ground across the foot, so the first block meets the trail on both sides.
  const base = lowest(0);
  const top = surface(footX + up[0] * reach, footZ + up[1] * reach);
  const count = Math.max(1, Math.round((top - base) / maxRiser));
  const riser = (top - base) / count;
  const treads: StepTread[] = [];
  let start = 0;
  for (let index = 0; index < count; index++) {
    const height = (index + 1) * riser;
    let end = start + minTread;
    // A few centimetres of tolerance stop the last tread trailing across a gently easing top.
    while (end < reach && highest(end) < base + height - 0.05) end += sampleStep;
    let bottom = Infinity;
    for (let along = start; along <= end; along += sampleStep) bottom = Math.min(bottom, lowest(along) - base);
    // Blocks reach a little into the ground, but never below the foot: the model's origin.
    treads.push({ start, end, height, bottom: Math.max(0, bottom - 0.3) });
    start = end;
  }
  // The last tread runs a little onto the top.
  const last = treads[treads.length - 1];
  treads[treads.length - 1] = { ...last, end: last.end + 0.4 };
  return { base, length: last.end + 0.4, treads };
}

/** Keeps scatter plants off a flight; its handrails are the only solid part. */
export function flightFootprint({ foot, width, yaw }: TrailFlight, { length }: StepProfile): Collider {
  const half = length / 2;
  return {
    shape: "box", halfX: width / 2 + 0.4, halfZ: half + 0.4, yaw,
    x: foot[0] - Math.sin(yaw) * half, z: foot[1] - Math.cos(yaw) * half,
  };
}

export function withTrailSteps(
  flights: readonly { flight: TrailFlight; profile: StepProfile }[], sampleTerrain: SampleGround,
): SampleGround {
  return (x, z) => {
    const terrain = sampleTerrain(x, z);
    for (const { flight, profile } of flights) {
      const { along, side } = local(flight, x, z);
      if (along < 0 || along > profile.length || Math.abs(side) > flight.width / 2) continue;
      const tread = profile.treads.find(({ end }) => along <= end) ?? profile.treads[profile.treads.length - 1];
      const height = profile.base + tread.height;
      return terrain && terrain.height > height ? terrain : { height, slope: 0 };
    }
    return terrain;
  };
}
