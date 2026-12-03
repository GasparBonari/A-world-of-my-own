import { describe, expect, it } from "vitest";
import { createColliderIndex, type BoxCollider } from "./colliders";
import { resolveMovement } from "./resolve";

const radius = 0.35;
const wall: BoxCollider = { shape: "box", x: 0, z: 0, halfX: 0.05, halfZ: 5, yaw: 0 };
const walkable = () => true;

describe("resolveMovement", () => {
  it("slides along a rotated box across spatial hash cells", () => {
    const yaw = Math.PI / 4;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const world = (x: number, z: number) => ({ x: x * cos + z * sin, z: -x * sin + z * cos });
    const end = resolveMovement(world(-1, -3), world(2, 6), radius,
      createColliderIndex([{ ...wall, yaw }]), walkable);
    expect(end.x * cos - end.z * sin).toBeCloseTo(-0.4);
    expect(end.x * sin + end.z * cos).toBeCloseTo(3);
  });

  it("slides around a circle while keeping the player outside it", () => {
    const nearby = createColliderIndex([{ shape: "circle", x: 0, z: 0, radius: 0.65 }]);
    let position = { x: -2, z: 0.35 };
    for (let step = 0; step < 32; step++) {
      position = resolveMovement(position, { x: 0.15, z: 0 }, radius, nearby, walkable);
      expect(Math.hypot(position.x, position.z)).toBeGreaterThanOrEqual(1);
    }
    expect(position.x).toBeGreaterThan(2);
    expect(position.z).toBeGreaterThan(0.9);
  });

  it("rounds an outside corner and releases from an inside corner", () => {
    const box: BoxCollider = { ...wall, halfX: 1, halfZ: 1 };
    const outside = resolveMovement({ x: -1.35, z: 0.8 }, { x: 2, z: 1 }, radius,
      createColliderIndex([box]), walkable);
    expect(outside.x).toBeGreaterThan(-0.7);
    expect(outside.z).toBeGreaterThan(1.35);

    const corner = createColliderIndex([wall, { ...wall, yaw: Math.PI / 2 }]);
    const blocked = resolveMovement({ x: -2, z: -2 }, { x: 3, z: 3 }, radius, corner, walkable);
    expect(blocked.x).toBeCloseTo(-0.4);
    expect(blocked.z).toBeCloseTo(-0.4);
    const retreat = resolveMovement(blocked, { x: -1, z: 0 }, radius, corner, walkable);
    expect(retreat.x).toBeCloseTo(-1.4);
    expect(retreat.z).toBeCloseTo(-0.4);
  });
});
