import type { SetCrest } from "../../world/water/surfBreak";

const approachDistance = 7;
/** Board speed the face needs to lift the tail. A few strokes from a sit reach it. */
const minimumPaddleSpeed = 0.5;
/** Below this crest speed the sea is slowed for reduced motion, and a paddler would outrun every wave. */
const slowSea = 1;
/** Paddling with a set this close, the board takes the wave's pace instead of its own. */
const pullDistance = 5;
/** Ahead of the window a paddler can't outrun the crest: the face has to reach the tail before it lifts it. */
const closingPace = 0.8;
const takeoffGap = [0.45, 2.8] as const;
/** Shoreward pace, as a share of the crest's, that keeps the board on the face through the pop-up. */
const catchPace = 0.65;
/** The paddle cue gives about two seconds of warning at full sea speed. */
const paddleCueDistance = 5;
export const popUpDuration = 8 / 12;
/** Where the pop-up leaves the board on the face at most, in metres ahead of the crest, high enough to drop. */
export const popUpGap = 2.2;

export function facesShore(heading: number) {
  return Math.cos(heading) <= -0.82;
}

export function approachingSet(crests: readonly SetCrest[], z: number) {
  return crests.find((crest) => crest.height >= 1 && crest.z - z >= -1.25 && crest.z - z <= approachDistance);
}

/** A set wave close enough to paddle for, and not yet past the point where the board could still get onto it. */
export function worthPaddling(crest: SetCrest, z: number) {
  const gap = crest.z - z;
  return !crest.broken && gap > takeoffGap[0] && gap <= paddleCueDistance;
}

/** Once the face lifts the tail, the set carries the board nearly as fast as the crest. */
export function paddleIntoWave(speed: number, boardSpeed: number, waveSpeed: number, crest: SetCrest, z: number) {
  const gap = crest.z - z;
  if (boardSpeed < minimumPaddleSpeed || crest.broken || gap > pullDistance || gap < takeoffGap[0]) return speed;
  const approach = Math.min(1, crest.face * 4);
  // Keep the crest able to reach the board while the sea is slowed for reduced motion.
  if (waveSpeed < slowSea) return waveSpeed * (0.38 + 0.4 * approach);
  if (gap > takeoffGap[1]) return Math.min(speed, closingPace * waveSpeed);
  return Math.max(speed, waveSpeed * (0.78 + 0.14 * approach) * approach);
}

export function takeoffWindow(crest: SetCrest | undefined, z: number, heading: number, speed: number, pace: number, waveSpeed: number) {
  if (!crest || !facesShore(heading)) return "miss";
  const gap = crest.z - z;
  if (gap < takeoffGap[0] || (crest.broken && gap < 1.2)) return "over-falls";
  if (crest.broken || gap > takeoffGap[1] || crest.steep < 0.25 || crest.face < 0.2) return "miss";
  return speed >= minimumPaddleSpeed && pace >= catchPace * waveSpeed ? "catch" : "nose-dive";
}
