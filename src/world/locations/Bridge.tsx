import { Box3, Mesh, type Frustum, type Group, type Material } from "three";
import { mergeModelGeometry } from "../assets/mergeModelGeometry";
import { readModelColliders } from "../assets/modelColliders";
import { bridge } from "../layout/world";
import { bridgeCameraBounds } from "./bridgeGround";

export function prepareBridge(scene: Group) {
  const model = scene.clone();
  model.position.set(...bridge.position);
  model.rotation.y = Math.PI / 2;
  return { model, colliders: readModelColliders(model), cameraBounds: bridgeCameraBounds(bridge.position) };
}

export function prepareOutdoorProps(models: readonly Group[], material: Material) {
  const parts: Mesh[] = [];
  for (const model of models) {
    model.traverse((part) => {
      if (part instanceof Mesh) parts.push(part);
    });
  }
  const mesh = new Mesh(mergeModelGeometry(parts), material);
  mesh.name = "bridge_and_beach_gear";
  mesh.receiveShadow = true;
  const bounds = models.map((model) => new Box3().setFromObject(model));
  return {
    mesh,
    updateShadow(frustum: Frustum) {
      // The merged mesh's sphere spans empty ground between the two locations.
      mesh.castShadow = bounds.some((bounds) => frustum.intersectsBox(bounds));
    },
  };
}

export function OutdoorProps({ mesh }: { mesh: Mesh }) {
  return <primitive object={mesh} />;
}
