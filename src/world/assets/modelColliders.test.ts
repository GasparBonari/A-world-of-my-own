import { Group, Object3D } from "three";
import { expect, it } from "vitest";
import { readModelColliders } from "./modelColliders";

it("reads suffixed colliders with inherited placement, rotation and scale", () => {
  const model = new Group();
  model.position.set(6, 2, -3);
  model.rotation.y = Math.PI / 2;
  model.scale.setScalar(2);
  const wall = new Group();
  wall.position.set(1, 0, 0);
  wall.rotation.y = Math.PI / 2;
  model.add(wall);
  const box = new Object3D();
  box.name = "col_box_001";
  box.position.z = 1;
  box.scale.set(0.25, 1, 2);
  wall.add(box);
  const circle = new Object3D();
  circle.name = "col_circle001";
  circle.position.z = 3;
  circle.scale.set(0.3, 1, 0.3);
  model.add(circle, new Object3D());

  const colliders = readModelColliders(model);
  expect(colliders).toHaveLength(2);
  expect(colliders[0]).toMatchObject({ shape: "box", halfX: 0.5, halfZ: 4 });
  expect(colliders[0].x).toBeCloseTo(6);
  expect(colliders[0].z).toBeCloseTo(-7);
  expect(colliders[0].shape === "box" && Math.cos(colliders[0].yaw)).toBeCloseTo(-1);
  expect(colliders[1]).toMatchObject({ shape: "circle", radius: 0.6 });
  expect(colliders[1].x).toBeCloseTo(12);
  expect(colliders[1].z).toBeCloseTo(-3);
});
