import type { PointXZ } from "../collision/colliders";
import { canStepTo, type PlayerWorld } from "../player/controller";
import { findApproach } from "./approach";

const walkLimit = 20;
export const arrivalRadius = 0.2;

export function planMenuWalk(start: PointXZ, destination: PointXZ, world: PlayerWorld, reducedMotion: boolean) {
  const distanceToDestination = ({ x, z }: PointXZ) => Math.hypot(x - destination.x, z - destination.z);
  if (reducedMotion || distanceToDestination(start) > walkLimit) return [];

  return findApproach(start, destination, arrivalRadius, world.nearby, (point, from) => {
    // Keep the search local even when a cliff or the sea blocks the target.
    if (distanceToDestination(point) > walkLimit) return false;
    const height = world.sampleGround(from.x, from.z)?.height;
    return height !== undefined && canStepTo(world.sampleGround(point.x, point.z), height);
  });
}
