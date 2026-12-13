import type { Object3D } from "three";
import type { Collider } from "../collision/colliders";
import { parseNodeName } from "./nodeNames";

export function readModelColliders(model: Object3D, include?: (node: Object3D) => boolean): Collider[] {
  const colliders: Collider[] = [];
  model.updateWorldMatrix(true, true);
  model.traverse((node) => {
    const name = parseNodeName(node.name);
    if (name?.prefix !== "col" || include?.(node) === false) return;
    const matrix = node.matrixWorld.elements;
    const x = matrix[12];
    const z = matrix[14];
    const scaleX = Math.hypot(matrix[0], matrix[1], matrix[2]);
    if (name.id === "circle") {
      colliders.push({ shape: "circle", x, z, radius: scaleX });
    } else {
      colliders.push({
        shape: "box", x, z, halfX: scaleX,
        halfZ: Math.hypot(matrix[8], matrix[9], matrix[10]),
        yaw: Math.atan2(-matrix[2], matrix[0]),
      });
    }
  });
  return colliders;
}
