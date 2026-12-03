import type { PixelSize } from "./pixelMath";

type QualityTierSettings = {
  /** Buffer area the full-size pixel scale is fitted to (see pixelMath). */
  targetArea: number;
  /** Half-size pixels spend the same device pixels on twice the detail (D30). */
  pixelSize: PixelSize;
  /** Emissive glow pass, using flags from the normal-light attachment. */
  glow: boolean;
};

export const qualityTiers = {
  low: { targetArea: 480 * 270, pixelSize: "full", glow: false },
  medium: { targetArea: 640 * 360, pixelSize: "half", glow: true },
  high: { targetArea: 640 * 360, pixelSize: "half", glow: true },
} as const satisfies Record<string, QualityTierSettings>;

export type QualityTier = keyof typeof qualityTiers;

export function isQualityTier(value: string | null): value is QualityTier {
  return value !== null && Object.hasOwn(qualityTiers, value);
}
