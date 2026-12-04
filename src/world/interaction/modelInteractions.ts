import { Box3, Vector3, type Object3D } from "three";
import type { SectionId } from "../../content/sections";
import type { InteractionFocus } from "../../state/interactionStore";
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

export function readInteractable(model: Object3D, bindings: Readonly<Partial<Record<string, SectionId>>>) {
  let item: Interactable | undefined;
  model.traverse((node) => {
    const name = parseNodeName(node.name);
    if (item || name?.prefix !== "ix") return;
    const target = Object.hasOwn(bindings, name.id) ? bindings[name.id] : undefined;
    if (!target) return;
    const bounds = new Box3().setFromObject(model, true);
    const matrix = node.matrixWorld.elements;
    const radius: unknown = node.userData.radius;
    item = {
      id: name.id,
      target,
      position: { x: matrix[12], y: matrix[13], z: matrix[14] },
      label: bounds.getCenter(new Vector3()).setY(bounds.max.y),
      radius: typeof radius === "number" && radius > 0 ? radius : 1.2,
    };
  });
  return item;
}
