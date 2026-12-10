import type { ColliderIndex, PointXZ } from "../collision/colliders";
import { colliderPenetration } from "../collision/resolve";
import { playerRadius } from "../player/controller";

const spacing = 0.4;
const clearance = playerRadius + 0.06;
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

export function findApproach(
  start: PointXZ, target: PointXZ, radius: number, nearby: ColliderIndex,
  allowsStep: (point: PointXZ, from: PointXZ) => boolean,
): PointXZ[] {
  const closeEnough = radius - 0.05;

  function clear(from: PointXZ, to: PointXZ) {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const steps = Math.ceil(Math.hypot(dx, dz) / (playerRadius / 2));
    let previous = from;
    for (let step = 1; step <= steps; step++) {
      const point = { x: from.x + dx * step / steps, z: from.z + dz * step / steps };
      if (!allowsStep(point, previous)) return false;
      previous = point;
      // Use the ordinary footprint on the first step so a player alongside a wall can leave it.
      const footprint = step === 1 ? playerRadius : clearance;
      for (const collider of nearby(point, footprint)) {
        if (colliderPenetration(point, footprint, collider)) return false;
      }
    }
    return true;
  }

  function approach(from: PointXZ) {
    const dx = target.x - from.x;
    const dz = target.z - from.z;
    const fraction = Math.max(0, 1 - closeEnough / Math.hypot(dx, dz));
    return { x: from.x + dx * fraction, z: from.z + dz * fraction };
  }

  if (Math.hypot(target.x - start.x, target.z - start.z) <= radius) return [];
  const direct = approach(start);
  if (clear(start, direct)) return [direct];

  // Search the area allowed by the caller, then remove grid corners with clear sightlines.
  const queue = [{ x: 0, z: 0, parent: -1, point: start }];
  const visited = new Set(["0,0"]);
  for (let head = 0; head < queue.length; head++) {
    const { x, z, point } = queue[head];
    const end = approach(point);
    if (Math.hypot(end.x - point.x, end.z - point.z) <= spacing && clear(point, end)) {
      const route: PointXZ[] = [end];
      for (let index = head; index > 0; index = queue[index].parent) route.push(queue[index].point);
      const waypoints: PointXZ[] = [];
      let from = start;
      while (route.length) {
        const index = route.findIndex((point) => clear(from, point));
        from = route[index < 0 ? route.length - 1 : index];
        waypoints.push(from);
        route.length = index < 0 ? route.length - 1 : index;
      }
      return waypoints;
    }
    for (const [dx, dz] of directions) {
      const nextX = x + dx;
      const nextZ = z + dz;
      const key = `${nextX},${nextZ}`;
      if (visited.has(key)) continue;
      const next = { x: start.x + nextX * spacing, z: start.z + nextZ * spacing };
      if (!clear(point, next)) continue;
      visited.add(key);
      queue.push({ x: nextX, z: nextZ, parent: head, point: next });
    }
  }
  return [];
}
