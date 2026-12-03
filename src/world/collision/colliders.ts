export type PointXZ = { x: number; z: number };

export type CircleCollider = PointXZ & { shape: "circle"; radius: number };
export type BoxCollider = PointXZ & {
  shape: "box";
  halfX: number;
  halfZ: number;
  yaw: number;
};
export type Collider = CircleCollider | BoxCollider;

const cellSize = 4;

function cellRange({ x, z }: PointXZ, halfX: number, halfZ: number) {
  return {
    minX: Math.floor((x - halfX) / cellSize),
    maxX: Math.floor((x + halfX) / cellSize),
    minZ: Math.floor((z - halfZ) / cellSize),
    maxZ: Math.floor((z + halfZ) / cellSize),
  };
}

export function createColliderIndex(colliders: readonly Collider[]) {
  const cells = new Map<string, Collider[]>();
  for (const collider of colliders) {
    const cos = collider.shape === "box" ? Math.abs(Math.cos(collider.yaw)) : 0;
    const sin = collider.shape === "box" ? Math.abs(Math.sin(collider.yaw)) : 0;
    const halfX = collider.shape === "box" ? cos * collider.halfX + sin * collider.halfZ : collider.radius;
    const halfZ = collider.shape === "box" ? sin * collider.halfX + cos * collider.halfZ : collider.radius;
    const range = cellRange(collider, halfX, halfZ);
    for (let x = range.minX; x <= range.maxX; x++) {
      for (let z = range.minZ; z <= range.maxZ; z++) {
        const key = `${x},${z}`;
        const bucket = cells.get(key);
        if (bucket) bucket.push(collider);
        else cells.set(key, [collider]);
      }
    }
  }

  return (position: PointXZ, radius: number) => {
    const nearby = new Set<Collider>();
    const range = cellRange(position, radius, radius);
    for (let x = range.minX; x <= range.maxX; x++) {
      for (let z = range.minZ; z <= range.maxZ; z++) {
        for (const collider of cells.get(`${x},${z}`) ?? []) nearby.add(collider);
      }
    }
    return nearby;
  };
}

export type ColliderIndex = ReturnType<typeof createColliderIndex>;
