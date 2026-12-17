import type { SetCrest } from "../../world/water/surfBreak";
import type { PuffSeed } from "../core/spray";
import { wipeoutDuration, type Surfer } from "./water";

const carveSpeed = 3;
/** How far a set's face carries spray shoreward over a puff's life, close to the crest's own travel. */
const faceCarry = 1.2;
/** Distance at which a breaking wave stops adding to the close surf's roar. */
const roarReach = 12;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** How hard the rail is biting, 0–1: the gap between the board's sideways speed and where the rider is steering it. */
export function carveEdge(surfer: Surfer) {
  const { ride } = surfer;
  if (!ride || ride.speed < carveSpeed) return 0;
  return clamp01((Math.abs(ride.across - ride.side * ride.speed) - 0.8) / 3.2);
}

/**
 * Splashes for one surfer step. Rails throw spray on each new 12 fps step, while a dive, a hit and a wipeout
 * burst once as they start. `parity` alternates the side of the churn.
 */
export function surfSplashes(from: Surfer, to: Surfer, stepped: boolean, parity: boolean): PuffSeed[] {
  const seeds: PuffSeed[] = [];
  const { x, y, z, heading, ride } = to;
  const ahead = { x: Math.sin(heading), z: Math.cos(heading) };
  const add = (dx: number, dy: number, dz: number, drift: PuffSeed["drift"]) =>
    seeds.push({ x: x + dx, y: y + dy, z: z + dz, drift });

  if (stepped && ride) {
    const edge = carveEdge(to);
    // The tail slides outside the turn, throwing water away from the new direction and up the face.
    if (edge > 0.25) add(-ahead.x * 0.6, 0.25, -ahead.z * 0.6, [-ride.side * (0.5 + edge), 0.5 + 0.6 * edge, 0.35]);
    // Snapping off the top sends a fan over the lip.
    if (ride.line < 0.38 && ride.lineSpeed > 0.3 && ride.speed >= carveSpeed) {
      add(-ahead.x * 0.5, 0.4, -ahead.z * 0.5, [-ride.side * 0.4, 0.9, 0.6]);
    }
  }
  if (ride && ride.rebound > (from.ride?.rebound ?? 0)) {
    // A rebound off the foam bursts whitewater up behind the board, toward the section it bounced off.
    for (const spread of [-0.5, 0, 0.5]) add(-ahead.x * 0.4 + spread * 0.3, 0.3, -ahead.z * 0.4, [-ride.side * 0.9, 0.9 + Math.abs(spread) * 0.4, spread]);
  }
  if (to.cue === "pop") {
    // The face has lifted the tail and the board starts to plane: both rails throw spray out to the sides, the
    // in-world cue to pop up. The face carries it shoreward with the board, and it would vanish into the rising face
    // if it stayed put. The tail kicks up a taller pair as the window opens.
    const right = { x: ahead.z, z: -ahead.x };
    const opening = from.cue !== "pop";
    if (stepped || opening) {
      for (const side of [-1, 1]) {
        const out = { x: right.x * side, z: right.z * side };
        add(-ahead.x * 0.45 + out.x * 0.25, 0.2, -ahead.z * 0.45 + out.z * 0.25,
          [out.x * 0.8 + ahead.x * faceCarry, opening ? 0.9 : 0.45, out.z * 0.8 + ahead.z * faceCarry]);
      }
    }
  }
  if (from.diveTime === null && to.diveTime !== null) {
    for (const side of [-1, 1]) add(ahead.x * 0.8 + side * 0.15, 0.15, ahead.z * 0.8, [side * 0.3, 0.35, 0]);
  }
  const front = to.lastBore !== from.lastBore && to.mode !== "wipeout";
  if (front && to.bore === "under") {
    // The whitewater rolls over the tucked surfer toward the beach.
    for (const offset of [-0.9, -0.3, 0.3, 0.9]) add(offset, 0.5, 0, [offset * 0.5, 0.5, -0.4]);
  } else if (front && to.bore === "hit") {
    for (const offset of [-0.5, 0, 0.5]) add(offset, 0.3, 0.3, [offset, 0.6, -0.5]);
  }
  if (from.mode !== "wipeout" && to.mode === "wipeout") {
    // A low ring wide enough to show past the rider, and a higher plume over it.
    for (let spoke = 0; spoke < 6; spoke++) {
      const angle = spoke * Math.PI / 3;
      add(Math.cos(angle) * 0.6, 0.2, Math.sin(angle) * 0.6, [Math.cos(angle) * 0.9, 0.7, Math.sin(angle) * 0.9]);
    }
    for (const side of [-1, 0, 1]) add(side * 0.4, 0.7, 0, [side * 0.5, 1.1, 0]);
  } else if (stepped && to.mode === "wipeout" && to.wash > wipeoutDuration * 0.45) {
    // The tumble churns on alternating sides until the surfer comes up.
    const side = parity ? 1 : -1;
    add(side * 0.35, 0.15, 0, [side * 0.4, 0.55, -0.3]);
  }
  return seeds;
}

/** How loud the surf is around the surfer, 0–1: broken set waves nearby, the pocket on a ride, and a hit. */
export function closeSurf(surfer: Surfer, crests: readonly SetCrest[]) {
  let near = surfer.mode === "wipeout" || (surfer.bore === "under" && surfer.diveTime !== null) ? 1 : 0;
  for (const crest of crests) {
    if (crest.broken) near = Math.max(near, (1 - Math.abs(crest.z - surfer.z) / roarReach) * Math.min(1, crest.height / 1.5));
  }
  if (surfer.ride) near = Math.max(near, 0.5 + 0.5 * surfer.ride.pocket);
  return clamp01(near);
}
