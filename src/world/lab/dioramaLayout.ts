import type { PlayerSpawn, SampleGround } from "../player/controller";
import { dioramaHeight, sampleDioramaGround } from "./dioramaTerrain";

export const cabinPosition = [0, 1.65, -2.05] as const;
const spawn = [2.78, 4.65] as const;
export const playerSpawn: PlayerSpawn = {
  position: { x: spawn[0], y: dioramaHeight(...spawn), z: spawn[1] },
  facing: 0.62,
};

// Local deck and stair tops, highest first. Wall and prop footprints come from the GLBs.
const cabinGroundSurfaces = [
  { minX: -4.07, maxX: 4.07, minZ: -3.02, maxZ: 4.72, height: 0.5 },
  { minX: 0.625, maxX: 2.675, minZ: 4.7, maxZ: 5.2, height: 2 / 6 },
  { minX: 0.625, maxX: 2.675, minZ: 4.7, maxZ: 5.65, height: 1 / 6 },
] as const;

export const sampleDioramaPlayerGround: SampleGround = (x, z) => {
  const [cabinX, cabinY, cabinZ] = cabinPosition;
  const localX = x - cabinX;
  const localZ = z - cabinZ;
  const surface = cabinGroundSurfaces.find(({ minX, maxX, minZ, maxZ }) =>
    localX >= minX && localX <= maxX && localZ >= minZ && localZ <= maxZ,
  );
  return surface ? { height: cabinY + surface.height, slope: 0 } : sampleDioramaGround(x, z);
};

export const solidPropRadii: Readonly<Record<string, number | undefined>> = {
  tree_pine: 0.26,
  tree_broadleaf: 0.3,
  palm: 0.29,
  rock: 0.85,
};

type Placement = readonly [
  model: string, x: number, z: number, scale: number, rotation: number, groundOffset?: number,
];

export const placements: readonly Placement[] = [
  ["tree_pine", -7.3, -7.75, 1.12, 0.3],
  ["tree_pine", -4.1, -8.65, 0.89, -0.5],
  ["tree_pine", 3.75, -9.05, 0.98, 1.4],
  ["tree_broadleaf", -8.0, -3.2, 1.08, -0.3],
  ["tree_broadleaf", 0.0, -8.0, 0.88, 2.4],
  ["tree_broadleaf", 7.7, -5.3, 0.98, 0.72],
  ["palm", -6.25, 7.85, 0.84, 0.8],
  ["palm", 10.1, 6.7, 0.78, 0.7],
  ["bush_flowers_red", -3.7, 2.7, 1.05, 0.4],
  ["bush", 5.4, 1.9, 1.1, 1.2],
  ["bush_flowers_gold", -0.2, 5.5, 0.9, 2.1],
  ["bush_flowers_red", 4.5, 5.58, 0.95, -0.6],
  ["bush", 6.9, 8.35, 1, 0.3],
  ["bush", -6.6, 1.4, 1.15, 2.6],
  ["bush_flowers_gold", -5.3, 4.9, 1.0, -1.1],
  ["bush", -2.2, -6.5, 1.1, 0.9],
  ["bush_flowers_red", 4.9, -6.3, 1.0, 1.7],

  // Face the fence runs out along the banks, leaving the full dirt path open.
  ["rope_fence", -2.35, 7.18, 1, -0.15, -0.22],
  ["rope_fence", 5.65, 7.05, 1, 0.08, -0.25],
  ["porch_planter", -3.23, 1.98, 1.05, 0.2, 0.5],
  ["porch_planter", -0.56, 2.25, 0.82, 2.8, 0.5],

  ["meadow_flowers", -2.85, 3.08, 0.95, 1.4, -0.045],
  ["meadow_flowers", -1.4, 4.05, 1.1, 0.15, -0.045],
  ["meadow_flowers", 0.43, 6.05, 0.9, -0.8, -0.045],
  ["meadow_flowers", -2.91, 6.44, 1.05, 0.8, -0.045],
  ["meadow_flowers", -4.67, 7.38, 0.95, 2.4, -0.045],
  ["meadow_flowers", 3.74, 6.25, 1, 1.3, -0.045],
  ["meadow_flowers", 4.96, 7.62, 0.95, 1.9, -0.045],
  ["meadow_flowers", 6.18, 3.76, 1.1, -0.6, -0.045],
  ["meadow_flowers", 7.06, 0.63, 1.15, 0.28, -0.045],
  ["meadow_flowers", 5.37, -4.64, 0.95, -0.38, -0.045],
  ["meadow_flowers", 1.23, -6.2, 1.1, 2.2, -0.045],
  ["meadow_flowers", -5.5, -4.68, 0.94, 2.8, -0.045],
  ["meadow_flowers", -6.05, 0.16, 1.06, 2.6, -0.045],

  // Larger rocks anchor the banks, with smaller, partially submerged clusters beyond.
  ["rock", 7.79, 5.23, 1.08, 0.7],
  ["rock", 6.69, -0.28, 1.13, -1.3],
  ["rock", 9.55, 0.19, 1.26, 0.8, -0.35],
  ["rock", -7.45, 4.98, 1.05, 2.4, -0.25],
  ["rock", -5.65, 7.35, 0.88, 1.6, -0.25],
  ["rock", -6.63, -5.25, 1.25, 2.7],
  ["rock", 2.8, -7.1, 0.84, -1.1],
  ["rock", -7.85, 9.1, 0.91, -0.8],
  ["rock", -9.5, 10.43, 0.71, 2.49, -0.27],
  ["rock", -5.08, 11.77, 0.81, -0.1],
  ["rock", -3.44, 12.63, 0.52, -1.9, -0.18],
  ["rock", 4.87, 11.56, 0.59, 0.7],
  ["rock", 6.95, 11.98, 0.86, 2.47, -0.33],
  ["rock", 9.21, 10.75, 1.2, -0.9, -0.27],
  ["rock", 10.78, 10.35, 0.79, 2.19, -0.31],
  ["rock", 12.3, 7.59, 1.25, 0.92, -0.27],
  ["rock", 13.93, 6.6, 0.86, -0.45, -0.32],
  ["rock", 13.4, 1.22, 1.05, -2.7, -0.25],
  ["rock", 15.4, 1.7, 0.83, 0.45, -0.31],
  ["rock", 13.13, -6.8, 1.28, 2.85, -0.38],
  ["rock", 14.5, -8.25, 0.91, 1.2, -0.37],
  ["rock", 9.15, -11.9, 1.1, 2.65, -0.3],
  ["rock", 8.65, -14.5, 0.68, 0.1, -0.27],
  ["rock", 1.5, -14.4, 0.84, 1.43, -0.26],
  ["rock", -5, -14.1, 1.19, -1, -0.37],
  ["rock", -6.3, -16.1, 0.76, 0.89, -0.29],
  ["rock", -11.3, -10.65, 0.94, 2.38, -0.31],
  ["rock", -13.65, -10.65, 1.18, -1.1, -0.42],
  ["rock", -13.8, -1.7, 1.14, 2.6, -0.33],
  ["rock", -15.1, 2.3, 0.9, -0.3, -0.31],
];
