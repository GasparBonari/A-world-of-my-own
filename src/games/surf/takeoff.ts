import type { SetCrest } from "../../world/water/surfBreak";

const approachDistance = 7;
const minimumPaddleSpeed = 1;
const takeoffGap = [0.45, 2.2] as const;
export const takeoffPaddleDistance = 3.2;
export const popUpDuration = 8 / 12;

export function facesShore(heading: number) {
  return Math.cos(heading) <= -0.82;
}

export function approachingSet(crests: readonly SetCrest[], z: number) {
  return crests.find((crest) => crest.height >= 1 && crest.z - z >= -1.25 && crest.z - z <= approachDistance);
}

/** Once the face lifts the tail, the set carries the board nearly as fast as the crest. */
export function paddleIntoWave(speed: number, boardSpeed: number, waveSpeed: number, crest: SetCrest, z: number) {
  if (boardSpeed < minimumPaddleSpeed || crest.broken || crest.z - z > 4 || crest.z - z < takeoffGap[0]) return speed;
  const approach = Math.min(1, crest.face * 3);
  const target = waveSpeed * (0.78 + 0.14 * approach);
  // Keep the crest able to reach the board while the sea is slowed for reduced motion.
  return waveSpeed < minimumPaddleSpeed ? waveSpeed * (0.38 + 0.4 * approach) : Math.max(speed, target * approach);
}

export function takeoffWindow(crest: SetCrest | undefined, z: number, heading: number, speed: number, pace: number, waveSpeed: number) {
  if (!crest || !facesShore(heading)) return "miss";
  const gap = crest.z - z;
  if (gap < takeoffGap[0] || (crest.broken && gap < 1.2)) return "over-falls";
  if (crest.broken || gap > takeoffGap[1] || crest.steep < 0.35 || crest.face < 0.2) return "miss";
  return speed >= minimumPaddleSpeed && pace >= 0.75 * waveSpeed ? "catch" : "nose-dive";
}
