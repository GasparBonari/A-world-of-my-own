import type { Group } from "three";
import { readModelColliders } from "../assets/modelColliders";
import type { Collider } from "../collision/colliders";
import { headland } from "../layout/world";
import type { HeightField } from "../terrain/heightField";
import { headlandStepProfile, headlandSteps } from "./headlandSteps";
import { prepareSite } from "./site";

const solid = new Set(["lighthouse", "keeper_house"]);

export function prepareHeadland(scenes: ReadonlyMap<string, Group>, field: HeightField) {
  const site = prepareSite(headland.props, scenes, field, solid);

  const flight = scenes.get("headland_steps");
  if (!flight) throw new Error("The headland needs the headland_steps model.");
  const profile = headlandStepProfile((x, z) => field.surfaceHeightAt(x, z));
  const [footX, footZ] = headlandSteps.foot;
  const steps = flight.clone();
  steps.position.set(footX, profile.base, footZ);
  steps.rotation.y = headlandSteps.yaw;
  steps.updateMatrixWorld(true);

  // Keeps scatter plants off the flight; the handrails are the only solid part.
  const half = profile.length / 2;
  const flightFootprint: Collider = {
    shape: "box", halfX: headlandSteps.width / 2 + 0.4, halfZ: half + 0.4, yaw: headlandSteps.yaw,
    x: footX - Math.sin(headlandSteps.yaw) * half, z: footZ - Math.cos(headlandSteps.yaw) * half,
  };

  return {
    models: [...site.models, steps],
    colliders: [...site.colliders, ...readModelColliders(steps)],
    scatterFootprints: [flightFootprint],
    cameraBounds: site.cameraBounds,
    lamp: site.anchor("lighthouse", "fx_lamp"),
  };
}
