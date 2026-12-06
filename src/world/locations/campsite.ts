import { Box3, Vector3, type Group } from "three";
import { readModelColliders } from "../assets/modelColliders";
import type { CameraBounds } from "../engine/exploreCamera";
import { campsite } from "../layout/world";
import type { HeightField } from "../terrain/heightField";

// Models the Explore camera should not pass through.
const solid = new Set(["campervan", "tent"]);

export function prepareCampsite(scenes: ReadonlyMap<string, Group>, field: HeightField) {
  const models = campsite.props.map(({ model, x, z, yaw }) => {
    const scene = scenes.get(model);
    if (!scene) throw new Error(`The campsite needs the ${model} model.`);
    const placed = scene.clone();
    // Sink slightly so bases meet the faceted ground on every side.
    placed.position.set(x, field.surfaceHeightAt(x, z) - 0.04, z);
    placed.rotation.y = yaw;
    placed.updateMatrixWorld(true);
    return { name: model, model: placed };
  });

  const fire = models.find(({ name }) => name === "campfire")?.model.getObjectByName("fx_campfire");
  if (!fire) throw new Error("The campfire model is missing fx_campfire.");

  return {
    models: models.map(({ model }) => model),
    colliders: models.flatMap(({ model }) => readModelColliders(model)),
    fire: new Vector3().setFromMatrixPosition(fire.matrixWorld),
    cameraBounds: models.filter(({ name }) => solid.has(name)).map(({ model }): CameraBounds => {
      const { min, max } = new Box3().setFromObject(model);
      return { min, max, padding: 0.3 };
    }),
  };
}
