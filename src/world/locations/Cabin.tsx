import { Mesh, type Group, type Material } from "three";
import { cabinCameraBounds } from "../assets/cabinCameraBounds";
import { mergeModelGeometry } from "../assets/mergeModelGeometry";
import { readModelColliders } from "../assets/modelColliders";
import { cabin, cabinDecorationModels } from "../layout/world";

export function prepareCabin(scene: Group, decorations: readonly Group[], material: Material) {
  const model = scene.clone();
  model.position.set(...cabin.position);
  const colliders = readModelColliders(model);
  const buildings = cabinCameraBounds(model);
  const parts: Mesh[] = [];
  const scenery = cabin.decorations.map(({ model, x, z, height = 0, yaw }) => {
    const prop = decorations[cabinDecorationModels.indexOf(model)].clone();
    prop.position.set(x, cabin.position[1] + height, z);
    prop.rotation.y = yaw;
    colliders.push(...readModelColliders(prop));
    return prop;
  });
  for (const root of [model, ...scenery]) {
    root.traverse((part) => {
      if (part instanceof Mesh) parts.push(part);
    });
  }
  const exterior = new Mesh(mergeModelGeometry(parts), material);
  exterior.castShadow = exterior.receiveShadow = true;
  return { exterior, colliders, buildings };
}

export function Cabin({ exterior }: { exterior: Mesh }) {
  return <primitive object={exterior} />;
}
