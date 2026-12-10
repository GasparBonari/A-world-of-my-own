import { Group, Object3D, Vector3 } from "three";
import { expect, it } from "vitest";
import { interactableAtVertex, readInteractables } from "./modelInteractions";

it("reads multiple bound anchors from a placed model and picks the one nearest the hit", () => {
  const model = new Group();
  model.position.set(6, 2, 4);
  model.rotation.y = Math.PI / 2;
  for (const [id, x] of [["ski_lift", 2], ["notebook", -2], ["reserved", 0]] as const) {
    const node = new Object3D();
    node.name = `ix_${id}`;
    node.position.set(x, 1, 0);
    if (id === "ski_lift") node.userData.radius = 1.6;
    model.add(node);
  }
  model.updateMatrixWorld(true);

  const items = readInteractables(model, {
    ski_lift: { game: "snowboard", label: "Ride the lift" },
    notebook: { panel: "about" },
  }, true);

  expect(items.map(({ id, action, radius }) => ({ id, action, radius }))).toEqual([
    { id: "ski_lift", action: { game: "snowboard", label: "Ride the lift" }, radius: 1.6 },
    { id: "notebook", action: { panel: "about" }, radius: 1.2 },
  ]);
  expect(new Vector3().copy(items[0].position).distanceTo(new Vector3(6, 3, 2))).toBeCloseTo(0);
  expect(items[0].label.y).toBe(4);
  const ranges = [{ start: 5, end: 15, items }];
  expect(interactableAtVertex(ranges, 5, new Vector3(6, 2, 5))).toBe(items[1]);
  expect(interactableAtVertex(ranges, 15, new Vector3(6, 2, 5))).toBeUndefined();
});
