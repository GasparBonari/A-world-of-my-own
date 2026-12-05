import type { PlayerState } from "../../state/playerStore";
import type { ColliderIndex, PointXZ } from "../collision/colliders";
import { resolveMovement } from "../collision/resolve";

export const playerRadius = 0.35;
const walkSpeed = 3.5;
const runSpeed = 6.5;
const acceleration = 22;
const friction = 28;
const maxSlope = 50 * Math.PI / 180;
const maxWaterDepth = 0.4;
const maxStepHeight = 0.2;

/** `water` is the surface height where it isn't the sea (rivers). */
export type Ground = { height: number; slope: number; water?: number };
export type SampleGround = (x: number, z: number) => Ground | undefined;
export type PlayerSpawn = Pick<PlayerState, "position" | "facing">;
export type PlayerWorld = { sampleGround: SampleGround; nearby: ColliderIndex };
type MoveIntent = { move: PointXZ; run: boolean };

export function createPlayerState(spawn: PlayerSpawn): PlayerState {
  return { ...spawn, velocity: { x: 0, z: 0 }, state: "idle" };
}

export function canStepTo(ground: Ground | undefined, fromHeight: number): ground is Ground {
  return Boolean(ground && ground.height >= Math.max(0, ground.water ?? 0) - maxWaterDepth && ground.slope <= maxSlope &&
    ground.height - fromHeight <= maxStepHeight);
}

export function stepPlayer(
  player: PlayerState,
  { move, run }: MoveIntent,
  { sampleGround, nearby }: PlayerWorld,
  delta: number,
  reducedMotion = false,
): PlayerState {
  const dt = Math.min(delta, 0.1);
  if (dt <= 0) return player;

  const speed = run ? runSpeed : walkSpeed;
  const dx = move.x * speed - player.velocity.x;
  const dz = move.z * speed - player.velocity.z;
  const change = Math.hypot(dx, dz);
  const rate = move.x || move.z ? acceleration : friction;
  const blend = change > 0 ? Math.min(1, rate * dt / change) : 1;
  const distance = {
    x: (player.velocity.x + dx * blend) * dt,
    z: (player.velocity.z + dz * blend) * dt,
  };
  if (!distance.x && !distance.z && player.state === "idle") return player;

  let height = player.position.y;
  const position = resolveMovement(player.position, distance, playerRadius, nearby, (to) => {
    const ground = sampleGround(to.x, to.z);
    if (!canStepTo(ground, height)) return false;
    height = ground.height;
    return true;
  });
  const velocity = { x: (position.x - player.position.x) / dt, z: (position.z - player.position.z) / dt };
  const actualSpeed = Math.hypot(velocity.x, velocity.z);
  const state = actualSpeed < 0.12 ? "idle" : actualSpeed > 4.2 ? "run" : "walk";
  let facing = player.facing;
  if (state !== "idle") {
    const difference = Math.atan2(velocity.x, velocity.z) - facing;
    const turn = Math.atan2(Math.sin(difference), Math.cos(difference));
    facing += turn * (reducedMotion ? 1 : 1 - Math.exp(-18 * dt));
  }

  return { position: { x: position.x, y: height, z: position.z }, velocity, facing, state };
}
