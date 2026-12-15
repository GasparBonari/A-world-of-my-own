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
  /** Wave seconds left of a rebound off the foam: pushed by the whitewater and free to run along the curl's edge. */
  rebound: number;
  /** Wave seconds the board has spent in broken water without getting back out onto the face. */
  foam: number;
};

const highLine = 0.27;
const lowLine = 0.8;
const shallowDepth = 1.15;
const minSteepness = 0.24;
/**
 * Wave seconds the board can spend in the curl's foam before the whitewater has it. A cutback into the section
 * rebounds off it instead of ending the ride, while a board the section overruns stays in the foam and goes down.
 */
const foamGrace = 0.5;
/** A board meeting the foam bounces off it, keeping this much speed and this much of its speed across the face. */
const bounceKeeps = { speed: 0.9, across: 0.85 } as const;
/** Metres along the wave past the board that must also be broken for the board to be in the whitewater, not on the curl's edge. */
const curlEdge = 0.5;
/** How long a rebound lasts: the whitewater pushes the board and it may run along the curl's edge. */
const reboundSeconds = 1.2;
/** The first part of a rebound carries the board away from the section whatever the rider steers. */
const reboundCarry = 0.5;
/** The whitewater shoves a rebounding board along the wave, m/s². */
const foamPush = 6;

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
    rebound: 0,
    foam: 0,
  };
}

type RideStep = { end: "whitewater" | "shoulder" | "shallows" } |
  { end: null; ride: Ride; x: number; z: number; heading: number };

export function stepRide(ride: Ride, point: BoardPoint, steer: number, pump: boolean,
  water: Pick<SurfWater, "ground" | "bounds" | "setCrests" | "waveSpeed" | "waveRate" | "peakX">, delta: number): RideStep {
  const { x, z } = point;
  const { waveStart } = ride;
  const crest = water.setCrests(x, z).find((wave) => wave.start === waveStart);
  if (-water.ground(x, z) <= shallowDepth) return { end: "shallows" };
  // The sea can pass the board while a panel pauses the surfer.
  if (!crest || crest.steep < minSteepness || crest.z < z - 0.6) return { end: "shoulder" };

  const rate = water.waveRate();
  const dt = delta * rate;
  // In the curl's foam the board rebounds back along the wave, away from the section, whatever the rider steers.
  const foam = crest.broken;
  const away = x < water.peakX ? -1 : 1;
  const bounce = foam && ride.across * away < 0;
  // Only a cutback into the section rebounds: a board the section overruns from behind goes down at once. While
  // rebounding, running along the curl's leading edge with clean water just ahead is riding the pocket, and only
  // staying deeper in the foam than the grace allows ends the ride.
  const rebounding = bounce || ride.rebound > 0;
  const edge = foam && rebounding ? water.setCrests(x + away * curlEdge, z).find((wave) => wave.start === waveStart) : undefined;
  const deep = foam && (edge?.broken ?? true);
  const foamTime = deep ? ride.foam + dt : 0;
  if ((foam && !rebounding) || foamTime > foamGrace) return { end: "whitewater" };
  const entry = bounce
    ? { ...ride, speed: ride.speed * bounceKeeps.speed, across: -ride.across * bounceKeeps.across, rebound: reboundSeconds }
    : ride;
  const reboundLeft = Math.max(0, entry.rebound - dt);
  const carried = entry.rebound > reboundSeconds - reboundCarry;
  const side = deep || carried ? away : steer === 0 ? ride.side : steer < 0 ? -1 : 1;
  const target = pump ? highLine : lowLine;
  const lineSpeed = ride.lineSpeed + (9 * (target - ride.line) - 5 * ride.lineSpeed) * dt;
  const line = clamp(ride.line + lineSpeed * dt, 0, 1);
  // Turn height loss into board speed. Unweighting on the climb carries some speed into the next drop.
  const heightLoss = lineSpeed * crest.faceWidth * crest.face * 1.6;
  const gravity = 9.81 * heightLoss * (heightLoss >= 0 ? 1.5 : 0.28) / Math.max(entry.speed, 2);
  const drive = 0.33 + 0.66 * crest.steep + 0.67 * crest.pocket + (foam && entry.rebound > 0 ? foamPush : 0);
  const drag = 0.11 * entry.speed + 0.035 * entry.speed ** 2;
  const turnDrag = Math.max(0, -side * entry.across) * 0.55;
  const speed = clamp(entry.speed + (drive + gravity - drag - turnDrag) * dt, 0.8, 9);
  const across = entry.across + clamp(side * speed - entry.across, -12 * dt, 12 * dt);
  const nextX = x + across * dt;
  if (nextX <= water.bounds.x[0] || nextX >= water.bounds.x[1]) return { end: "shoulder" };

  const ahead = water.setCrests(nextX, z).find((wave) => wave.start === waveStart);
  if (!ahead || ahead.steep < minSteepness) return { end: "shoulder" };
  const gap = line * ahead.faceWidth;
  const nextZ = ahead.z - gap;
  if (nextZ <= water.bounds.z[0] || -water.ground(nextX, nextZ) <= shallowDepth) return { end: "shallows" };

  const downFace = (gap - ride.line * crest.faceWidth) / Math.max(dt, 1e-6);
  const heading = Math.atan2(across, -water.waveSpeed() / rate - downFace);
  return { end: null, x: nextX, z: nextZ, heading, ride: { waveStart, side, line, lineSpeed, speed, across, pocket: ahead.pocket, rebound: reboundLeft, foam: foamTime } };
}
