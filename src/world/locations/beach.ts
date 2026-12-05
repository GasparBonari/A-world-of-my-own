import type { Group } from "three";
import { readModelColliders } from "../assets/modelColliders";
import { beach } from "../layout/world";
import type { HeightField } from "../terrain/heightField";

export function prepareBeach(scene: Group, field: HeightField) {
  const model = scene.clone();
  const [x, z] = beach.position;
  model.position.set(x, field.surfaceHeightAt(x, z) - 0.09, z);
  model.rotation.y = beach.yaw;
  return { model, colliders: readModelColliders(model) };
}
