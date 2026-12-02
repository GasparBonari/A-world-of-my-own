import { Mesh, type Group, type Material } from "three";

export function loadModel(scene: Group, material: Material): Group {
  // The GLTF loader caches the source. Share its geometry, keeping each
  // instance's nodes, transforms and material assignment local.
  const model = scene.clone();
  model.traverse((node) => {
    if (node instanceof Mesh) node.material = material;
  });
  return model;
}
