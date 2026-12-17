import type { PointXZ } from "../collision/colliders";
import { spriteFps } from "../environment/ambientMotion";
import { latticeValue } from "../terrain/heightField";
import type { TerrainPoint } from "../terrain/islandDef";

export type FaunaZone = {
  center: TerrainPoint;
  radius: number;
  /** Authored resting points for narrow habitats such as ledges or riverbanks. */
  stops?: readonly [TerrainPoint, ...TerrainPoint[]];
  refuge?: TerrainPoint;
  /** An absolute base height for swimmers. Land animals follow the rendered terrain. */
  height?: number;
};

export type FaunaMotion = {
  speed: number;
  flee?: { radius: number; speed: number };
  yawOffset?: number;
  /** `phased` shows the moving poses in turn over each arc, such as a whale rising, spouting and diving. */
  arc?: { height: number; pitch?: number; frames: number; phased?: boolean };
};

type Animal = {
  seed: number;
  home: PointXZ;
  position: PointXZ;
  target: PointXZ;
  yaw: number;
  mode: "idle" | "wander" | "flee" | "return";
  wait: number;
  wanderIndex: number;
  gait: number;
};

function zonePoint({ center: [x, z], radius, stops }: FaunaZone, seed: number, index: number) {
  if (stops) {
    const [x, z] = stops[(seed + index) % stops.length];
    return { x, z };
  }
  const heading = Math.PI * latticeValue(seed, index, 0);
  const reach = radius * Math.sqrt((1 + latticeValue(seed, index, 1)) / 2);
  return { x: x + reach * Math.sin(heading), z: z + reach * Math.cos(heading) };
}

function idleFrames(seed: number, index: number) {
  return Math.round(14 + 8 * latticeValue(seed, index, 2));
}

export function createAnimal(zone: FaunaZone, seed: number): Animal {
  const home = zonePoint(zone, seed, 0);
  return { seed, home, position: home, target: home, yaw: Math.PI * latticeValue(seed, 0, 3),
    mode: "idle", wait: idleFrames(seed, 0), wanderIndex: 0, gait: 0 };
}

function insideZone(point: PointXZ, { center: [x, z], radius }: FaunaZone) {
  const dx = point.x - x;
  const dz = point.z - z;
  const distance = Math.hypot(dx, dz);
  if (distance <= radius) return point;
  return { x: x + dx * radius / distance, z: z + dz * radius / distance };
}

/** Advance one sprite frame. Returning animals can be startled again before they get home. */
export function stepAnimal(animal: Animal, zone: FaunaZone, motion: FaunaMotion, height: number,
  player: PointXZ & { y: number }): Animal {
  const { position, home, seed, yaw, wanderIndex } = animal;
  const awayX = position.x - player.x;
  const awayZ = position.z - player.z;
  const abovePlayer = height - player.y;
  if (motion.flee) {
    const startled = Math.hypot(awayX, abovePlayer, awayZ) < motion.flee.radius;
    const step = motion.flee.speed / spriteFps;
    if (zone.refuge && (startled || animal.mode === "flee")) {
      const dx = zone.refuge[0] - position.x;
      const dz = zone.refuge[1] - position.z;
      const distance = Math.hypot(dx, dz);
      // Take cover when the route leads away from the player, and finish the run once clear.
      if (distance > 1e-6 && (!startled || dx * awayX + dz * awayZ >= 0)) {
        const progress = Math.min(1, step / distance);
        const next = insideZone({ x: position.x + dx * progress, z: position.z + dz * progress }, zone);
        return { ...animal, mode: "flee", position: next, yaw: Math.atan2(dx, dz), gait: animal.gait + 1 };
      }
    }
    if (startled) {
      const heading = awayX || awayZ ? Math.atan2(awayX, awayZ) : yaw;
      const next = insideZone({ x: position.x + Math.sin(heading) * step, z: position.z + Math.cos(heading) * step }, zone);
      const moving = Math.hypot(next.x - position.x, next.z - position.z) > 1e-6;
      return { ...animal, mode: "flee", position: next, yaw: heading, gait: moving ? animal.gait + 1 : 0 };
    }
  }

  const returning = animal.mode === "flee" || animal.mode === "return";
  // Hold outside the alert radius while the player is still by the starting spot.
  if (returning && motion.flee && Math.hypot(home.x - player.x, abovePlayer, home.z - player.z) < motion.flee.radius) {
    return { ...animal, gait: 0 };
  }
  if (animal.mode === "idle" && animal.wait > 0) return { ...animal, wait: animal.wait - 1 };
  const nextIndex = animal.mode === "idle" ? wanderIndex + 1 : wanderIndex;
  const target = returning ? home : nextIndex !== wanderIndex ? zonePoint(zone, seed, nextIndex) : animal.target;
  const dx = target.x - position.x;
  const dz = target.z - position.z;
  const distance = Math.hypot(dx, dz);
  const step = motion.speed / spriteFps;
  if (distance <= step) {
    return { ...animal, mode: "idle", wanderIndex: nextIndex, position: target, gait: 0, wait: idleFrames(seed, nextIndex) };
  }
  return { ...animal, mode: returning ? "return" : "wander", wanderIndex: nextIndex, target,
    position: { x: position.x + dx * step / distance, z: position.z + dz * step / distance },
    yaw: Math.atan2(dx, dz), gait: animal.gait + 1 };
}

/** Geometry 0 is the resting pose. The rest cycle while the animal moves. */
export function sampleAnimalPose(gait: number, poses: number, arc: FaunaMotion["arc"]) {
  if (!gait) return { frame: 0, lift: 0, pitch: 0 };
  const frame = poses > 1 ? 1 + (gait - 1) % (poses - 1) : 0;
  if (!arc) return { frame, lift: 0, pitch: 0 };
  const step = (gait - 1) % arc.frames;
  const phase = Math.PI * step / (arc.frames - 1);
  return { frame: arc.phased ? 1 + Math.floor(step * (poses - 1) / arc.frames) : frame,
    lift: arc.height * Math.sin(phase), pitch: -(arc.pitch ?? 0) * Math.cos(phase) };
}
