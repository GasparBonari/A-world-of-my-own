import { Box3, Mesh, Vector3, type Object3D } from "three";
import type { CameraBounds } from "../engine/exploreCamera";
import { readModelColliders } from "./modelColliders";

export function cabinCameraBounds(cabin: Object3D, obstacleMeshes?: ReadonlySet<Mesh>) {
  const frontWall = cabin.getObjectByName("cut_wall_pz");
  const door = cabin.getObjectByName("door_leaf");
  const spans = frontWall?.children.filter((child) => child.name.startsWith("col_box"))
    .flatMap((node) => readModelColliders(node)).filter((collider) => collider.shape === "box").sort((a, b) => a.x - b.x) ?? [];
  const [left, right] = spans;
  const openingTop = door ? new Box3().setFromObject(door, true).max.y : undefined;
  const bounds: CameraBounds[] = [];

  cabin.traverse((node) => {
    // The open door projects into the room even when its wall is behind the player.
    if (!(node instanceof Mesh) || (obstacleMeshes && !obstacleMeshes.has(node) && node !== door)) return;
    const box = new Box3().setFromObject(node, true);
    // The merged wall and trim each span the doorway. Keep the opening in their bounds.
    const spansDoorway = ["wall_joinery_pz", "wall_base_logs_pz", "entry_trim"].includes(node.name);
    if (spansDoorway && left && right && openingTop !== undefined) {
      const leftSide = box.clone();
      const rightSide = box.clone();
      leftSide.max.x = left.x + left.halfX;
      rightSide.min.x = right.x - right.halfX;
      bounds.push(leftSide, rightSide);
      // The uncut wall base ends below the opening. An inverted header would block the camera arm.
      if (box.max.y > openingTop) {
        const header = box.clone();
        header.min.y = openingTop;
        bounds.push(header);
      }
    } else if (node.name === "porch_joinery" && node.parent) {
      // Stairs and posts share a draw, so its full bounds fill otherwise empty porch space.
      for (const collider of readModelColliders(node.parent)) {
        if (collider.shape !== "box") continue;
        const { x, z, halfX, halfZ } = collider;
        bounds.push(new Box3(
          new Vector3(x - halfX, box.min.y, z - halfZ),
          new Vector3(x + halfX, box.max.y, z + halfZ),
        ));
      }
    } else if (node === door) {
      // The angled leaf's AABB already extends into the doorway beyond its surface.
      bounds.push({ min: box.min, max: box.max, padding: 0.15 });
    } else {
      bounds.push(box);
    }
  });
  return bounds;
}
