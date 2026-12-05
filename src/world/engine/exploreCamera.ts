import { shortestYawDelta } from "./cameraPresets";

type Point = { x: number; y: number; z: number };
export type CameraBounds = { min: Point; max: Point; padding?: number };
type HeightAt = (x: number, z: number) => number;

const radians = Math.PI / 180;
export const explorePitch = 18 * radians;
export const exploreDistances = [7, 9.5] as const;
export const exploreClearance = 0.4;
export const exploreFocusHeight = 1.15;
const orbitSpeed = 100 * radians;
const dragSpeed = 0.006;
const recentreDelay = 2;

export function createExploreOrbit(yaw: number, pitch = explorePitch) {
  return { yaw, targetYaw: yaw, pitch, targetPitch: pitch, secondsSinceOrbit: 0 };
}

type Orbit = ReturnType<typeof createExploreOrbit>;
type OrbitInput = {
  x: number;
  y: number;
  turn: number;
  step: number;
  dragging: boolean;
};

export function stepExploreOrbit(
  orbit: Orbit, input: OrbitInput, facing: number, movingForward: boolean, dt: number, reducedMotion: boolean,
) {
  const { x, y, turn, step, dragging } = input;
  const manual = Boolean(dragging || x || y || turn || step);
  orbit.secondsSinceOrbit = manual ? 0 : orbit.secondsSinceOrbit + dt;

  if (manual) {
    orbit.targetYaw += x * dragSpeed + turn * dt * orbitSpeed + step * 8 * radians;
    orbit.targetPitch = Math.max(5 * radians, Math.min(60 * radians, orbit.targetPitch + y * dragSpeed));
  } else if (movingForward && orbit.secondsSinceOrbit >= recentreDelay) {
    const blend = 1 - Math.exp(-(reducedMotion ? 1 : 2) * dt);
    orbit.targetYaw += shortestYawDelta(orbit.targetYaw, facing + Math.PI) * blend;
    orbit.targetPitch += (explorePitch - orbit.targetPitch) * blend;
  }
  const follow = 1 - Math.exp(-(reducedMotion ? 12 : 22) * dt);
  orbit.yaw += shortestYawDelta(orbit.yaw, orbit.targetYaw) * follow;
  orbit.pitch += (orbit.targetPitch - orbit.pitch) * follow;
}

export function explorePosition(target: Point, yaw: number, pitch: number, distance: number): Point {
  const horizontal = Math.cos(pitch) * distance;
  return {
    x: target.x + Math.sin(yaw) * horizontal,
    y: target.y + Math.sin(pitch) * distance,
    z: target.z + Math.cos(yaw) * horizontal,
  };
}

const axes = ["x", "y", "z"] as const;

export function segmentBoundsEntry(from: Point, to: Point, bounds: CameraBounds, padding = 0): number | undefined {
  let enter = 0;
  let exit = 1;
  for (const axis of axes) {
    const start = from[axis];
    const direction = to[axis] - start;
    const min = bounds.min[axis] - padding;
    const max = bounds.max[axis] + padding;
    if (Math.abs(direction) < 1e-8) {
      if (start < min || start > max) return undefined;
      continue;
    }
    const a = (min - start) / direction;
    const b = (max - start) / direction;
    enter = Math.max(enter, Math.min(a, b));
    exit = Math.min(exit, Math.max(a, b));
    if (exit < enter) return undefined;
  }
  return enter;
}

function terrainClamp(position: Point, heightAt: HeightAt): Point {
  return { ...position, y: Math.max(position.y, heightAt(position.x, position.z) + 0.5) };
}

function buildingLimit(target: Point, camera: Point, buildings: readonly CameraBounds[]) {
  let limit = 1;
  for (const bounds of buildings) {
    const padding = bounds.padding ?? exploreClearance;
    const entry = segmentBoundsEntry(target, camera, bounds, padding);
    if (entry === undefined) continue;
    // At doorways the padded bounds can already cover the player. Allow an arm that exits them
    // without crossing a new face of the unpadded box.
    if (entry === 0 && segmentBoundsEntry(camera, camera, bounds, padding) === undefined) {
      const actual = segmentBoundsEntry(target, camera, bounds);
      if (actual === undefined || actual === 0) continue;
    }
    limit = Math.min(limit, Math.max(0, entry - 0.001));
  }
  return limit;
}

export function clearExplorePosition(
  target: Point, desired: Point, heightAt: HeightAt, buildings: readonly CameraBounds[],
) {
  const camera = terrainClamp(desired, heightAt);
  const limit = buildingLimit(target, camera, buildings);
  if (limit === 1) return camera;
  const raised = terrainClamp({
    x: target.x + (camera.x - target.x) * limit,
    y: target.y + (camera.y - target.y) * limit,
    z: target.z + (camera.z - target.z) * limit,
  }, heightAt);
  // A steep bank can lift the shortened arm into an overhang. Let the rig try a different angle.
  return buildingLimit(target, raised, buildings) === 1 ? raised : target;
}
