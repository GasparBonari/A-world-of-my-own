import type { PointXZ } from "../../world/collision/colliders";
import type { SetCrest, SurfBreakDef, SurfPoint } from "../../world/water/surfBreak";
import { startRide, stepRide, type Ride } from "./riding";
import { approachingSet, facesShore, paddleIntoWave, popUpDuration, popUpGap, takeoffWindow, worthPaddling } from "./takeoff";

/**
 * Carries the surfer from the beach through the ride. The island supplies the wave
 * height, shoreward flow and strength of the whitewater front.
 */
export type SurfMode = "carry" | "wade" | "paddle" | "sit" | "takeoff" | "ride" | "wipeout";

type Takeoff = { start: number; gap: number; elapsed: number; side: Ride["side"] };
type Fall = "over-falls" | "nose-dive" | "whitewater";
type SurfCue = "turn" | "wait" | "paddle" | "pop" | "miss" | "ride" | "wipeout" | Fall;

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
  diveTime: number | null;
  diveHeld: boolean;
  paddleHeld: boolean;
  /** Seconds the paddle's pull on an approaching wave lasts after the last stroke. */
  glide: number;
  popHeld: boolean;
  bore: "clear" | "hit" | "under";
  lastBore: number | null;
  wash: number;
  inLineup: boolean;
  takeoff: Takeoff | null;
  ride: Ride | null;
  fall: Fall | null;
  missTime: number;
  cue: SurfCue | null;
};

/** `steer` is −1 (left) to 1 (right). `run` speeds up the walk on the sand. */
export type SurfInput = { paddle: boolean; steer: number; dive?: boolean; pop?: boolean; run?: boolean };

export type SurfWater = {
  /** Terrain or seabed height. */
  ground: (x: number, z: number) => number;
  /** Surface height, speed along Z (negative toward shore), and the strength of the front. */
  sea: (x: number, z: number) => Pick<SurfPoint, "lift" | "flow" | "bore" | "boreStart">;
  setCrests: (x: number, z: number) => readonly SetCrest[];
  waveSpeed: () => number;
  waveRate: () => number;
  /** Moves a walker through the island's solid props, refusing points `allows` rejects. */
  walk: (from: PointXZ, movement: PointXZ, allows: (to: PointXZ) => boolean) => PointXZ;
  /** The water the surfer may use, in world X and Z. */
  bounds: { x: readonly [number, number]; z: readonly [number, number] };
  lineup: SurfBreakDef["lineup"];
  peakX: number;
};

export const carrySpeed = 2.4;
/** Running with the board under the arm, on the sand only: water slows a wader whatever they try. */
export const carryRunSpeed = 4.4;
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
const pullAcceleration = 3.8;
const linearDrag = 0.35;
const quadraticDrag = 0.35;
const paddleTurn = [1.5, 0.8] as const;
const sitTurn = 2.1;
/** How much of the water's flow carries the board, and a wading body. */
const flowDrift = { paddle: 0.75, wade: 0.3 } as const;
/** Walking back to the boards with this much room ends the session. */
const rackReach = 1.6;
/** Time to tuck under the board, then time remaining before the surfer has to surface. */
export const diveWindow = [0.35, 1.2] as const;
export const diveDuration = 1.65;
export const wipeoutDuration = 1.25;
const washDuration = 0.7;
const wipeoutBore = 1.45;
const missDuration = 1.4;
/** Long enough to move a thumb from Paddle to Pop up on touch without losing the wave. */
const glideDuration = 0.5;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function startSurfer(at: { x: number; y: number; z: number }, heading: number): Surfer {
  return {
    x: at.x, y: at.y, z: at.z, heading, speed: 0, mode: "carry", stroke: 0, wet: false,
    diveTime: null, diveHeld: false, paddleHeld: false, popHeld: false, glide: 0,
    bore: "clear", lastBore: null, wash: 0, inLineup: false,
    takeoff: null, ride: null, fall: null, missTime: 0, cue: null,
  };
}

/** Water depth over still sea level, so the mode follows the beach rather than each passing wave. */
export const stillDepth = (water: SurfWater, x: number, z: number) => Math.max(0, -water.ground(x, z));

function nextMode(mode: SurfMode, depth: number): SurfMode {
  if (mode !== "carry" && mode !== "wade") return depth < modeDepths.paddle[0] ? "wade" : mode;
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
  const target = !input.paddle ? 0 : surfer.mode === "wade" ? wadeSpeed(depth) : input.run ? carryRunSpeed : carrySpeed;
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
  const { flow, bore: force, boreStart } = water.sea(surfer.x, surfer.z);
  let { mode, diveTime, speed, bore, lastBore, fall } = surfer;
  let wash = Math.max(0, surfer.wash - dt);
  let missTime = Math.max(0, surfer.missTime - dt);
  if (mode === "wipeout" && wash === 0) {
    mode = "paddle";
    fall = null;
  }
  if (mode === "sit" && input.paddle && !surfer.paddleHeld) mode = "paddle";

  if (diveTime !== null) {
    diveTime += dt;
    if (diveTime >= diveDuration) diveTime = null;
  } else if (input.dive && !surfer.diveHeld && mode === "paddle" && wash === 0 &&
    stillDepth(water, surfer.x, surfer.z) >= modeDepths.paddle[1]) {
    diveTime = 0;
  }

  if (boreStart === null) bore = "clear";
  else if (boreStart !== lastBore) {
    // A hard push can put the surfer back in front of this same wave.
    lastBore = boreStart;
    if (input.dive && diveTime !== null && diveTime >= diveWindow[0] && diveTime <= diveWindow[1]) {
      bore = "under";
      speed *= 0.9;
    } else {
      bore = "hit";
      diveTime = null;
      if (force >= wipeoutBore) mode = "wipeout";
      wash = mode === "wipeout" ? wipeoutDuration : washDuration;
      speed *= mode === "wipeout" ? 0 : 0.35;
    }
  }

  const canStroke = mode === "paddle" && diveTime === null && wash === 0;
  const stroking = canStroke && (input.paddle || input.steer !== 0);
  const stroke = stroking ? surfer.stroke + dt : 0;
  const thrust = canStroke && input.paddle ? strokePull(stroke) : 0;
  const drag = linearDrag * speed + quadraticDrag * speed * speed;
  // A tucked board glides under the crest with most of its momentum.
  speed = Math.max(0, speed + (thrust - drag * (diveTime === null ? 1 : 0.2)) * dt);
  if (mode === "sit") speed *= Math.exp(-4 * dt);
  const turnRate = paddleTurn[0] + (paddleTurn[1] - paddleTurn[0]) * clamp(speed / 1.6, 0, 1);
  const heading = surfer.heading - input.steer * (mode === "sit" ? sitTurn : canStroke ? turnRate : 0) * dt;
  const drift = bore === "under" ? flow * 0.1 : flow * flowDrift.paddle;
  const push = wash > 0 ? 2 * wash / (mode === "wipeout" ? wipeoutDuration : washDuration) : 0;
  const shoreward = facesShore(heading);
  const wave = shoreward && wash === 0 && diveTime === null
    ? approachingSet(water.setCrests(surfer.x, surfer.z), surfer.z) : undefined;
  const waveSpeed = water.waveSpeed();
  let pace = -Math.cos(heading) * speed - drift * (mode === "sit" ? 0.3 : 1);
  const glide = canStroke && input.paddle ? glideDuration : Math.max(0, surfer.glide - dt);
  if (wave && canStroke && glide > 0) {
    pace = paddleIntoWave(pace, speed, waveSpeed, wave, surfer.z);
  }
  const attempt = takeoffWindow(wave, surfer.z, heading, speed, pace, waveSpeed);
  if (input.pop && !surfer.popHeld && (canStroke || mode === "sit")) {
    if (wave && attempt === "catch") {
      const side = (input.steer || surfer.x - water.peakX) < 0 ? -1 : 1;
      return {
        ...surfer, mode: "takeoff", heading, speed: waveSpeed, diveTime: null, wash: 0, missTime: 0, cue: null,
        takeoff: { start: wave.start, gap: wave.z - surfer.z, elapsed: 0, side },
      };
    }
    if (wave && (attempt === "over-falls" || attempt === "nose-dive")) {
      return fallFromWave({ ...surfer, heading }, wave.start, attempt);
    }
    missTime = missDuration;
  }
  const { bounds } = water;
  const x = clamp(surfer.x + Math.sin(heading) * speed * dt, bounds.x[0], bounds.x[1]);
  const z = clamp(surfer.z - (pace + push) * dt, bounds.z[0], bounds.z[1]);
  const { center, radius } = water.lineup;
  const distanceSq = (x - center[0]) ** 2 + (z - center[1]) ** 2;
  if (distanceSq <= radius ** 2 && canStroke &&
    (!surfer.inLineup || (!input.paddle && !input.steer && speed < 0.25))) mode = "sit";
  // A little drift past the edge still leaves room to paddle away without immediately sitting again.
  const inLineup = mode === "sit" || (surfer.inLineup && distanceSq <= (radius + 1) ** 2);
  let cue: SurfCue | null = null;
  if (mode === "wipeout") cue = fall ?? "wipeout";
  // An early press never hides the window that opens after it.
  else if (attempt === "catch") cue = "pop";
  else if (missTime > 0) cue = "miss";
  else if (wave && worthPaddling(wave, z)) cue = "paddle";
  else if (mode === "sit") cue = shoreward ? "wait" : "turn";
  return {
    ...surfer, x, z, y: water.sea(x, z).lift, heading, speed, stroke, mode,
    diveTime, wash, bore, lastBore, inLineup, fall, missTime, cue, glide,
  };
}

function fallFromWave(surfer: Surfer, waveStart: number, fall: Fall): Surfer {
  return {
    ...surfer, mode: "wipeout", speed: 0, wash: wipeoutDuration, lastBore: waveStart,
    bore: "hit", diveTime: null, takeoff: null, ride: null, fall, missTime: 0, cue: fall,
  };
}

function stepTakeoff(surfer: Surfer, takeoff: Takeoff, steer: number, water: SurfWater, dt: number): Surfer {
  const crest = water.setCrests(surfer.x, surfer.z).find((wave) => wave.start === takeoff.start);
  const elapsed = takeoff.elapsed + dt;
  const speed = water.waveSpeed();
  // A board caught far out rides up the face during the pop-up, so the ride starts with a drop. It still moves
  // shoreward at half the crest's pace or more.
  const gap = Math.max(Math.min(takeoff.gap, popUpGap), takeoff.gap - 0.5 * speed * dt);
  const target = crest ? crest.z - gap : surfer.z;
  if (!crest || crest.broken || surfer.z - target > 1.5) return fallFromWave(surfer, takeoff.start, "over-falls");
  const z = clamp(target, surfer.z - speed * dt, surfer.z);
  const x = clamp(surfer.x + Math.tan(surfer.heading) * (z - surfer.z), ...water.bounds.x);
  const next = { ...surfer, x, z, speed, y: water.sea(x, z).lift };
  const side = steer === 0 ? takeoff.side : steer < 0 ? -1 : 1;
  if (elapsed < popUpDuration) return { ...next, takeoff: { ...takeoff, gap, elapsed, side } };
  return {
    ...next, mode: "ride", takeoff: null, cue: "ride",
    ride: startRide(crest, next, surfer.heading, side, speed / water.waveRate()),
  };
}

function stepRiding(surfer: Surfer, ride: Ride, input: SurfInput, water: SurfWater, dt: number): Surfer {
  const result = stepRide(ride, surfer, input.steer, input.paddle, water, dt);
  if (result.end === "whitewater") return fallFromWave(surfer, ride.waveStart, "whitewater");
  if (result.end) return { ...surfer, mode: "paddle", ride: null, speed: 0.8, stroke: 0, cue: null };
  const { x, z, heading } = result;
  return { ...surfer, x, z, heading, y: water.sea(x, z).lift, speed: result.ride.speed, ride: result.ride };
}

/** Advances the surfer by `delta` seconds, in steps short enough for the stroke rhythm. */
export function stepSurfer(surfer: Surfer, input: SurfInput, water: SurfWater, delta: number): Surfer {
  let next = surfer;
  let remaining = Math.min(Math.max(0, delta), 0.1);
  while (remaining > 1e-6) {
    const dt = Math.min(remaining, 1 / 60);
    remaining -= dt;
    const onFoot = next.mode === "carry" || next.mode === "wade";
    const moved = onFoot ? stepOnFoot(next, input, water, dt)
      : next.takeoff ? stepTakeoff(next, next.takeoff, input.steer, water, dt)
      : next.ride ? stepRiding(next, next.ride, input, water, dt)
      : stepPaddling(next, input, water, dt);
    const mode = nextMode(moved.mode, stillDepth(water, moved.x, moved.z));
    next = {
      ...(mode === moved.mode ? moved : changeMode(moved, mode, water)),
      diveHeld: Boolean(input.dive), paddleHeld: input.paddle, popHeld: Boolean(input.pop),
    };
  }
  return next;
}

function changeMode(surfer: Surfer, mode: SurfMode, water: SurfWater): Surfer {
  const depth = stillDepth(water, surfer.x, surfer.z);
  if (mode === "paddle") return { ...surfer, mode, wet: true, stroke: 0, y: water.sea(surfer.x, surfer.z).lift };
  return {
    ...surfer, diveTime: null, wash: 0, bore: "clear", inLineup: false, takeoff: null, ride: null, fall: null, missTime: 0, cue: null,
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
