import { Box3, Vector3, type Group } from "three";
import { readModelColliders } from "../assets/modelColliders";
import type { CameraBounds } from "../engine/exploreCamera";
import type { SiteProp } from "../layout/world";
import type { HeightField } from "../terrain/heightField";

/**
 * Places a location's props on the terrain: the campsite, the headland. `solid` names the models the Explore camera
 * should not pass through.
 */
export function prepareSite(
  props: readonly SiteProp[], scenes: ReadonlyMap<string, Group>, field: HeightField, solid: ReadonlySet<string>,
) {
  const placed = props.map(({ model, x, z, yaw }) => {
    const scene = scenes.get(model);
    if (!scene) throw new Error(`The site needs the ${model} model.`);
    const instance = scene.clone();
    // Sink slightly so bases meet the faceted ground on every side.
    instance.position.set(x, field.surfaceHeightAt(x, z) - 0.04, z);
    instance.rotation.y = yaw;
    instance.updateMatrixWorld(true);
    return { name: model, model: instance };
  });

  return {
    models: placed.map(({ model }) => model),
    colliders: placed.flatMap(({ model }) => readModelColliders(model)),
    cameraBounds: placed.filter(({ name }) => solid.has(name)).map(({ model }): CameraBounds => {
      const { min, max } = new Box3().setFromObject(model);
      return { min, max, padding: 0.3 };
    }),
    /** The world position of a model's `fx_*` node. */
    anchor(model: string, node: string) {
      const found = placed.find(({ name }) => name === model)?.model.getObjectByName(node);
      if (!found) throw new Error(`The ${model} model is missing ${node}.`);
      return new Vector3().setFromMatrixPosition(found.matrixWorld);
    },
  };
}
