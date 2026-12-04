import type { SampleGround } from "../player/controller";

// Local deck and stair tops, highest first. Wall and prop footprints come from the GLBs.
const cabinGroundSurfaces = [
  { minX: -5.77, maxX: 5.77, minZ: -4.22, maxZ: 5.92, height: 0.5 },
  { minX: 0.625, maxX: 2.675, minZ: 5.9, maxZ: 6.4, height: 2 / 6 },
  { minX: 0.625, maxX: 2.675, minZ: 5.9, maxZ: 6.85, height: 1 / 6 },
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
