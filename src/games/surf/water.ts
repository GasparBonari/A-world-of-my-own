import type { PointXZ } from "../../world/collision/colliders";

/**
 * The surfer on foot and paddling (9.3). The sea comes from the island's surf break; this module only decides how a
 * body with a board moves through it: walking with the board on the sand, wading slower as the water deepens, lying
 * down once it's deep enough, and paddling with strokes, glide, turning and drift from the water's flow.
 */
export type SurfMode = "carry" | "wade" | "paddle";

export type Surfer = {
  x: number;
  z: number;
  /** The feet's ground on foot, the water's surface on the board. */
  y: number;
  /** Radians, 0 toward +Z, like the island player's facing. */
  heading: number;
  /** Along the heading, m/s. */
  speed: number;
  mode: SurfMode;
  /** Seconds into the current paddle stroke, while stroking. */
  stroke: number;
  /** Has been in the water this session. */
  wet: boolean;
};

/** `steer` is −1 (left) to 1 (right). */
export type SurfInput = { paddle: boolean; steer: number };

export type SurfWater = {
  /** Terrain or seabed height. */
  ground: (x: number, z: number) => number;
  /** The sea surface above sea level, and the water's speed along Z (negative toward the beach). */
  sea: (x: number, z: number) => { lift: number; flow: number };
  /** Moves a walker through the island's solid props, refusing points `allows` rejects. */
  walk: (from: PointXZ, movement: PointXZ, allows: (to: PointXZ) => boolean) => PointXZ;
  /** The water the surfer may use, in world X and Z. */
  bounds: { x: readonly [number, number]; z: readonly [number, number] };
};

const carrySpeed = 2.4;
const walkAcceleration = 6;
const walkDeceleration = 10;
const walkTurn = 3;
/** Wading slows with depth until this depth, never below `wadeFloor` of the walking speed. */
const wadeDrag = 1.1;
const wadeFloor = 0.3;
/** On foot the surfer keeps to the beach and the shallows. */
const maxLand = 2;
/** Still-water depths that change mode, with a gap each way so a passing wave doesn't flicker between them. */
export const modeDepths = { wade: [0.2, 0.3], paddle: [0.55, 0.8] } as const;
/** Each arm pulls for the first part of a half-second stroke. */
export const strokePeriod = 0.5;
const pullShare = 0.45;
const pullAcceleration = 2.6;
const linearDrag = 0.35;
const quadraticDrag = 0.35;
const paddleTurn = [1.5, 0.8] as const;
/** How much of the water's flow carries the board, and a wading body. */
const flowDrift = { paddle: 0.75, wade: 0.3 } as const;
/** Walking back to the boards with this much room ends the session. */
const rackReach = 1.6;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function startSurfer(at: { x: number; y: number; z: number }, heading: number): Surfer {
  return { x: at.x, z: at.z, y: at.y, heading, speed: 0, mode: "carry", stroke: 0, wet: false };
}

/** Water depth over still sea level, so the mode follows the beach rather than each passing wave. */
export const stillDepth = (water: SurfWater, x: number, z: number) => Math.max(0, -water.ground(x, z));

function nextMode(mode: SurfMode, depth: number): SurfMode {
  if (mode === "paddle") return depth < modeDepths.paddle[0] ? "wade" : "paddle";
  if (depth > modeDepths.paddle[1]) return "paddle";
  if (mode === "wade") return depth < modeDepths.wade[0] ? "carry" : "wade";
  return depth > modeDepths.wade[1] ? "wade" : "carry";
}

/** The walking speed at a still-water depth: full on the sand, slower as the water deepens. */
export function wadeSpeed(depth: number) {
  return carrySpeed * Math.max(wadeFloor, 1 - depth / wadeDrag);
}

/** The forward push of one arm's stroke, by seconds into it. */
export const strokePull = (stroke: number) => (stroke % strokePeriod) < strokePeriod * pullShare ? pullAcceleration : 0;

function stepOnFoot(surfer: Surfer, input: SurfInput, water: SurfWater, dt: number): Surfer {
  const depth = stillDepth(water, surfer.x, surfer.z);
  const target = input.paddle ? (surfer.mode === "wade" ? wadeSpeed(depth) : carrySpeed) : 0;
  const rate = target > surfer.speed ? walkAcceleration : walkDeceleration;
  const speed = surfer.speed + clamp(target - surfer.speed, -rate * dt, rate * dt);
  const heading = surfer.heading - input.steer * walkTurn * dt;
  const drift = surfer.mode === "wade" ? water.sea(surfer.x, surfer.z).flow * flowDrift.wade : 0;
  const movement = { x: Math.sin(heading) * speed * dt, z: (Math.cos(heading) * speed + drift) * dt };
  const { bounds } = water;
  const to = water.walk(surfer, movement, ({ x, z }) =>
    water.ground(x, z) <= maxLand && x >= bounds.x[0] && x <= bounds.x[1] && z >= bounds.z[0] && z <= bounds.z[1]);
  const moved = Math.hypot(to.x - surfer.x, to.z - surfer.z - drift * dt);
  return {
    ...surfer,
    x: to.x,
    z: to.z,
    y: water.ground(to.x, to.z),
    heading,
    // A wall or the edge of the beach stops the walk instead of storing speed against it.
    speed: dt > 0 ? Math.min(speed, moved / dt + 0.01) : speed,
  };
}

function stepPaddling(surfer: Surfer, input: SurfInput, water: SurfWater, dt: number): Surfer {
  const stroking = input.paddle || input.steer !== 0;
  const stroke = stroking ? surfer.stroke + dt : 0;
  const thrust = input.paddle ? strokePull(surfer.stroke) : 0;
  const drag = linearDrag * surfer.speed + quadraticDrag * surfer.speed * Math.abs(surfer.speed);
  const speed = Math.max(0, surfer.speed + (thrust - drag) * dt);
  const turnRate = paddleTurn[0] + (paddleTurn[1] - paddleTurn[0]) * clamp(speed / 1.6, 0, 1);
  const heading = surfer.heading - input.steer * turnRate * dt;
  const { flow } = water.sea(surfer.x, surfer.z);
  const { bounds } = water;
  const x = clamp(surfer.x + Math.sin(heading) * speed * dt, bounds.x[0], bounds.x[1]);
  const z = clamp(surfer.z + (Math.cos(heading) * speed + flow * flowDrift.paddle) * dt, bounds.z[0], bounds.z[1]);
  return { ...surfer, x, z, y: water.sea(x, z).lift, heading, speed, stroke };
}

/** Advances the surfer by `delta` seconds, in steps short enough for the stroke rhythm. */
export function stepSurfer(surfer: Surfer, input: SurfInput, water: SurfWater, delta: number): Surfer {
  let next = surfer;
  let remaining = Math.min(Math.max(0, delta), 0.1);
  while (remaining > 1e-6) {
    const dt = Math.min(remaining, 1 / 60);
    remaining -= dt;
    const moved = next.mode === "paddle" ? stepPaddling(next, input, water, dt) : stepOnFoot(next, input, water, dt);
    const mode = nextMode(next.mode, stillDepth(water, moved.x, moved.z));
    next = mode === moved.mode ? moved : changeMode(moved, mode, water);
  }
  return next;
}

function changeMode(surfer: Surfer, mode: SurfMode, water: SurfWater): Surfer {
  const depth = stillDepth(water, surfer.x, surfer.z);
  if (mode === "paddle") return { ...surfer, mode, wet: true, stroke: 0, y: water.sea(surfer.x, surfer.z).lift };
  return {
    ...surfer,
    mode,
    wet: surfer.wet || mode === "wade",
    speed: Math.min(surfer.speed, mode === "wade" ? wadeSpeed(depth) : carrySpeed),
    y: water.ground(surfer.x, surfer.z),
  };
}

/** True once the surfer has been in the water and walks the board back to where they took it. */
export function backAtRack(surfer: Surfer, rack: PointXZ) {
  return surfer.wet && surfer.mode === "carry" && Math.hypot(surfer.x - rack.x, surfer.z - rack.z) <= rackReach;
}
