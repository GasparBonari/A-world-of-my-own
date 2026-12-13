import type { Group, Material } from "three";
import type { SurfWater } from "../../games/surf/water";
import type { StandPoint } from "../../state/worldStore";
import { readModelColliders } from "../assets/modelColliders";
import { beach } from "../layout/world";
import type { HeightField } from "../terrain/heightField";
import { pickIdOf } from "./pickups";

export type SurfSite = {
  water: SurfWater;
  rack: StandPoint;
  material: Material;
  setBoardTaken: (taken: boolean) => void;
};

export function prepareBeach(scene: Group, field: HeightField) {
  const model = scene.clone();
  const [x, z] = beach.position;
  model.position.set(x, field.surfaceHeightAt(x, z) - 0.09, z);
  model.rotation.y = beach.yaw;
  return {
    model,
    colliders: readModelColliders(model),
    withoutSurfboard: readModelColliders(model, (node) => pickIdOf(node, model) !== "surfboard"),
  };
}
