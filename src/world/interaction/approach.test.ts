import { describe, expect, it } from "vitest";
import { createColliderIndex } from "../collision/colliders";
import { findApproach } from "./approach";

const start = { x: 0, z: 0 };
const target = { x: 4, z: 0 };
const inside = ({ x, z }: typeof start) => x >= -1 && x <= 5 && Math.abs(z) <= 2;

describe("findApproach", () => {
  it("uses a single waypoint in reach on a clear floor", () => {
    const route = findApproach(start, target, 1, createColliderIndex([]), inside);
    expect(route).toHaveLength(1);
    expect(route[0].x).toBeCloseTo(3.05);
    expect(route[0].z).toBe(0);
  });

  it("routes around a collider and stops within reach", () => {
    const nearby = createColliderIndex([{ shape: "box", x: 2, z: 0, halfX: 0.3, halfZ: 0.7, yaw: 0 }]);
    const route = findApproach(start, target, 1, nearby, inside);
    expect(route.length).toBeGreaterThan(1);
    expect(route.some(({ z }) => Math.abs(z) >= 1.05)).toBe(true);
    const last = route.at(-1)!;
    expect(Math.hypot(last.x - target.x, last.z - target.z)).toBeLessThan(1);
  });

  it("stays within the floor bounds when a target is unreachable", () => {
    const nearby = createColliderIndex([{ shape: "box", x: 2, z: 0, halfX: 0.3, halfZ: 2, yaw: 0 }]);
    expect(findApproach(start, target, 1, nearby, inside)).toEqual([]);
  });
});
