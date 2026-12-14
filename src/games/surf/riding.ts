import type { SetCrest } from "../../world/water/surfBreak";
import type { SurfWater } from "./water";

type Side = -1 | 1;
type BoardPoint = { x: number; z: number };
export type Ride = {
  waveStart: number;
  side: Side;
  /** Position down the face, from the lip (0) to the foot (1). */
  line: number;
  lineSpeed: number;
  speed: number;
  across: number;
  /** How close the board is to the breaking section, from the crest's `pocket`. */
  pocket: number;
};

const highLine = 0.27;
const lowLine = 0.8;
const shallowDepth = 1.15;
const minSteepness = 0.24;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function startRide(crest: SetCrest, point: BoardPoint, heading: number, side: Side, waveSpeed: number): Ride {
  return {
    waveStart: crest.start,
    side,
    line: clamp((crest.z - point.z) / crest.faceWidth, 0, 1),
    lineSpeed: 0,
    speed: Math.max(3, waveSpeed * 1.55),
    across: Math.sin(heading) * waveSpeed,
    pocket: crest.pocket,
  };
}

type RideStep = { end: "whitewater" | "shoulder" | "shallows" } |
  { end: null; ride: Ride; x: number; z: number; heading: number };

export function stepRide(ride: Ride, point: BoardPoint, steer: number, pump: boolean,
  water: Pick<SurfWater, "ground" | "bounds" | "setCrests" | "waveSpeed" | "waveRate">, delta: number): RideStep {
  const { x, z } = point;
  const { waveStart } = ride;
  const crest = water.setCrests(x, z).find((wave) => wave.start === waveStart);
  if (-water.ground(x, z) <= shallowDepth) return { end: "shallows" };
  if (crest?.broken) return { end: "whitewater" };
  // The sea can pass the board while a panel pauses the surfer.
  if (!crest || crest.steep < minSteepness || crest.z < z - 0.6) return { end: "shoulder" };

  const rate = water.waveRate();
  const dt = delta * rate;
  const side = steer === 0 ? ride.side : steer < 0 ? -1 : 1;
  const target = pump ? highLine : lowLine;
  const lineSpeed = ride.lineSpeed + (9 * (target - ride.line) - 5 * ride.lineSpeed) * dt;
  const line = clamp(ride.line + lineSpeed * dt, 0, 1);
  // Turn height loss into board speed. Unweighting on the climb carries some speed into the next drop.
  const heightLoss = lineSpeed * crest.faceWidth * crest.face * 1.6;
  const gravity = 9.81 * heightLoss * (heightLoss >= 0 ? 1.5 : 0.28) / Math.max(ride.speed, 2);
  const drive = 0.33 + 0.66 * crest.steep + 0.67 * crest.pocket;
  const drag = 0.11 * ride.speed + 0.035 * ride.speed ** 2;
  const turnDrag = Math.max(0, -side * ride.across) * 0.55;
  const speed = clamp(ride.speed + (drive + gravity - drag - turnDrag) * dt, 0.8, 9);
  const across = ride.across + clamp(side * speed - ride.across, -12 * dt, 12 * dt);
  const nextX = x + across * dt;
  if (nextX <= water.bounds.x[0] || nextX >= water.bounds.x[1]) return { end: "shoulder" };

  const ahead = water.setCrests(nextX, z).find((wave) => wave.start === waveStart);
  if (!ahead || ahead.steep < minSteepness) return { end: "shoulder" };
  if (ahead.broken) return { end: "whitewater" };
  const gap = line * ahead.faceWidth;
  const nextZ = ahead.z - gap;
  if (nextZ <= water.bounds.z[0] || -water.ground(nextX, nextZ) <= shallowDepth) return { end: "shallows" };

  const downFace = (gap - ride.line * crest.faceWidth) / Math.max(dt, 1e-6);
  const heading = Math.atan2(across, -water.waveSpeed() / rate - downFace);
  return { end: null, x: nextX, z: nextZ, heading, ride: { waveStart, side, line, lineSpeed, speed, across, pocket: ahead.pocket } };
}
