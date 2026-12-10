import type { HeightField } from "../terrain/heightField";

/** Footsteps (7d.8): dust kicked up running on grass, and prints left on the beach at any pace. */
export type Ground = "sand" | "grass";
export type Foothold = { ground: Ground; y: number; normal: { x: number; y: number; z: number } };
export type Mark = Foothold & { x: number; z: number; yaw: number; born: number };
export type Footing = (x: number, z: number, feet: number) => Foothold | null;

export const footprints = 12;
export const dustPuffs = 4;
export const printLife = 2;
export const puffLife = 0.5;
// Metres between footfalls, and from the path's centre to each foot.
const stride = { walk: 0.9, run: 1.3 };
const footGap = 0.11;

/**
 * The ground underfoot as the terrain shader paints it (worldMaterial.glsl.ts): beach sand, or grass and earth inland.
 * Rock, snow, water, floors and steps raise nothing.
 */
export function footholdAt(field: HeightField, beach: readonly [number, number],
  water: (x: number, z: number) => number | undefined, x: number, z: number, feet: number): Foothold | null {
  const y = field.surfaceHeightAt(x, z);
  const normal = field.normalAt(x, z);
  if (Math.abs(feet - y) > 0.3 || y < 0.2 || (water(x, z) ?? y) > y) return null;
  const t = Math.min(1, Math.max(0, (z / Math.max(Math.hypot(x, z), 1) - beach[0]) / (beach[1] - beach[0])));
  const south = t * t * (3 - 2 * t);
  if (south > 0.55 && y < 3.3 && normal.y > 0.87) return { ground: "sand", y, normal };
  return normal.y < 0.84 || y >= 12 || (south < 0.7 && y < 1.2) ? null : { ground: "grass", y, normal };
}

export function createFootsteps() {
  return { prints: [] as Mark[], puffs: [] as Mark[], from: null as { x: number; z: number } | null, walked: 0, count: 0 };
}
export type Footsteps = ReturnType<typeof createFootsteps>;

/** Lays a footfall every stride the player walks or runs since the last ambient frame. */
export function stepFootsteps(steps: Footsteps, time: number,
  { position: { x, y, z }, state }: { position: { x: number; y: number; z: number }; state: string }, footing: Footing) {
  const gait = state === "run" || state === "walk" ? state : null;
  const from = steps.from;
  steps.from = gait && { x, z };
  if (!gait || !from) return;
  const dx = x - from.x;
  const dz = z - from.z;
  const length = Math.hypot(dx, dz);
  // A longer move is a jump to a new place, not a walk.
  if (length > 3) return void (steps.walked = 0);
  const yaw = Math.atan2(dx, dz);
  steps.walked += length;
  while (steps.walked >= stride[gait]) {
    steps.walked -= stride[gait];
    const back = Math.min(1, steps.walked / length);
    const side = steps.count++ % 2 ? footGap : -footGap;
    const footX = x - dx * back + Math.cos(yaw) * side;
    const footZ = z - dz * back - Math.sin(yaw) * side;
    const hold = footing(footX, footZ, y);
    if (!hold) continue;
    const mark = { ...hold, x: footX, z: footZ, yaw, born: time };
    if (hold.ground === "sand") steps.prints[steps.count % footprints] = mark;
    else if (gait === "run") steps.puffs[steps.count % dustPuffs] = mark;
  }
}

export function clearFootsteps(steps: Footsteps) {
  Object.assign(steps, createFootsteps());
}

/** A print stays whole for a second, then dithers away by its second. */
export function printOpacity(mark: Mark | undefined, time: number) {
  return mark ? Math.min(1, Math.max(0, printLife - (time - mark.born))) : 0;
}

/** A dust puff rises behind the foot, swelling and thinning. */
export function samplePuff(mark: Mark | undefined, time: number) {
  const age = mark ? (time - mark.born) / puffLife : 1;
  if (!mark || age >= 1) return null;
  return {
    x: mark.x - Math.sin(mark.yaw) * 0.3 * age, y: mark.y + 0.1 + 0.3 * age, z: mark.z - Math.cos(mark.yaw) * 0.3 * age,
    size: 0.3 + 0.3 * age, opacity: 1 - age,
  };
}
