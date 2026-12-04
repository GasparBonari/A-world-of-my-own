import { Mesh, type Group, type Material } from "three";
import { mergeModelGeometry } from "../assets/mergeModelGeometry";
import { readModelColliders } from "../assets/modelColliders";
import { beach } from "../layout/world";
import type { HeightField } from "../terrain/heightField";

export function prepareBeach(scene: Group, material: Material, field: HeightField) {
  const model = scene.clone();
  const [x, z] = beach.position;
  model.position.set(x, field.surfaceHeightAt(x, z) - 0.09, z);
  model.rotation.y = beach.yaw;
  const colliders = readModelColliders(model);
  const parts: Mesh[] = [];
  model.traverse((part) => {
    if (part instanceof Mesh) parts.push(part);
  });
  const gear = new Mesh(mergeModelGeometry(parts), material);
  gear.castShadow = gear.receiveShadow = true;
  return { gear, colliders };
}

export function Beach({ gear }: { gear: Mesh }) {
  return <primitive object={gear} />;
}
