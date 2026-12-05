import type { CameraBounds } from "../engine/exploreCamera";
import type { SampleGround } from "../player/controller";
import { forestCrossing } from "../terrain/islandDef";

type Position = readonly [number, number, number];

export const bridgeDimensions = {
  halfSpan: forestCrossing.halfSpan,
  halfWidth: 1.65,
  deckThickness: 0.24,
  stringerDepth: 0.36,
  railOffset: 1.48,
  railWidth: 0.28,
  railTop: 1.27,
  footingOffset: 4.65,
  footingHalfLength: 0.62,
  deckHeights: [1.51, 2.38, 3.15, 3.15, 2.47, 1.66],
} as const;

const { halfSpan, halfWidth, deckHeights } = bridgeDimensions;
const segmentLength = 2 * halfSpan / (deckHeights.length - 1);
const deckSlopes = deckHeights.slice(1).map((height, index) => (height - deckHeights[index]) / segmentLength);

export function withBridgeGround([bridgeX, bridgeY, bridgeZ]: Position, sampleTerrain: SampleGround): SampleGround {
  return (x, z) => {
    const terrain = sampleTerrain(x, z);
    const along = x - bridgeX;
    if (Math.abs(along) > halfSpan || Math.abs(z - bridgeZ) > halfWidth) return terrain;

    const distance = along + halfSpan;
    const index = Math.min(deckSlopes.length - 1, Math.floor(distance / segmentLength));
    const slope = deckSlopes[index];
    const height = bridgeY + deckHeights[index] + slope * (distance - index * segmentLength);
    // At the landings, the higher bank can cover the end of the boards.
    return terrain && terrain.height > height ? terrain : { height, slope: Math.atan(Math.abs(slope)) };
  };
}

export function bridgeCameraBounds([x, y, z]: Position): CameraBounds[] {
  const { deckThickness, stringerDepth, railOffset, railWidth, railTop, footingOffset, footingHalfLength } = bridgeDimensions;
  const railHalfWidth = railWidth / 2;
  const bounds = (from: number, to: number, bottom: number, top: number, side: number, width: number): CameraBounds => ({
    min: { x: x + from, y: y + bottom, z: z + side - width },
    max: { x: x + to, y: y + top, z: z + side + width },
    padding: 0.3,
  });
  const sides = [-railOffset, railOffset];
  const spans = deckSlopes.flatMap((slope, index) => {
    const from = -halfSpan + index * segmentLength;
    const start = deckHeights[index];
    // Short bounds follow the ramp and leave the space under the crown open.
    const length = segmentLength / 2;
    return [0, 1].flatMap((step) => {
      const a = from + step * length;
      const b = a + length;
      const low = Math.min(start + step * length * slope, start + (step + 1) * length * slope);
      const high = low + length * Math.abs(slope);
      return [
        bounds(a, b, low - deckThickness, high, 0, halfWidth),
        ...sides.map((side) => bounds(a, b, low - deckThickness - stringerDepth, high + railTop, side, railHalfWidth)),
      ];
    });
  });
  return [...spans, ...[-footingOffset, footingOffset].map((center, index) => bounds(
    center - footingHalfLength, center + footingHalfLength, 0,
    deckHeights[index === 0 ? 1 : deckHeights.length - 2] - deckThickness, 0, halfWidth,
  ))];
}
