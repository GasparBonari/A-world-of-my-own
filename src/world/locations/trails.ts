import type { Group } from "three";
import { readModelColliders } from "../assets/modelColliders";
import type { Collider } from "../collision/colliders";
import type { HeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import { signpostLayout } from "./signposts";
import { fenceFrame, fenceModels, trailFences } from "./trailFences";
import { flightFootprint, stepProfile, trailFlights } from "./trailSteps";

const flights = trailFlights(islandDef.paths);
const signposts = signpostLayout(islandDef);
/** Keeps scatter and verge plants clear of each signpost and along its boards. */
const signpostClearance = 1.1;
const boardClearance = 0.7;

/** Models the trails' own structures need: one per flight, per fenced trail and per signpost, shaped from the data. */
export const trailModels = [
  ...flights.map(({ name }) => name), ...fenceModels(islandDef), ...signposts.map(({ name }) => name),
];

/** Places each trail's flights, fences and signposts on the terrain. They join the outdoor merged draw. */
export function prepareTrails(scenes: ReadonlyMap<string, Group>, field: HeightField) {
  const surface = (x: number, z: number) => field.surfaceHeightAt(x, z);
  const instance = (name: string) => {
    const scene = scenes.get(name);
    if (!scene) throw new Error(`The trails need the ${name} model.`);
    return scene.clone();
  };
  const models: Group[] = [];
  const scatterFootprints: Collider[] = [];

  for (const flight of flights) {
    const profile = stepProfile(flight, surface);
    const steps = instance(flight.name);
    steps.position.set(flight.foot[0], profile.base, flight.foot[1]);
    steps.rotation.y = flight.yaw;
    models.push(steps);
    scatterFootprints.push(flightFootprint(flight, profile));
  }
  // The fences follow the baked terrain, derived from the same field as the generator's.
  for (const trailFence of trailFences(islandDef, surface)) {
    const fence = instance(trailFence.name);
    fence.position.set(...fenceFrame(trailFence).origin);
    models.push(fence);
  }
  for (const { name, at: [x, z], boards } of signposts) {
    const signpost = instance(name);
    signpost.position.set(x, surface(x, z) - 0.06, z);
    models.push(signpost);
    scatterFootprints.push({ shape: "circle", x, z, radius: signpostClearance });
    // A board's +X turned by its angle about +Y points along (cos, −sin).
    for (const { angle, reach } of boards) {
      const radians = angle * Math.PI / 180;
      for (let along = 1; along < reach + boardClearance; along += boardClearance) {
        scatterFootprints.push({
          shape: "circle", x: x + Math.cos(radians) * along, z: z - Math.sin(radians) * along, radius: boardClearance,
        });
      }
    }
  }
  for (const model of models) model.updateMatrixWorld(true);

  return { models, colliders: models.flatMap((model) => readModelColliders(model)), scatterFootprints };
}
