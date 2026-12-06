import type { SampleGround } from "../player/controller";
import { headlandStepsFoot, islandDef } from "../terrain/islandDef";

type Surface = (x: number, z: number) => number;

/** A tread `start`–`end` metres up the flight, `height` above the foot, its block reaching down to `bottom`. */
export type StepTread = { start: number; end: number; height: number; bottom: number };
export type StepProfile = { base: number; length: number; treads: readonly StepTread[] };

const knoll = islandDef.flattenZones.find(({ id }) => id === "lighthouse");
if (!knoll) throw new Error("The island needs the lighthouse flatten zone.");
const [footX, footZ] = headlandStepsFoot;
const toTop = Math.hypot(knoll.center[0] - footX, knoll.center[1] - footZ);
/** Unit vector up the flight, toward the knoll centre, and the one to its right. */
const up = [(knoll.center[0] - footX) / toTop, (knoll.center[1] - footZ) / toTop] as const;
const across = [-up[1], up[0]] as const;

export const headlandSteps = {
  foot: headlandStepsFoot,
  width: 2,
  /** Rotation about Y that turns the model's −Z (up the flight) toward the knoll. */
  yaw: Math.atan2(-up[0], -up[1]),
  // Stays under the player's 0.2 m step-up limit.
  maxRiser: 0.18,
  top: knoll.height,
} as const;

const sampleStep = 0.02;
const minTread = 0.22;

function local(x: number, z: number) {
  const dx = x - footX;
  const dz = z - footZ;
  return { along: dx * up[0] + dz * up[1], side: dx * across[0] + dz * across[1] };
}

/**
 * Treads climbing the knoll from the trail. Each tread starts where the ground has risen one riser and sits one
 * riser above that, so the ground stays below every tread across the flight's width.
 */
export function headlandStepProfile(surface: Surface): StepProfile {
  const { width, maxRiser, top } = headlandSteps;
  const offsets = [-0.5, -0.25, 0, 0.25, 0.5].map((fraction) => fraction * width);
  const ground = (along: number) => offsets.map((side) => surface(
    footX + up[0] * along + across[0] * side, footZ + up[1] * along + across[1] * side,
  ));
  const highest = (along: number) => Math.max(...ground(along));
  const lowest = (along: number) => Math.min(...ground(along));

  // The lowest ground across the foot, so the first block meets the trail on both sides.
  const base = lowest(0);
  const count = Math.max(1, Math.round((top - base) / maxRiser));
  const riser = (top - base) / count;
  const treads: StepTread[] = [];
  let start = 0;
  for (let index = 0; index < count; index++) {
    const height = (index + 1) * riser;
    let end = start + minTread;
    // A few centimetres of tolerance stop the last tread trailing across the knoll's gently easing top.
    while (end < toTop && highest(end) < base + height - 0.05) end += sampleStep;
    let bottom = Infinity;
    for (let along = start; along <= end; along += sampleStep) bottom = Math.min(bottom, lowest(along) - base);
    // Blocks reach a little into the ground, but never below the foot: the model's origin.
    treads.push({ start, end, height, bottom: Math.max(0, bottom - 0.3) });
    start = end;
  }
  // The last tread runs a little onto the knoll top.
  const last = treads[treads.length - 1];
  treads[treads.length - 1] = { ...last, end: last.end + 0.4 };
  return { base, length: last.end + 0.4, treads };
}

export function withHeadlandSteps(profile: StepProfile, sampleTerrain: SampleGround): SampleGround {
  const halfWidth = headlandSteps.width / 2;
  return (x, z) => {
    const terrain = sampleTerrain(x, z);
    const { along, side } = local(x, z);
    if (along < 0 || along > profile.length || Math.abs(side) > halfWidth) return terrain;
    const tread = profile.treads.find(({ end }) => along <= end) ?? profile.treads[profile.treads.length - 1];
    const height = profile.base + tread.height;
    return terrain && terrain.height > height ? terrain : { height, slope: 0 };
  };
}
