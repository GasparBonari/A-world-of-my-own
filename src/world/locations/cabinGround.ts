import type { SampleGround } from "../player/controller";

// Local deck and stair tops, highest first. Wall and prop footprints come from the GLBs.
const cabinGroundSurfaces = [
  { minX: -4.07, maxX: 4.07, minZ: -3.02, maxZ: 4.72, height: 0.5 },
  { minX: 0.625, maxX: 2.675, minZ: 4.7, maxZ: 5.2, height: 2 / 6 },
  { minX: 0.625, maxX: 2.675, minZ: 4.7, maxZ: 5.65, height: 1 / 6 },
] as const;

export function withCabinGround(
  [cabinX, cabinY, cabinZ]: readonly [number, number, number],
  sampleTerrain: SampleGround,
): SampleGround {
  return (x, z) => {
    const localX = x - cabinX;
    const localZ = z - cabinZ;
    const surface = cabinGroundSurfaces.find(({ minX, maxX, minZ, maxZ }) =>
      localX >= minX && localX <= maxX && localZ >= minZ && localZ <= maxZ,
    );
    return surface ? { height: cabinY + surface.height, slope: 0 } : sampleTerrain(x, z);
  };
}
