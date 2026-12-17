import type { ScoreEvent } from "../core/scoring";
import type { Ride } from "./riding";

/**
 * Points for one ridden wave *(tune)*. Length, speed and the pocket accrue as the board moves.
 * Turns and cutbacks are tricks, so the core's combo multiplies them.
 */
export const wavePoints = {
  /** Per metre ridden. */
  metre: 2,
  /** Per second for each m/s above cruising speed. */
  speed: 5,
  /** Per second right beside the breaking section. */
  pocket: 20,
  /** Climbing from the bottom of the face back to the lip. */
  topTurn: 30,
  /** Reversing away from the breaking section. */
  turn: 40,
  /** Reversing back toward the breaking section. */
  cutback: 80,
} as const;

const cruise = 4;
/** Speed across the face that commits the board to a direction. */
const commitSpeed = 1.5;
/** Below this the board is stalling rather than turning. */
const turnSpeed = 2.5;
/** Positions on the face, from the lip (0) to the foot (1), that count as its bottom and its top. */
const bottomLine = 0.62;
const topLine = 0.4;
/** Pocket values below this earn nothing. */
const pocketFloor = 0.3;
/** Wave seconds without a turn that break the combo. */
export const comboWindow = 3;

export type WaveProgress = {
  /** Points accrued on the face, awarded with the next trick or as the wave ends. */
  pending: number;
  /** The board's committed direction along X, 0 until it first crosses the face. */
  direction: -1 | 0 | 1;
  /** Has reached the bottom of the face since the last top turn. */
  bottom: boolean;
  sinceTurn: number;
  combo: boolean;
};

export type WaveStep = {
  ride: Ride;
  x: number;
  /** Distance the board moved in this step. */
  metres: number;
  /** Wave time, so reduced motion's slower sea scores the same ride the same way. */
  seconds: number;
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function startWave(ride: Ride): WaveProgress {
  return { pending: 0, direction: 0, bottom: ride.line >= bottomLine, sinceTurn: 0, combo: false };
}

/** Advances a wave's score and returns the events to send to the session, which stay few: one batch per turn. */
export function scoreWave(progress: WaveProgress, { ride, x, metres, seconds }: WaveStep, peakX: number) {
  const valid = (value: number) => Number.isFinite(value) && value > 0 ? value : 0;
  const dt = valid(seconds);
  let pending = progress.pending + wavePoints.metre * valid(metres)
    + wavePoints.speed * Math.max(0, ride.speed - cruise) * dt
    + wavePoints.pocket * clamp01((ride.pocket - pocketFloor) / (1 - pocketFloor)) * dt;
  let { direction, bottom, sinceTurn, combo } = progress;
  sinceTurn += dt;

  const tricks: number[] = [];
  const moving = Math.abs(ride.across) >= commitSpeed ? Math.sign(ride.across) as -1 | 1 : 0;
  if (moving && moving !== direction) {
    // The breaking section trails the board back toward the peak.
    if (direction && ride.speed >= turnSpeed) tricks.push(moving === Math.sign(peakX - x) ? wavePoints.cutback : wavePoints.turn);
    direction = moving;
  }
  if (ride.line >= bottomLine) bottom = true;
  else if (bottom && ride.line <= topLine) {
    bottom = false;
    if (ride.speed >= turnSpeed) tricks.push(wavePoints.topTurn);
  }

  const events: ScoreEvent[] = [];
  if (tricks.length) {
    const whole = Math.floor(pending);
    if (whole > 0) events.push({ type: "points", points: whole });
    pending -= whole;
    for (const points of tricks) events.push({ type: "trick", points });
    sinceTurn = 0;
    combo = true;
  } else if (combo && sinceTurn >= comboWindow) {
    events.push({ type: "breakCombo" });
    combo = false;
  }
  return { progress: { pending, direction, bottom, sinceTurn, combo }, events };
}

/** The points still owed as the ride ends, however it ends: a wipeout keeps what the wave earned. */
export function finishWave(progress: WaveProgress): ScoreEvent[] {
  const points = Math.round(progress.pending);
  return points > 0 ? [{ type: "points", points }] : [];
}
