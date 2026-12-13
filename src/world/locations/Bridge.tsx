import { Box3, Mesh, type Frustum, type Group, type Material, type Vector3 } from "three";
import { mergeModelGeometry } from "../assets/mergeModelGeometry";
import { readModelColliders } from "../assets/modelColliders";
import { interactableAtVertex, readInteractables, type InteractionRange } from "../interaction/modelInteractions";
import { bridge, outdoorInteractions } from "../layout/world";
import { bridgeCameraBounds } from "./bridgeGround";

export function prepareBridge(scene: Group) {
  const model = scene.clone();
  model.position.set(...bridge.position);
  model.rotation.y = Math.PI / 2;
  return { model, colliders: readModelColliders(model), cameraBounds: bridgeCameraBounds(bridge.position) };
}

export function prepareOutdoorProps(models: readonly Group[], material: Material, moving: readonly Group[]) {
  const parts: Mesh[] = [];
  let end = 0;
  const hitRanges: InteractionRange[] = [];
  for (const model of models) {
    const start = end;
    const items = readInteractables(model, outdoorInteractions, true);
    model.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      parts.push(part);
      end += part.geometry.getAttribute("position").count;
    });
    if (items.length) hitRanges.push({ start, end, items });
  }
  for (const model of moving) model.traverse((part) => { if (part instanceof Mesh) parts.push(part); });
  const mesh = new Mesh(mergeModelGeometry(parts), material);
  mesh.name = "outdoor_props";
  mesh.receiveShadow = true;
  const bounds = models.map((model) => new Box3().setFromObject(model));
  return {
    mesh,
    movingStart: end * 3,
    interactables: hitRanges.flatMap(({ items }) => items),
    itemAtVertex(vertex: number, point: Vector3) {
      return interactableAtVertex(hitRanges, vertex, point);
    },
    updateShadow(frustum: Frustum) {
      // The merged mesh's sphere spans empty ground between the locations.
      mesh.castShadow = bounds.some((bounds) => frustum.intersectsBox(bounds));
    },
  };
}

export function OutdoorProps({ mesh }: { mesh: Mesh }) {
  return <primitive object={mesh} />;
}
