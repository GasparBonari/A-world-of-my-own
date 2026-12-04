import type { CabinWall } from "../layout/cabinInterior";

const quarterTurn = Math.PI / 2;
const wallsByQuadrant: readonly (readonly CabinWall[])[] = [
  ["px", "pz"], ["px", "nz"], ["nx", "nz"], ["nx", "pz"],
];

export function cameraFacingWalls(yaw: number): readonly CabinWall[] {
  const quadrant = Math.floor(yaw / quarterTurn);
  return wallsByQuadrant[((quadrant % 4) + 4) % 4];
}
