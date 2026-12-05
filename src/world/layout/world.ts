import type { SectionId } from "../../content/sections";
import type { DioramaView } from "../../state/worldStore";
import type { Collider } from "../collision/colliders";
import type { PlayerSpawn } from "../player/controller";
import type { HeightField } from "../terrain/heightField";
import { forestCrossing, islandDef, type TerrainPoint } from "../terrain/islandDef";
import { createRivers } from "../terrain/river";
import type { ScatterModel, ScatterPlacement } from "../terrain/scatter";
import { withBridgeGround } from "../locations/bridgeGround";
import { withCabinGround } from "../locations/cabinGround";
import { cabinInterior } from "./cabinInterior";

type CabinTravel = { stand: TerrainPoint; view?: DioramaView };

const [cabinZone] = islandDef.flattenZones;
const [beachX, beachZ] = islandDef.beach.arrival;

// The cabin sits behind the plateau centre so its porch and steps meet the trail.
const cabinSetback = 1.2;

const cabinInteractions = {
  computer: "projects",
  bookshelf: "skills",
  notebook: "experience",
  documents: "cv",
  phone: "contact",
  photo_frames: "about",
} satisfies Record<string, SectionId>;

export const cabin = {
  model: "cabin",
  position: [cabinZone.center[0], cabinZone.height, cabinZone.center[1] - cabinSetback],
  interiorFocus: [0, 1.63, 0.57],
  interiorFitWidth: 16.5,
  interiorExploreDistances: [3.4, 4.7],
  furnishings: cabinInterior,
  butterflies: [[-3.6, 1.05, 6.15], [2.4, 0.95, 6.6], [5.05, 1.2, 5.55]],
  interactions: cabinInteractions,
  // Clear floor positions next to each object's ix_* camera anchor, in cabin-local XZ.
  travel: {
    computer: { stand: [-3.05, 0.85], view: 0 },
    bookshelf: { stand: [-3.6, -2.55], view: 0 },
    notebook: { stand: [-0.5, 0.5] },
    documents: { stand: [-3.45, -0.5], view: 0 },
    phone: { stand: [2.6, -0.52] },
    photo_frames: { stand: [-3.8, 2.45], view: 0 },
  } satisfies Record<keyof typeof cabinInteractions, CabinTravel>,
  // Interactables used from a seat: the player sits on that furnishing's `spawn_seat` and types.
  seats: { computer: "chair" } satisfies Partial<Record<string, string>>,
  decorations: [
    { model: "meadow_flowers", x: 17.45, z: 54.95, yaw: 0.6 },
    { model: "meadow_flowers", x: 20.25, z: 57.42, yaw: 1.8 },
    { model: "meadow_flowers", x: 26.4, z: 56.9, yaw: 1.4 },
    { model: "meadow_flowers", x: 28.95, z: 53.55, yaw: 0.25 },
    { model: "porch_planter", x: 19.2, z: 53.83, height: 0.5, yaw: 0.35 },
    { model: "porch_planter", x: 21.65, z: 54.15, height: 0.5, yaw: 2 },
    { model: "rope_fence", x: 19.93, z: 57.9, yaw: 0.17 },
    { model: "rope_fence", x: 27.1, z: 57.6, yaw: -0.22 },
  ] satisfies readonly { model: string; x: number; z: number; height?: number; yaw: number }[],
} as const;

export const cabinPropModels = [...new Set([...cabin.decorations, ...cabin.furnishings].map(({ model }) => model))];

export const beach = {
  model: "beach_gear",
  position: [beachX - 4.1, beachZ - 1.8],
  yaw: 0.3,
} as const;

export const bridge = {
  model: "bridge",
  position: [forestCrossing.center[0], 7.3, forestCrossing.center[1]],
} as const;

const landmarkPlants = [
  ["palm", beachX - 7.1, beachZ - 3.8, 1.03, -0.75],
  ["palm", beachX + 5.3, beachZ + 0.4, 0.81, 0.9],
  ["palm", beachX - 10.1, beachZ - 4.5, 0.76, 0.45],
  ["rock_round", beachX - 8.6, beachZ + 3.8, 1.05, 0.5],
  ["rock_round", beachX + 6.5, beachZ + 2.4, 0.78, 0.75],
  ["rock", beachX + 7, beachZ + 1.5, 0.9, 0.9],
  ["tree_broadleaf", 13.5, 45.3, 1.45, 0.8],
  ["tree_broadleaf_tall", 28.5, 42, 1.42, 1.2],
  ["tree_pine", 18.5, 40.4, 1.2, 0.5],
  ["bush", 15.6, 55.3, 1.18, 1.6],
  ["bush", 28.3, 52.3, 1.15, 2.4],
  ["bush", 29.8, 55.8, 0.9, 0.7],
  ["bush", 14.55, 53.8, 1.05, 1.1],
  ["grass_tuft", 16.4, 56.75, 1.25, 2.1],
  ["grass_tuft", 28.1, 54.45, 1.3, 0.4],
  ["rock_round", 15.3, 56.9, 0.89, 0.5],
  ["rock", 30.2, 47.8, 1.1, 0.9],
] as const satisfies readonly (readonly [ScatterModel, number, number, number, number])[];

export function placeLandmarkPlants(field: HeightField): ScatterPlacement[] {
  return landmarkPlants.map(([model, x, z, scale, yaw]) => ({
    model, x, y: field.surfaceHeightAt(x, z) - 0.08, z, scale, yaw, rank: 0,
  }));
}

const solidRadii: Partial<Record<ScatterModel, number>> = {
  palm: 0.3,
  tree_broadleaf: 0.32,
  tree_broadleaf_tall: 0.33,
  tree_pine: 0.26,
  tree_pine_spire: 0.25,
  rock: 0.88,
  rock_round: 0.71,
  rock_slab: 1.04,
};

export function scatterFootprints(placements: readonly ScatterPlacement[], density: number): Collider[] {
  return placements.flatMap(({ model, x, z, scale, rank }) => {
    const radius = solidRadii[model];
    return radius && rank < density ? [{ shape: "circle", x, z, radius: radius * scale }] : [];
  });
}

export function islandSpawn(field: HeightField, atCabin = false, start?: TerrainPoint): PlayerSpawn {
  const [x, z] = start ?? (atCabin ? [23.65, 58.2] : islandDef.beach.arrival);
  return { position: { x, y: islandGround(field)(x, z)?.height ?? field.surfaceHeightAt(x, z), z }, facing: Math.PI };
}

export const islandRivers = createRivers(islandDef.rivers);

export function islandGround(field: HeightField) {
  const terrain = (x: number, z: number) => ({
    height: field.surfaceHeightAt(x, z), slope: field.slopeAt(x, z), water: islandRivers.surfaceAt(x, z),
  });
  return withCabinGround(cabin.position, withBridgeGround(bridge.position, terrain));
}
