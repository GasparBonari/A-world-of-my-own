import type { Collider, ColliderIndex, PointXZ } from "./colliders";

const clearance = 1e-6;
const maxPushes = 8;

function radialPush(x: number, z: number, radius: number) {
  const distance = Math.hypot(x, z);
  if (distance >= radius - clearance) return;
  if (distance === 0) return { x: radius + clearance, z: 0 };
  const scale = (radius + clearance - distance) / distance;
  return { x: x * scale, z: z * scale };
}

export function colliderPenetration(position: PointXZ, radius: number, collider: Collider): PointXZ | undefined {
  const dx = position.x - collider.x;
  const dz = position.z - collider.z;
  if (collider.shape === "circle") return radialPush(dx, dz, radius + collider.radius);

  const { halfX, halfZ, yaw } = collider;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const x = dx * cos - dz * sin;
  const z = dx * sin + dz * cos;
  const nearestX = Math.max(-halfX, Math.min(halfX, x));
  const nearestZ = Math.max(-halfZ, Math.min(halfZ, z));
  let push: PointXZ | undefined;
  if (nearestX === x && nearestZ === z) {
    const toX = halfX - Math.abs(x) + radius + clearance;
    const toZ = halfZ - Math.abs(z) + radius + clearance;
    push = toX < toZ ? { x: (x < 0 ? -1 : 1) * toX, z: 0 } : { x: 0, z: (z < 0 ? -1 : 1) * toZ };
  } else {
    push = radialPush(x - nearestX, z - nearestZ, radius);
  }
  if (push) return { x: push.x * cos + push.z * sin, z: -push.x * sin + push.z * cos };
}

function pushOut(position: PointXZ, radius: number, nearby: ColliderIndex) {
  for (let pass = 0; pass <= maxPushes; pass++) {
    let overlap = false;
    for (const collider of nearby(position, radius)) {
      const push = colliderPenetration(position, radius, collider);
      if (!push) continue;
      position.x += push.x;
      position.z += push.z;
      overlap = true;
    }
    if (!overlap) return position;
  }
}

export function resolveMovement(
  start: PointXZ,
  movement: PointXZ,
  radius: number,
  nearby: ColliderIndex,
  allowsMove: (to: PointXZ) => boolean,
) {
  // A substep smaller than the radius cannot skip even a box thinner than the player.
  const steps = Math.max(1, Math.ceil(Math.hypot(movement.x, movement.z) / (radius / 2)));
  const dx = movement.x / steps;
  const dz = movement.z / steps;
  let position = start;

  function tryStep(x: number, z: number) {
    const candidate = pushOut({ x: position.x + x, z: position.z + z }, radius, nearby);
    if (!candidate || !allowsMove(candidate)) return false;
    position = candidate;
    return true;
  }

  for (let step = 0; step < steps; step++) {
    if (tryStep(dx, dz)) continue;
    // Keep the walkable component when crossing a coast or slope diagonally.
    if (dx && dz) {
      tryStep(dx, 0);
      tryStep(0, dz);
    }
  }
  return position;
}
