import { Box3, Vector3, type Object3D } from "three";
import type { InteractionAction, InteractionFocus } from "../../state/interactionStore";
import type { PlayerState } from "../../state/playerStore";
import { parseNodeName } from "../assets/nodeNames";
import type { Placement, Seat } from "../player/action";

export type Interactable = InteractionFocus & {
  position: PlayerState["position"];
  label: Vector3;
  radius: number;
  /** Used seated: the player walks to the stand point, sits and types. */
  seat?: Seat;
};

function readPlacement(node: Object3D): Placement {
  const matrix = node.matrixWorld.elements;
  return { position: { x: matrix[12], y: matrix[13], z: matrix[14] }, facing: Math.atan2(matrix[8], matrix[10]) };
}

/** Reads a furnishing's `spawn_seat` and `spawn_seat_stand` anchors. */
export function readSeat(model: Object3D): Seat | undefined {
  model.updateWorldMatrix(true, true);
  let seat: Object3D | undefined;
  let stand: Object3D | undefined;
  model.traverse((node) => {
    const name = parseNodeName(node.name);
    if (name?.prefix !== "spawn") return;
    if (name.id === "seat") seat = node;
    else if (name.id === "seat_stand") stand = node;
  });
  return seat && stand ? { seat: readPlacement(seat), stand: readPlacement(stand) } : undefined;
}

export function readInteractables(
  model: Object3D, bindings: Readonly<Partial<Record<string, InteractionAction>>>, outdoor = false,
) {
  const items: Interactable[] = [];
  let bounds: Box3 | undefined;
  model.traverse((node) => {
    const name = parseNodeName(node.name);
    if (name?.prefix !== "ix" || !Object.hasOwn(bindings, name.id)) return;
    const action = bindings[name.id];
    if (!action) return;
    const position = new Vector3().setFromMatrixPosition(node.matrixWorld);
    const label = position.clone();
    if (outdoor) label.y += 1;
    else {
      bounds ??= new Box3().setFromObject(model, true);
      bounds.getCenter(label).setY(bounds.max.y);
    }
    const radius: unknown = node.userData.radius;
    items.push({
      id: name.id,
      action, position, label,
      radius: typeof radius === "number" && radius > 0 ? radius : 1.2,
    });
  });
  return items;
}

export type InteractionRange = { start: number; end: number; items: readonly Interactable[] };

export function interactableAtVertex(ranges: readonly InteractionRange[], vertex: number, point: Vector3) {
  const range = ranges.find(({ start, end }) => vertex >= start && vertex < end);
  if (!range) return;
  let closest: Interactable | undefined;
  let distance = Infinity;
  for (const item of range.items) {
    const squared = point.distanceToSquared(item.position);
    if (squared >= distance) continue;
    closest = item;
    distance = squared;
  }
  return closest;
}
