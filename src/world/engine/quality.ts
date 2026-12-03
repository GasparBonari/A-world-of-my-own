import type { PixelSize } from "./pixelMath";

type QualityTierSettings = {
  /** Buffer area the full-size pixel scale is fitted to (see pixelMath). */
  targetArea: number;
  /** Half-size pixels spend the same device pixels on twice the detail (D30). */
  pixelSize: PixelSize;
  outlines: boolean;
  /** Emissive glow pass. Needs the normal-light attachment, so it rides with outlines. */
  glow: boolean;
};

export const qualityTiers = {
  low: { targetArea: 480 * 270, pixelSize: "full", outlines: false, glow: false },
  medium: { targetArea: 640 * 360, pixelSize: "half", outlines: true, glow: true },
  high: { targetArea: 640 * 360, pixelSize: "half", outlines: true, glow: true },
} as const satisfies Record<string, QualityTierSettings>;

export type QualityTier = keyof typeof qualityTiers;

export function isQualityTier(value: string | null): value is QualityTier {
  return value !== null && Object.hasOwn(qualityTiers, value);
}
