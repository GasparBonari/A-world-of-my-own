import { expect, it } from "vitest";
import { createColliderIndex } from "../collision/colliders";
import { planMenuWalk } from "./menuTravel";

const start = { x: 0, z: 0 };
const destination = { x: 4, z: 0 };
const floor = { height: 0.5, slope: 0 };
const world = { sampleGround: () => floor, nearby: createColliderIndex([]) };

it("walks to a nearby destination and skips the walk at distance or with reduced motion", () => {
  expect(planMenuWalk(start, destination, world, false)[0]).toEqual({ x: 3.85, z: 0 });
  expect(planMenuWalk(start, { x: 20.1, z: 0 }, world, false)).toEqual([]);
  expect(planMenuWalk(start, destination, world, true)).toEqual([]);
});

it("finds gradual steps in place of a ledge the player cannot climb", () => {
  const sampleGround = (x: number, z: number) => ({
    height: z >= 0.5 ? Math.min(Math.floor(x) / 6, floor.height) : Number(x >= 2) * floor.height,
    slope: 0,
  });
  const route = planMenuWalk(start, destination, { ...world, sampleGround }, false);
  expect(route.length).toBeGreaterThan(1);
  expect(route.some(({ z }) => z >= 0.5)).toBe(true);
});

it("uses the spawn when the terrain offers no walkable route", () => {
  const sampleGround = (x: number) => ({ height: x >= 2 ? 0.5 : 0, slope: 0 });
  expect(planMenuWalk(start, destination, { ...world, sampleGround }, false)).toEqual([]);
});
