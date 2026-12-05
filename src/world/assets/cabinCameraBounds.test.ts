import { BoxGeometry, Group, Mesh, Object3D } from "three";
import { expect, it } from "vitest";
import { clearExplorePosition } from "../engine/exploreCamera";
import { cabinCameraBounds } from "./cabinCameraBounds";

it("keeps the orbit arm clear of the doorway when the wall base and open leaf remain", () => {
  const cabin = new Group();
  const wall = new Group();
  wall.name = "cut_wall_pz";
  cabin.add(wall);

  for (const x of [-2, 2]) {
    const collider = new Object3D();
    collider.name = "col_box";
    collider.position.x = x;
    collider.scale.set(1.25, 1, 0.25);
    wall.add(collider);
  }

  const base = new Mesh(new BoxGeometry(6, 0.4, 0.5));
  base.name = "wall_base_logs_pz";
  base.position.y = 0.2;
  cabin.add(base);

  const door = new Mesh(new BoxGeometry(0.5, 2.2, 1.4));
  door.name = "door_leaf";
  door.position.set(-0.5, 1.1, -0.5);
  wall.add(door);

  const bounds = cabinCameraBounds(cabin, new Set([base]));
  expect(bounds).toHaveLength(3);
  const inside = { x: 0, y: 1.15, z: -2 };
  const outside = { x: 0, y: 2, z: 2 };
  expect(clearExplorePosition(inside, outside, () => 0, bounds)).toEqual(outside);
  expect(clearExplorePosition(outside, inside, () => 0, bounds)).toEqual(inside);

  const throughLeaf = { ...outside, x: -0.5 };
  expect(clearExplorePosition({ ...inside, x: -0.5 }, throughLeaf, () => 0, bounds).z).toBeLessThan(0);
});
